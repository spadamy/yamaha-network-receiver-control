'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const net = require('net');
const assert = require('assert');
const { EventEmitter } = require('events');

const ROOT = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed++;
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

async function main() {
  console.log('Running Yamaha Network Receiver Control test suite...\n');

  await test('JSON config & manifest files are valid', () => {
    for (const f of ['config.example.json', 'scenes.json', 'package.json']) {
      JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
    }
  });

  await test('All 12 languages in public/i18n.js have complete non-empty keys', () => {
    const code = fs.readFileSync(path.join(ROOT, 'public', 'i18n.js'), 'utf8');
    const sandbox = { window: {} };
    new Function('window', code)(sandbox.window);
    const dict = sandbox.window.YAMAHA_I18N;
    const langs = ['pl', 'en', 'ru', 'uk', 'de', 'fr', 'es', 'pt', 'zh-CN', 'zh-TW', 'ja', 'hi'];
    const baseKeys = Object.keys(dict.pl);
    for (const lang of langs) {
      assert.ok(dict[lang], `Missing language ${lang}`);
      const missing = baseKeys.filter((k) => !dict[lang][k] || !String(dict[lang][k]).trim());
      assert.strictEqual(missing.length, 0, `${lang} missing: ${missing.join(', ')}`);
    }
  });

  await test('Every $("id") in public/app.js matches an element in public/index.html', () => {
    const html = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
    const js = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
    const ids = new Set();
    let m;
    const idRx = /\bid="([^"]+)"/g;
    while ((m = idRx.exec(html)) !== null) ids.add(m[1]);
    const missing = [];
    const useRx = /\$\(['"]([^'"]+)['"]\)/g;
    while ((m = useRx.exec(js)) !== null) {
      if (!ids.has(m[1])) missing.push(m[1]);
    }
    assert.strictEqual(missing.length, 0, `Missing IDs: ${missing.join(', ')}`);
  });

  await test('MusicCast driver supports numeric-scale devices (max_volume=60)', async () => {
    const origGet = http.get;
    http.get = (url, opts, cb) => {
      const res = new EventEmitter();
      res.statusCode = 200;
      res.setEncoding = () => {};
      let payload = { response_code: 0 };
      if (url.includes('/getDeviceInfo')) payload = { response_code: 0, model_name: 'WX-021', api_version: 2.08, system_version: 1.92 };
      else if (url.includes('/getStatus')) payload = { response_code: 0, power: 'on', volume: 25, max_volume: 60, mute: false, input: 'spotify', actual_volume: { mode: 'numeric', value: 25, unit: '' } };
      else if (url.includes('/getFeatures')) payload = { response_code: 0, zone: [{ id: 'main', input_list: ['spotify', 'bluetooth'], sound_program_list: [] }] };
      else if (url.includes('/getNameText')) payload = { response_code: 0, zone_list: [{ id: 'main', text: 'Main' }], input_list: [{ id: 'spotify', text: 'Spotify' }], sound_program_list: [] };
      process.nextTick(() => {
        cb(res);
        res.emit('data', JSON.stringify(payload));
        res.emit('end');
      });
      const req = new EventEmitter();
      req.destroy = () => {};
      return req;
    };
    try {
      const mc = require(path.join(ROOT, 'drivers', 'musiccast.js'));
      mc.clearCache();
      const probed = await mc.probe('192.168.1.50');
      assert.strictEqual(probed.model, 'WX-021');
      const st = await mc.getState('192.168.1.50', 'main', true);
      assert.strictEqual(st.status.max_volume, 60);
      assert.strictEqual(st.status.actual_volume.mode, 'numeric');
      mc.clearCache();
    } finally {
      http.get = origGet;
    }
  });

  await test('Legacy HTTP XML driver parses status & formats PUT requests', async () => {
    const sent = [];
    const origReq = http.request;
    http.request = (opts, cb) => {
      let body = '';
      const req = new EventEmitter();
      req.write = (c) => { body += c.toString('utf8'); };
      req.destroy = () => {};
      req.end = () => {
        sent.push(body);
        const res = new EventEmitter();
        res.statusCode = 200;
        res.setEncoding = () => {};
        let xml = '<YAMAHA_AV rsp="PUT" RC="0"></YAMAHA_AV>';
        if (body.includes('<System><Config>GetParam')) {
          xml = '<YAMAHA_AV rsp="GET" RC="0"><System><Config><Model_Name>RX-V675</Model_Name><Version>1.60</Version><Feature_Existence><Main_Zone>1</Main_Zone><Zone_2>1</Zone_2></Feature_Existence></Config></System></YAMAHA_AV>';
        } else if (body.includes('Input_Sel_Item')) {
          xml = '<YAMAHA_AV rsp="GET" RC="0"><Main_Zone><Input><Input_Sel_Item><Item_1><Param>HDMI1</Param><Title>HDMI 1</Title></Item_1></Input_Sel_Item></Input></Main_Zone></YAMAHA_AV>';
        } else if (body.includes('Scene_Sel_Item')) {
          xml = '<YAMAHA_AV rsp="GET" RC="0"><Main_Zone><Scene><Scene_Sel_Item><Item_1><Param>Scene 1</Param><Title>Scene 1</Title></Item_1></Scene_Sel_Item></Scene></Main_Zone></YAMAHA_AV>';
        } else if (body.includes('Basic_Status')) {
          xml = '<YAMAHA_AV rsp="GET" RC="0"><Main_Zone><Basic_Status><Power_Control><Power>On</Power><Sleep>Off</Sleep></Power_Control><Volume><Lvl><Val>-350</Val><Exp>1</Exp><Unit>dB</Unit></Lvl><Mute>Off</Mute></Volume><Input><Input_Sel>HDMI1</Input_Sel><Input_Sel_Item_Info><Title>HDMI 1</Title></Input_Sel_Item_Info></Input><Surround><Program_Sel><Current><Straight>Off</Straight><Enhancer>On</Enhancer><Sound_Program>Sci-Fi</Sound_Program></Current></Program_Sel></Surround><Sound_Video><Pure_Direct><Mode>Off</Mode></Pure_Direct><Extra_Bass>Auto</Extra_Bass><Adaptive_DRC>Off</Adaptive_DRC><Tone><Bass><Val>0</Val><Exp>1</Exp></Bass><Treble><Val>0</Val><Exp>1</Exp></Treble></Tone><Dialogue_Adjust><Dialogue_Lvl>1</Dialogue_Lvl></Dialogue_Adjust></Sound_Video></Basic_Status></Main_Zone></YAMAHA_AV>';
        }
        process.nextTick(() => {
          cb(res);
          res.emit('data', xml);
          res.emit('end');
        });
      };
      return req;
    };
    try {
      const xmlDrv = require(path.join(ROOT, 'drivers', 'xml.js'));
      xmlDrv.clearCache();
      const probed = await xmlDrv.probe('192.168.1.60');
      assert.strictEqual(probed.model, 'RX-V675');
      const st = await xmlDrv.getState('192.168.1.60', 'main', true);
      assert.strictEqual(st.status.actual_volume.value, -35.0);
      await xmlDrv.setVolume('192.168.1.60', 'main', 81);
      assert.ok(sent[sent.length - 1].includes('<Val>-400</Val>'));
      xmlDrv.clearCache();
    } finally {
      http.request = origReq;
    }
  });

  await test('YNCA TCP:50000 driver parses responses & formats commands', async () => {
    const OrigSocket = net.Socket;
    const written = [];
    net.Socket = class MockSocket extends EventEmitter {
      setTimeout() {}
      destroy() {}
      connect(port, host, cb) {
        assert.strictEqual(port, 50000);
        process.nextTick(cb);
      }
      write(data) {
        written.push(data);
        if (data.includes('=?')) {
          const resp = [
            '@SYS:MODELNAME=RX-A2000',
            '@SYS:VERSION=3.10',
            '@MAIN:PWR=On',
            '@MAIN:VOL=-32.5',
            '@MAIN:MUTE=Off',
            '@MAIN:INP=HDMI2',
            '@MAIN:SOUNDPRG=Action Game',
            '@MAIN:STRAIGHT=Off',
            '@MAIN:ENHANCER=On',
            '@MAIN:PUREDIRMODE=Off',
            '@MAIN:ADAPTIVEDRC=Auto',
            '@MAIN:SLEEP=Off'
          ].join('\r\n') + '\r\n';
          process.nextTick(() => this.emit('data', Buffer.from(resp)));
        }
      }
    };
    try {
      delete require.cache[require.resolve(path.join(ROOT, 'drivers', 'ynca.js'))];
      const ynca = require(path.join(ROOT, 'drivers', 'ynca.js'));
      const probed = await ynca.probe('192.168.1.70');
      assert.strictEqual(probed.model, 'RX-A2000');
      const st = await ynca.getState('192.168.1.70', 'main');
      assert.strictEqual(st.status.actual_volume.value, -32.5);
      await ynca.setVolume('192.168.1.70', 'main', 81);
      assert.ok(written.some((w) => w.includes('@MAIN:VOL=-40.0')));
      ynca.clearCache();
    } finally {
      net.Socket = OrigSocket;
    }
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

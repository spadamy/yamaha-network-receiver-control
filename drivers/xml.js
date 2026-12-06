'use strict';

// Driver for Legacy Networked Yamaha AV Receivers (2010–2015, pre-MusicCast)
// Uses Yamaha HTTP XML Remote Control API: POST http://<ip>/YamahaRemoteControl/ctrl
// Covers RX-V473/573/673/773, RX-V475/575/675/775, RX-V477/577/677/777,
// RX-A710..3010, RX-A720..3020, RX-A730..3030, RX-A740..3040, RX-S600, R-N500, HTR-*, CX-A5000, etc.

const http = require('http');

const ZONE_MAP = {
  main: 'Main_Zone',
  zone2: 'Zone_2',
  zone3: 'Zone_3',
  zone4: 'Zone_4'
};

const DEFAULT_LEGACY_PROGRAMS = [
  'Hall in Munich', 'Hall in Vienna', 'Chamber', 'Cellar Club', 'The Roxy Theatre',
  'The Bottom Line', 'Sports', 'Action Game', 'Roleplaying Game', 'Music Video',
  'Standard', 'Spectacle', 'Sci-Fi', 'Adventure', 'Drama', 'Mono Movie',
  '2ch Stereo', '7ch Stereo', 'Surround Decoder', 'Straight'
];

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function xmlEscape(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function xmlUnescape(str) {
  return String(str || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function tagValue(xml, tag) {
  const rx = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'i');
  const m = rx.exec(xml);
  return m ? xmlUnescape(m[1].trim()) : '';
}

function xmlPost(ip, bodyXml, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const payload = Buffer.from(bodyXml, 'utf8');
    const req = http.request({
      host: ip,
      port: 80,
      path: '/YamahaRemoteControl/ctrl',
      method: 'POST',
      timeout: timeoutMs,
      headers: {
        'Content-Type': 'text/xml; charset="utf-8"',
        'Content-Length': payload.length
      }
    }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode && res.statusCode >= 400) {
          return reject(new Error(`Legacy XML HTTP ${res.statusCode}`));
        }
        resolve(data);
      });
    });
    req.on('timeout', () => req.destroy(new Error(`Timeout contacting Legacy Yamaha XML at ${ip}`)));
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

// Normalize volume between legacy tenths-of-dB (-805..+165) and unified 0..161 scale (161 = 0.0 dB, 81 = -40.0 dB)
function dbToUnifiedRaw(db) {
  if (!Number.isFinite(db)) return 81;
  return Math.max(0, Math.min(194, Math.round(db * 2 + 161)));
}

function unifiedRawToTenthsDb(raw) {
  const db = (raw - 161) * 0.5;
  // Legacy Yamaha uses 0.5 dB steps as integer tenths (e.g. -40.0 dB -> -400)
  return Math.round(db * 10);
}

function parseValExp(xmlBlock) {
  const val = Number(tagValue(xmlBlock, 'Val'));
  const exp = Number(tagValue(xmlBlock, 'Exp') || 1);
  if (!Number.isFinite(val)) return 0;
  return val / Math.pow(10, exp);
}

function normalizeId(param) {
  return String(param || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

const metaCache = {
  key: null,
  fetchedAt: 0,
  model: 'Yamaha AVR',
  version: '',
  availableZones: ['main'],
  inputs: [], // { id, param, text }
  scenes: []  // { num, param, text }
};

function clearCache() {
  metaCache.key = null;
  metaCache.fetchedAt = 0;
}

async function probe(ip) {
  const xml = await xmlPost(ip, '<YAMAHA_AV cmd="GET"><System><Config>GetParam</Config></System></YAMAHA_AV>', 2200);
  const model = tagValue(xml, 'Model_Name');
  if (!model || !xml.includes('<YAMAHA_AV')) {
    throw new Error('Not a Legacy Yamaha XML receiver');
  }
  return {
    protocol: 'xml',
    model,
    apiVersion: 'XML',
    firmware: tagValue(xml, 'Version') || '?'
  };
}

async function getMeta(ip, zone, force = false) {
  const z = ZONE_MAP[zone] ? zone : 'main';
  const zTag = ZONE_MAP[z];
  const key = `${ip}|${z}`;
  const now = Date.now();
  if (!force && metaCache.key === key && now - metaCache.fetchedAt < 5 * 60 * 1000) {
    return metaCache;
  }

  const sysXml = await xmlPost(ip, '<YAMAHA_AV cmd="GET"><System><Config>GetParam</Config></System></YAMAHA_AV>');
  const model = tagValue(sysXml, 'Model_Name') || 'Yamaha AVR';
  const version = tagValue(sysXml, 'Version') || '';

  const zones = ['main'];
  const featBlock = tagValue(sysXml, 'Feature_Existence');
  if (/Zone_2>\s*1/i.test(featBlock)) zones.push('zone2');
  if (/Zone_3>\s*1/i.test(featBlock)) zones.push('zone3');
  if (/Zone_4>\s*1/i.test(featBlock)) zones.push('zone4');

  // Parse input list
  const inputs = [];
  try {
    const inpXml = await xmlPost(ip, `<YAMAHA_AV cmd="GET"><${zTag}><Input><Input_Sel_Item>GetParam</Input_Sel_Item></Input></${zTag}></YAMAHA_AV>`);
    const itemRx = /<Item_\d+>([\s\S]*?)<\/Item_\d+>/gi;
    let m;
    while ((m = itemRx.exec(inpXml)) !== null) {
      const param = tagValue(m[1], 'Param');
      const title = tagValue(m[1], 'Title') || param;
      if (param) {
        inputs.push({ id: normalizeId(param), param, text: title.trim() });
      }
    }
  } catch {}

  if (!inputs.length) {
    for (const p of ['HDMI1', 'HDMI2', 'HDMI3', 'HDMI4', 'AV1', 'AV2', 'AUDIO1', 'TUNER', 'NET RADIO', 'Spotify', 'USB', 'SERVER', 'AirPlay', 'Bluetooth']) {
      inputs.push({ id: normalizeId(p), param: p, text: p });
    }
  }

  // Parse hardware scenes
  const scenes = [];
  try {
    const scXml = await xmlPost(ip, `<YAMAHA_AV cmd="GET"><${zTag}><Scene><Scene_Sel_Item>GetParam</Scene_Sel_Item></Scene></${zTag}></YAMAHA_AV>`);
    const itemRx = /<Item_(\d+)>([\s\S]*?)<\/Item_\1>/gi;
    let m;
    while ((m = itemRx.exec(scXml)) !== null) {
      const num = Number(m[1]);
      const param = tagValue(m[2], 'Param') || `Scene ${num}`;
      const title = tagValue(m[2], 'Title') || param;
      if (num >= 1 && num <= 12) {
        scenes.push({ num, param, text: title.trim() });
      }
    }
  } catch {}

  metaCache.key = key;
  metaCache.fetchedAt = now;
  metaCache.model = model;
  metaCache.version = version;
  metaCache.availableZones = zones;
  metaCache.inputs = inputs;
  metaCache.scenes = scenes.length ? scenes : [
    { num: 1, param: 'Scene 1', text: 'Scene 1' },
    { num: 2, param: 'Scene 2', text: 'Scene 2' },
    { num: 3, param: 'Scene 3', text: 'Scene 3' },
    { num: 4, param: 'Scene 4', text: 'Scene 4' }
  ];

  return metaCache;
}

function findInputParam(meta, idOrParam) {
  const found = meta.inputs.find((x) => x.id === idOrParam || x.param.toLowerCase() === String(idOrParam).toLowerCase());
  return found ? found.param : String(idOrParam).toUpperCase();
}

function programToId(name) {
  return normalizeId(name).replace(/_/g, '-');
}

function findProgramName(idOrName) {
  const found = DEFAULT_LEGACY_PROGRAMS.find(
    (p) => p.toLowerCase() === String(idOrName).toLowerCase() || normalizeId(p) === normalizeId(idOrName)
  );
  return found || idOrName;
}

function parseSleepMinutes(text) {
  const m = /(\d+)/.exec(String(text || ''));
  return m ? Number(m[1]) : 0;
}

async function getState(ip, zone, forceMeta = false) {
  const z = ZONE_MAP[zone] ? zone : 'main';
  const zTag = ZONE_MAP[z];
  const meta = await getMeta(ip, z, forceMeta);

  const basicXml = await xmlPost(ip, `<YAMAHA_AV cmd="GET"><${zTag}><Basic_Status>GetParam</Basic_Status></${zTag}></YAMAHA_AV>`);
  const powerRaw = tagValue(basicXml, 'Power').toLowerCase();
  const volBlock = tagValue(basicXml, 'Volume');
  const lvlBlock = tagValue(volBlock, 'Lvl');
  const dbVal = parseValExp(lvlBlock);
  const mute = tagValue(volBlock, 'Mute').toLowerCase() === 'on';

  const inputBlock = tagValue(basicXml, 'Input');
  const inputSel = tagValue(inputBlock, 'Input_Sel');
  const inputTitle = tagValue(inputBlock, 'Title') || inputSel;
  const inputId = normalizeId(inputSel);

  const surrBlock = tagValue(basicXml, 'Surround');
  const isStraight = tagValue(surrBlock, 'Straight').toLowerCase() === 'on';
  const enhancer = tagValue(surrBlock, 'Enhancer').toLowerCase() === 'on';
  const progName = isStraight ? 'Straight' : (tagValue(surrBlock, 'Sound_Program') || 'Standard');

  const svBlock = tagValue(basicXml, 'Sound_Video');
  const pureDirect = tagValue(tagValue(svBlock, 'Pure_Direct'), 'Mode').toLowerCase() === 'on';
  const extraBass = tagValue(svBlock, 'Extra_Bass').toLowerCase() === 'auto';
  const adaptiveDrc = tagValue(svBlock, 'Adaptive_DRC').toLowerCase() === 'auto';
  const bassDb = parseValExp(tagValue(svBlock, 'Bass'));
  const trebleDb = parseValExp(tagValue(svBlock, 'Treble'));
  const dlgLvl = Number(tagValue(svBlock, 'Dialogue_Lvl') || 0);
  const sleepMins = parseSleepMinutes(tagValue(basicXml, 'Sleep'));

  const programList = DEFAULT_LEGACY_PROGRAMS.map((p) => ({
    id: normalizeId(p),
    text: p
  }));

  return {
    protocol: 'xml',
    zone: z,
    availableZones: meta.availableZones,
    status: {
      response_code: 0,
      power: powerRaw === 'on' ? 'on' : 'standby',
      sleep: sleepMins,
      volume: dbToUnifiedRaw(dbVal),
      max_volume: 161,
      mute,
      input: inputId,
      input_text: inputTitle,
      sound_program: normalizeId(progName),
      pure_direct: pureDirect,
      enhancer,
      extra_bass: extraBass,
      adaptive_drc: adaptiveDrc,
      tone_control: {
        mode: 'manual',
        bass: Math.round(bassDb * 2),
        treble: Math.round(trebleDb * 2)
      },
      dialogue_level: Number.isFinite(dlgLvl) ? dlgLvl : 0,
      subwoofer_volume: 0,
      actual_volume: {
        mode: 'db',
        value: Number(dbVal.toFixed(1)),
        unit: 'dB'
      }
    },
    playInfo: null,
    signalInfo: null,
    deviceInfo: {
      model_name: meta.model,
      api_version: 'Legacy XML',
      system_version: meta.version || '—'
    },
    locationInfo: { name: 'Yamaha' },
    nameText: {
      zone_list: meta.availableZones.map((id) => ({ id, text: id.toUpperCase() })),
      input_list: meta.inputs.map((i) => ({ id: i.id, text: i.text })),
      sound_program_list: programList
    },
    mainZoneFeatures: {
      id: z,
      input_list: meta.inputs.map((i) => i.id),
      sound_program_list: programList.map((p) => p.id),
      scene_num: meta.scenes.length
    },
    hardwareScenes: meta.scenes,
    presets: []
  };
}

async function getCurrentVolume(ip, zone) {
  const st = await getState(ip, zone, false);
  return { volume: st.status.volume, maxVolume: 161 };
}

async function setPower(ip, zone, power) {
  const zTag = ZONE_MAP[zone] || 'Main_Zone';
  const val = power === 'on' ? 'On' : 'Standby';
  await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Power_Control><Power>${val}</Power></Power_Control></${zTag}></YAMAHA_AV>`);
  return { response_code: 0 };
}

async function setVolume(ip, zone, volume, step) {
  const zTag = ZONE_MAP[zone] || 'Main_Zone';
  if (volume === 'up' || volume === 'down') {
    const cur = await getCurrentVolume(ip, zone);
    const delta = (volume === 'up' ? 1 : -1) * (Number(step) || 1);
    const nextRaw = Math.max(0, Math.min(161, cur.volume + delta));
    const tenths = unifiedRawToTenthsDb(nextRaw);
    await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Volume><Lvl><Val>${tenths}</Val><Exp>1</Exp><Unit>dB</Unit></Lvl></Volume></${zTag}></YAMAHA_AV>`);
    return { response_code: 0 };
  }
  const tenths = unifiedRawToTenthsDb(Math.round(volume));
  await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Volume><Lvl><Val>${tenths}</Val><Exp>1</Exp><Unit>dB</Unit></Lvl></Volume></${zTag}></YAMAHA_AV>`);
  return { response_code: 0 };
}

async function setMute(ip, zone, enable) {
  const zTag = ZONE_MAP[zone] || 'Main_Zone';
  await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Volume><Mute>${enable ? 'On' : 'Off'}</Mute></Volume></${zTag}></YAMAHA_AV>`);
  return { response_code: 0 };
}

async function setInput(ip, zone, input) {
  const zTag = ZONE_MAP[zone] || 'Main_Zone';
  const meta = await getMeta(ip, zone, false);
  const param = xmlEscape(findInputParam(meta, input));
  await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Input><Input_Sel>${param}</Input_Sel></Input></${zTag}></YAMAHA_AV>`);
  return { response_code: 0 };
}

async function setSoundProgram(ip, zone, program) {
  const zTag = ZONE_MAP[zone] || 'Main_Zone';
  const name = findProgramName(program);
  if (name.toLowerCase() === 'straight') {
    await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Surround><Program_Sel><Current><Straight>On</Straight></Current></Program_Sel></Surround></${zTag}></YAMAHA_AV>`);
  } else {
    await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Surround><Program_Sel><Current><Straight>Off</Straight><Sound_Program>${xmlEscape(name)}</Sound_Program></Current></Program_Sel></Surround></${zTag}></YAMAHA_AV>`);
  }
  return { response_code: 0 };
}

async function recallScene(ip, zone, num) {
  const zTag = ZONE_MAP[zone] || 'Main_Zone';
  await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Scene><Scene_Load>Scene ${num}</Scene_Load></Scene></${zTag}></YAMAHA_AV>`);
  return { response_code: 0 };
}

async function setToggle(ip, zone, feature, enable) {
  const zTag = ZONE_MAP[zone] || 'Main_Zone';
  if (feature === 'pure_direct') {
    await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Sound_Video><Pure_Direct><Mode>${enable ? 'On' : 'Off'}</Mode></Pure_Direct></Sound_Video></${zTag}></YAMAHA_AV>`);
  } else if (feature === 'enhancer') {
    await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Surround><Program_Sel><Current><Enhancer>${enable ? 'On' : 'Off'}</Enhancer></Current></Program_Sel></Surround></${zTag}></YAMAHA_AV>`);
  } else if (feature === 'extra_bass') {
    await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Sound_Video><Extra_Bass>${enable ? 'Auto' : 'Off'}</Extra_Bass></Sound_Video></${zTag}></YAMAHA_AV>`);
  } else if (feature === 'adaptive_drc') {
    await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Sound_Video><Adaptive_DRC>${enable ? 'Auto' : 'Off'}</Adaptive_DRC></Sound_Video></${zTag}></YAMAHA_AV>`);
  }
  return { response_code: 0 };
}

async function setTone(ip, zone, body) {
  const zTag = ZONE_MAP[zone] || 'Main_Zone';
  if (typeof body.bass === 'number') {
    const val = Math.max(-60, Math.min(60, Math.round(body.bass) * 5));
    await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Sound_Video><Tone><Bass><Val>${val}</Val><Exp>1</Exp><Unit>dB</Unit></Bass></Tone></Sound_Video></${zTag}></YAMAHA_AV>`);
  }
  if (typeof body.treble === 'number') {
    const val = Math.max(-60, Math.min(60, Math.round(body.treble) * 5));
    await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Sound_Video><Tone><Treble><Val>${val}</Val><Exp>1</Exp><Unit>dB</Unit></Treble></Tone></Sound_Video></${zTag}></YAMAHA_AV>`);
  }
  if (typeof body.dialogue_level === 'number') {
    const val = Math.max(0, Math.min(3, Math.round(body.dialogue_level)));
    await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Sound_Video><Dialogue_Adjust><Dialogue_Lvl>${val}</Dialogue_Lvl></Dialogue_Adjust></Sound_Video></${zTag}></YAMAHA_AV>`);
  }
  return { response_code: 0 };
}

async function setPlayback(ip, zone, playback) {
  const map = {
    play: 'Play',
    pause: 'Pause',
    play_pause: 'Play',
    stop: 'Stop',
    next: 'Skip Fwd',
    previous: 'Skip Rev'
  };
  const cmd = map[playback] || 'Play';
  const st = await getState(ip, zone, false);
  const srcTag = /spotify/i.test(st.status.input) ? 'Spotify' : (/usb/i.test(st.status.input) ? 'USB' : 'NET_RADIO');
  await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${srcTag}><Play_Control><Playback>${cmd}</Playback></Play_Control></${srcTag}></YAMAHA_AV>`).catch(() => null);
  return { response_code: 0 };
}

async function setSleep(ip, zone, sleep) {
  const zTag = ZONE_MAP[zone] || 'Main_Zone';
  const val = Number(sleep) > 0 ? `${Number(sleep)} min` : 'Off';
  await xmlPost(ip, `<YAMAHA_AV cmd="PUT"><${zTag}><Power_Control><Sleep>${val}</Sleep></Power_Control></${zTag}></YAMAHA_AV>`);
  return { response_code: 0 };
}

async function applyScene(ip, zone, scene, safeMaxVolume) {
  const a = scene.actions || {};
  const steps = [];
  if (a.powerOn) {
    await setPower(ip, zone, 'on');
    steps.push('power=on');
    await sleepMs(650);
  }
  if (a.input) {
    await setInput(ip, zone, a.input).catch(() => null);
    steps.push(`input=${a.input}`);
    await sleepMs(180);
  }
  if (a.sound_program && a.pure_direct !== true) {
    await setSoundProgram(ip, zone, a.sound_program).catch(() => null);
    steps.push(`dsp=${a.sound_program}`);
  }
  if (typeof a.volume === 'number') {
    const clamped = Math.max(0, Math.min(safeMaxVolume, Math.round(a.volume)));
    await setVolume(ip, zone, clamped);
    steps.push(`vol=${clamped}`);
  }
  if (a.unmute === true) await setMute(ip, zone, false).catch(() => null);
  for (const feat of ['extra_bass', 'enhancer', 'adaptive_drc', 'pure_direct']) {
    if (typeof a[feat] === 'boolean') await setToggle(ip, zone, feat, a[feat]).catch(() => null);
  }
  if (typeof a.bass === 'number' || typeof a.treble === 'number' || typeof a.dialogue_level === 'number') {
    await setTone(ip, zone, a).catch(() => null);
  }
  if (typeof a.sleep === 'number') await setSleep(ip, zone, a.sleep).catch(() => null);
  return { ok: true, applied: steps };
}

module.exports = {
  id: 'xml',
  label: 'Yamaha Legacy HTTP XML',
  clearCache,
  probe,
  getState,
  getCurrentVolume,
  setPower,
  setVolume,
  setMute,
  setInput,
  setSoundProgram,
  recallScene,
  setToggle,
  setTone,
  setPlayback,
  setSleep,
  applyScene
};

'use strict';

// Driver for Older Networked Yamaha AV Receivers (2009–2012)
// Uses Yamaha YNCA Plain-Text Protocol over TCP Port 50000
// Covers RX-V671, RX-V867, RX-V1067/2067/3067, RX-A1000/2000/3000, etc.

const net = require('net');

const ZONE_PREFIX = {
  main: 'MAIN',
  zone2: 'ZONE2',
  zone3: 'ZONE3',
  zone4: 'ZONE4'
};

const YNCA_INPUTS = [
  'HDMI1', 'HDMI2', 'HDMI3', 'HDMI4', 'AV1', 'AV2', 'AV3', 'AV4',
  'AUDIO1', 'AUDIO2', 'TUNER', 'NET RADIO', 'USB', 'SERVER', 'AirPlay', 'V-AUX'
];

const YNCA_PROGRAMS = [
  'Hall in Munich', 'Hall in Vienna', 'Chamber', 'Sports', 'Action Game',
  'Roleplaying Game', 'Music Video', 'Standard', 'Spectacle', 'Sci-Fi',
  'Adventure', 'Drama', '2ch Stereo', '7ch Stereo', 'Surround Decoder', 'Straight'
];

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeId(s) {
  return String(s || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function dbToUnifiedRaw(db) {
  if (!Number.isFinite(db)) return 81;
  return Math.max(0, Math.min(194, Math.round(db * 2 + 161)));
}

function unifiedRawToDbStr(raw) {
  const db = (raw - 161) * 0.5;
  return db.toFixed(1);
}

// Send one or more YNCA lines on TCP port 50000 and collect response map
function yncaExchange(ip, commands, timeoutMs = 1800) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let buffer = '';
    const responses = {};
    let settled = false;

    const finish = (err) => {
      if (settled) return;
      settled = true;
      try { socket.destroy(); } catch {}
      if (err) reject(err);
      else resolve(responses);
    };

    socket.setTimeout(timeoutMs);
    socket.on('timeout', () => {
      if (Object.keys(responses).length > 0) finish(null);
      else finish(new Error(`Timeout on Yamaha YNCA TCP:50000 (${ip})`));
    });
    socket.on('error', (err) => finish(err));

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      for (const line of lines) {
        const m = /^@([A-Z0-9_]+:[A-Z0-9_]+)=(.*)$/.exec(line.trim());
        if (m) {
          responses[m[1]] = m[2].trim();
        }
      }
      if (Object.keys(responses).length >= commands.length) {
        setTimeout(() => finish(null), 60);
      }
    });

    socket.connect(50000, ip, () => {
      const payload = commands.map((c) => `${c}\r\n`).join('');
      socket.write(payload);
      // YNCA writes don't always echo back all lines, so resolve briefly after send if no queries
      const hasQuery = commands.some((c) => c.endsWith('=?'));
      if (!hasQuery) {
        setTimeout(() => finish(null), 220);
      }
    });
  });
}

let cachedModel = null;
let cachedIp = null;

function clearCache() {
  cachedModel = null;
  cachedIp = null;
}

async function probe(ip) {
  const res = await yncaExchange(ip, ['@SYS:MODELNAME=?', '@SYS:VERSION=?'], 1800);
  const model = res['SYS:MODELNAME'];
  if (!model) throw new Error('Not a Yamaha YNCA TCP:50000 device');
  cachedIp = ip;
  cachedModel = model;
  return {
    protocol: 'ynca',
    model,
    apiVersion: 'YNCA TCP',
    firmware: res['SYS:VERSION'] || '—'
  };
}

async function getState(ip, zone) {
  const z = ZONE_PREFIX[zone] ? zone : 'main';
  const zp = ZONE_PREFIX[z];

  const cmds = [
    `@${zp}:PWR=?`,
    `@${zp}:VOL=?`,
    `@${zp}:MUTE=?`,
    `@${zp}:INP=?`,
    `@${zp}:SOUNDPRG=?`,
    `@${zp}:STRAIGHT=?`,
    `@${zp}:ENHANCER=?`,
    `@${zp}:PUREDIRMODE=?`,
    `@${zp}:ADAPTIVEDRC=?`,
    `@${zp}:SLEEP=?`
  ];
  if (cachedIp !== ip || !cachedModel) {
    cmds.unshift('@SYS:MODELNAME=?', '@SYS:VERSION=?');
  }

  const res = await yncaExchange(ip, cmds, 2200);
  if (res['SYS:MODELNAME']) {
    cachedIp = ip;
    cachedModel = res['SYS:MODELNAME'];
  }

  const powerOn = (res[`${zp}:PWR`] || '').toLowerCase() === 'on';
  const dbVal = Number(res[`${zp}:VOL`]);
  const safeDb = Number.isFinite(dbVal) ? dbVal : -40.0;
  const mute = (res[`${zp}:MUTE`] || '').toLowerCase() === 'on';
  const inpRaw = res[`${zp}:INP`] || 'HDMI1';
  const straight = (res[`${zp}:STRAIGHT`] || '').toLowerCase() === 'on';
  const progRaw = straight ? 'Straight' : (res[`${zp}:SOUNDPRG`] || 'Standard');
  const sleepMatch = /(\d+)/.exec(res[`${zp}:SLEEP`] || '');

  const inputList = YNCA_INPUTS.map((p) => ({ id: normalizeId(p), text: p }));
  const programList = YNCA_PROGRAMS.map((p) => ({ id: normalizeId(p), text: p }));

  return {
    protocol: 'ynca',
    zone: z,
    availableZones: ['main', 'zone2'],
    status: {
      response_code: 0,
      power: powerOn ? 'on' : 'standby',
      sleep: sleepMatch ? Number(sleepMatch[1]) : 0,
      volume: dbToUnifiedRaw(safeDb),
      max_volume: 161,
      mute,
      input: normalizeId(inpRaw),
      input_text: inpRaw,
      sound_program: normalizeId(progRaw),
      pure_direct: (res[`${zp}:PUREDIRMODE`] || '').toLowerCase() === 'on',
      enhancer: (res[`${zp}:ENHANCER`] || '').toLowerCase() === 'on',
      extra_bass: false,
      adaptive_drc: (res[`${zp}:ADAPTIVEDRC`] || '').toLowerCase() === 'auto',
      tone_control: { mode: 'manual', bass: 0, treble: 0 },
      dialogue_level: 0,
      subwoofer_volume: 0,
      actual_volume: { mode: 'db', value: Number(safeDb.toFixed(1)), unit: 'dB' }
    },
    playInfo: null,
    signalInfo: null,
    deviceInfo: {
      model_name: cachedModel || 'Yamaha YNCA',
      api_version: 'YNCA TCP:50000',
      system_version: res['SYS:VERSION'] || '—'
    },
    locationInfo: { name: 'Yamaha' },
    nameText: {
      zone_list: [{ id: 'main', text: 'MAIN' }, { id: 'zone2', text: 'ZONE2' }],
      input_list: inputList,
      sound_program_list: programList
    },
    mainZoneFeatures: {
      id: z,
      input_list: inputList.map((i) => i.id),
      sound_program_list: programList.map((p) => p.id),
      scene_num: 4
    },
    hardwareScenes: [
      { num: 1, text: 'Scene 1' },
      { num: 2, text: 'Scene 2' },
      { num: 3, text: 'Scene 3' },
      { num: 4, text: 'Scene 4' }
    ],
    presets: []
  };
}

async function getCurrentVolume(ip, zone) {
  const zp = ZONE_PREFIX[zone] || 'MAIN';
  const res = await yncaExchange(ip, [`@${zp}:VOL=?`], 1500);
  const db = Number(res[`${zp}:VOL`]);
  return { volume: dbToUnifiedRaw(Number.isFinite(db) ? db : -40), maxVolume: 161 };
}

async function setPower(ip, zone, power) {
  const zp = ZONE_PREFIX[zone] || 'MAIN';
  await yncaExchange(ip, [`@${zp}:PWR=${power === 'on' ? 'On' : 'Standby'}`]);
  return { response_code: 0 };
}

async function setVolume(ip, zone, volume, step) {
  const zp = ZONE_PREFIX[zone] || 'MAIN';
  if (volume === 'up' || volume === 'down') {
    const cur = await getCurrentVolume(ip, zone);
    const delta = (volume === 'up' ? 1 : -1) * (Number(step) || 1);
    const next = Math.max(0, Math.min(161, cur.volume + delta));
    await yncaExchange(ip, [`@${zp}:VOL=${unifiedRawToDbStr(next)}`]);
    return { response_code: 0 };
  }
  await yncaExchange(ip, [`@${zp}:VOL=${unifiedRawToDbStr(Math.round(volume))}`]);
  return { response_code: 0 };
}

async function setMute(ip, zone, enable) {
  const zp = ZONE_PREFIX[zone] || 'MAIN';
  await yncaExchange(ip, [`@${zp}:MUTE=${enable ? 'On' : 'Off'}`]);
  return { response_code: 0 };
}

async function setInput(ip, zone, input) {
  const zp = ZONE_PREFIX[zone] || 'MAIN';
  const match = YNCA_INPUTS.find((x) => normalizeId(x) === normalizeId(input)) || String(input).toUpperCase();
  await yncaExchange(ip, [`@${zp}:INP=${match}`]);
  return { response_code: 0 };
}

async function setSoundProgram(ip, zone, program) {
  const zp = ZONE_PREFIX[zone] || 'MAIN';
  const match = YNCA_PROGRAMS.find((x) => normalizeId(x) === normalizeId(program)) || program;
  if (match.toLowerCase() === 'straight') {
    await yncaExchange(ip, [`@${zp}:STRAIGHT=On`]);
  } else {
    await yncaExchange(ip, [`@${zp}:STRAIGHT=Off`, `@${zp}:SOUNDPRG=${match}`]);
  }
  return { response_code: 0 };
}

async function recallScene(ip, zone, num) {
  const zp = ZONE_PREFIX[zone] || 'MAIN';
  await yncaExchange(ip, [`@${zp}:SCENE=Scene ${num}`]);
  return { response_code: 0 };
}

async function setToggle(ip, zone, feature, enable) {
  const zp = ZONE_PREFIX[zone] || 'MAIN';
  if (feature === 'pure_direct') await yncaExchange(ip, [`@${zp}:PUREDIRMODE=${enable ? 'On' : 'Off'}`]);
  else if (feature === 'enhancer') await yncaExchange(ip, [`@${zp}:ENHANCER=${enable ? 'On' : 'Off'}`]);
  else if (feature === 'adaptive_drc') await yncaExchange(ip, [`@${zp}:ADAPTIVEDRC=${enable ? 'Auto' : 'Off'}`]);
  return { response_code: 0 };
}

async function setTone(ip, zone, body) {
  const zp = ZONE_PREFIX[zone] || 'MAIN';
  const cmds = [];
  if (typeof body.bass === 'number') cmds.push(`@${zp}:TONEBASS=${(Math.round(body.bass) * 0.5).toFixed(1)}`);
  if (typeof body.treble === 'number') cmds.push(`@${zp}:TONETREBLE=${(Math.round(body.treble) * 0.5).toFixed(1)}`);
  if (cmds.length) await yncaExchange(ip, cmds);
  return { response_code: 0 };
}

async function setPlayback(ip, zone, playback) {
  const map = { play: 'Play', pause: 'Pause', play_pause: 'Play', stop: 'Stop', next: 'Skip Fwd', previous: 'Skip Rev' };
  await yncaExchange(ip, [`@NETRADIO:PLAYBACK=${map[playback] || 'Play'}`]).catch(() => null);
  return { response_code: 0 };
}

async function setSleep(ip, zone, sleep) {
  const zp = ZONE_PREFIX[zone] || 'MAIN';
  const val = Number(sleep) > 0 ? `${Number(sleep)} min` : 'Off';
  await yncaExchange(ip, [`@${zp}:SLEEP=${val}`]);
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
  for (const feat of ['enhancer', 'adaptive_drc', 'pure_direct']) {
    if (typeof a[feat] === 'boolean') await setToggle(ip, zone, feat, a[feat]).catch(() => null);
  }
  if (typeof a.bass === 'number' || typeof a.treble === 'number') await setTone(ip, zone, a).catch(() => null);
  if (typeof a.sleep === 'number') await setSleep(ip, zone, a.sleep).catch(() => null);
  return { ok: true, applied: steps };
}

module.exports = {
  id: 'ynca',
  label: 'Yamaha YNCA (TCP:50000)',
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

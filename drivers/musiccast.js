'use strict';

const http = require('http');

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function httpGetJson(ip, apiPath, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const url = `http://${ip}/YamahaExtendedControl/v1${apiPath}`;
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode && res.statusCode >= 400) {
          return reject(new Error(`HTTP ${res.statusCode} on ${apiPath}`));
        }
        try {
          resolve(JSON.parse(data));
        } catch (err) {
          reject(new Error(`Invalid JSON from MusicCast (${apiPath}): ${err.message}`));
        }
      });
    });
    req.on('timeout', () => req.destroy(new Error(`Timeout contacting Yamaha at ${ip}`)));
    req.on('error', reject);
  });
}

function safeZone(zone) {
  return ['main', 'zone2', 'zone3', 'zone4'].includes(zone) ? zone : 'main';
}

const metaCache = {
  key: null,
  fetchedAt: 0,
  deviceInfo: null,
  locationInfo: null,
  nameText: null,
  features: null,
  presets: null,
  sceneInfo: null
};

function clearCache() {
  metaCache.key = null;
  metaCache.fetchedAt = 0;
}

async function probe(ip) {
  const info = await httpGetJson(ip, '/system/getDeviceInfo', 2000);
  if (info && info.response_code === 0 && info.model_name) {
    return {
      protocol: 'musiccast',
      model: info.model_name,
      apiVersion: info.api_version,
      firmware: info.system_version
    };
  }
  throw new Error('Not a MusicCast YXC device');
}

async function getMeta(ip, zone, force = false) {
  const z = safeZone(zone);
  const key = `${ip}|${z}`;
  const now = Date.now();
  if (!force && metaCache.key === key && now - metaCache.fetchedAt < 5 * 60 * 1000 && metaCache.deviceInfo) {
    return metaCache;
  }

  const [deviceInfo, locationInfo, nameText] = await Promise.all([
    httpGetJson(ip, '/system/getDeviceInfo').catch(() => null),
    httpGetJson(ip, '/system/getLocationInfo').catch(() => null),
    httpGetJson(ip, '/system/getNameText').catch(() => null)
  ]);
  const [features, presets, sceneInfo] = await Promise.all([
    httpGetJson(ip, '/system/getFeatures').catch(() => null),
    httpGetJson(ip, '/netusb/getPresetInfo').catch(() => null),
    httpGetJson(ip, `/${z}/getSceneInfo`).catch(() => null)
  ]);

  if (deviceInfo) {
    metaCache.key = key;
    metaCache.fetchedAt = now;
    metaCache.deviceInfo = deviceInfo;
    metaCache.locationInfo = locationInfo;
    metaCache.nameText = nameText;
    metaCache.features = features;
    metaCache.presets = presets;
    metaCache.sceneInfo = sceneInfo;
  }
  return metaCache;
}

async function getState(ip, zone, forceMeta = false) {
  const z = safeZone(zone);
  const [status, playInfo, signalInfo] = await Promise.all([
    httpGetJson(ip, `/${z}/getStatus`),
    httpGetJson(ip, '/netusb/getPlayInfo').catch(() => null),
    httpGetJson(ip, `/${z}/getSignalInfo`).catch(() => null)
  ]);
  const meta = await getMeta(ip, z, forceMeta);
  const zoneFeatures = meta.features?.zone?.find((item) => item.id === z) || meta.features?.zone?.[0] || null;
  const availableZones = (meta.features?.zone || []).map((item) => item.id);

  return {
    protocol: 'musiccast',
    zone: z,
    availableZones: availableZones.length ? availableZones : ['main'],
    status,
    playInfo,
    signalInfo,
    deviceInfo: meta.deviceInfo,
    locationInfo: meta.locationInfo,
    nameText: meta.nameText,
    mainZoneFeatures: zoneFeatures,
    hardwareScenes: meta.sceneInfo?.scene_list || [],
    presets: meta.presets?.preset_info || []
  };
}

async function setPower(ip, zone, power) {
  return httpGetJson(ip, `/${safeZone(zone)}/setPower?power=${encodeURIComponent(power)}`);
}

async function getCurrentVolume(ip, zone) {
  const st = await httpGetJson(ip, `/${safeZone(zone)}/getStatus`);
  return { volume: Number(st.volume) || 0, maxVolume: Number(st.max_volume) || 161 };
}

async function setVolume(ip, zone, volume, step) {
  const z = safeZone(zone);
  if (volume === 'up' || volume === 'down') {
    return httpGetJson(ip, `/${z}/setVolume?volume=${volume}&step=${step}`);
  }
  return httpGetJson(ip, `/${z}/setVolume?volume=${Math.round(volume)}`);
}

async function setMute(ip, zone, enable) {
  return httpGetJson(ip, `/${safeZone(zone)}/setMute?enable=${Boolean(enable)}`);
}

async function setInput(ip, zone, input) {
  return httpGetJson(ip, `/${safeZone(zone)}/setInput?input=${encodeURIComponent(input)}`);
}

async function setSoundProgram(ip, zone, program) {
  return httpGetJson(ip, `/${safeZone(zone)}/setSoundProgram?program=${encodeURIComponent(program)}`);
}

async function recallScene(ip, zone, num) {
  return httpGetJson(ip, `/${safeZone(zone)}/recallScene?num=${num}`);
}

async function setToggle(ip, zone, feature, enable) {
  const map = {
    pure_direct: '/setPureDirect',
    enhancer: '/setEnhancer',
    extra_bass: '/setExtraBass',
    adaptive_drc: '/setAdaptiveDrc'
  };
  if (!map[feature]) throw new Error('Invalid feature');
  return httpGetJson(ip, `/${safeZone(zone)}${map[feature]}?enable=${Boolean(enable)}`);
}

async function setTone(ip, zone, body) {
  const z = safeZone(zone);
  const results = {};
  if (typeof body.bass === 'number' || typeof body.treble === 'number') {
    const params = new URLSearchParams({ mode: 'manual' });
    if (typeof body.bass === 'number') params.set('bass', String(Math.max(-12, Math.min(12, Math.round(body.bass)))));
    if (typeof body.treble === 'number') params.set('treble', String(Math.max(-12, Math.min(12, Math.round(body.treble)))));
    results.tone = await httpGetJson(ip, `/${z}/setToneControl?${params.toString()}`);
  }
  if (typeof body.dialogue_level === 'number') {
    results.dialogue = await httpGetJson(ip, `/${z}/setDialogueLevel?value=${Math.max(0, Math.min(3, Math.round(body.dialogue_level)))}`);
  }
  if (typeof body.subwoofer_volume === 'number') {
    results.subwoofer = await httpGetJson(ip, `/${z}/setSubwooferVolume?volume=${Math.max(-12, Math.min(12, Math.round(body.subwoofer_volume)))}`);
  }
  return results;
}

async function setPlayback(ip, zone, playback) {
  return httpGetJson(ip, `/netusb/setPlayback?playback=${encodeURIComponent(playback)}`);
}

async function setSleep(ip, zone, sleep) {
  return httpGetJson(ip, `/${safeZone(zone)}/setSleep?sleep=${Number(sleep)}`);
}

async function applyScene(ip, zone, scene, safeMaxVolume) {
  const z = safeZone(zone);
  const a = scene.actions || {};
  const steps = [];

  if (a.powerOn) {
    const cur = await httpGetJson(ip, `/${z}/getStatus`);
    if (cur.power !== 'on') {
      await setPower(ip, z, 'on');
      steps.push('power=on');
      await sleepMs(650);
    }
  }
  if (a.input) {
    await setInput(ip, z, a.input).catch(() => null);
    steps.push(`input=${a.input}`);
    await sleepMs(180);
  }
  if (a.pure_direct === false) {
    await setToggle(ip, z, 'pure_direct', false).catch(() => null);
  }
  if (a.sound_program && a.pure_direct !== true) {
    await setSoundProgram(ip, z, a.sound_program).catch(() => null);
    steps.push(`dsp=${a.sound_program}`);
  }
  if (typeof a.volume === 'number') {
    const clamped = Math.max(0, Math.min(safeMaxVolume, Math.round(a.volume)));
    await setVolume(ip, z, clamped);
    steps.push(`vol=${clamped}`);
  }
  if (a.unmute === true) {
    await setMute(ip, z, false).catch(() => null);
  }
  for (const feat of ['extra_bass', 'enhancer', 'adaptive_drc']) {
    if (typeof a[feat] === 'boolean') {
      await setToggle(ip, z, feat, a[feat]).catch(() => null);
    }
  }
  if (typeof a.bass === 'number' || typeof a.treble === 'number' || typeof a.dialogue_level === 'number' || typeof a.subwoofer_volume === 'number') {
    await setTone(ip, z, a).catch(() => null);
  }
  if (typeof a.sleep === 'number') {
    await setSleep(ip, z, a.sleep).catch(() => null);
  }
  if (a.pure_direct === true) {
    await setToggle(ip, z, 'pure_direct', true).catch(() => null);
  }
  return { ok: true, applied: steps };
}

module.exports = {
  id: 'musiccast',
  label: 'Yamaha MusicCast (YXC JSON)',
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

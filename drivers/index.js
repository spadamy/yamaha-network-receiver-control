'use strict';

const musiccast = require('./musiccast');
const xml = require('./xml');
const ynca = require('./ynca');

const DRIVERS = { musiccast, xml, ynca };

const detectedCache = {
  ip: null,
  protocol: null,
  detectedAt: 0
};

function clearAllCaches() {
  detectedCache.ip = null;
  detectedCache.protocol = null;
  detectedCache.detectedAt = 0;
  musiccast.clearCache();
  xml.clearCache();
  ynca.clearCache();
}

async function detectProtocol(ip) {
  const now = Date.now();
  if (detectedCache.ip === ip && detectedCache.protocol && now - detectedCache.detectedAt < 5 * 60 * 1000) {
    return detectedCache.protocol;
  }

  // Probe in priority order (all strictly read-only):
  // 1. MusicCast YXC JSON (2015+ AVRs, Aventage, R-N stereo, MusicCast speakers)
  // 2. Legacy HTTP XML /YamahaRemoteControl/ctrl (2010–2015 AVRs & Aventage)
  // 3. Legacy YNCA TCP:50000 (2009–2012 AVRs)
  for (const driver of [musiccast, xml, ynca]) {
    try {
      await driver.probe(ip);
      detectedCache.ip = ip;
      detectedCache.protocol = driver.id;
      detectedCache.detectedAt = now;
      return driver.id;
    } catch {}
  }
  throw new Error(`No supported Yamaha protocol (MusicCast / XML / YNCA) responded at ${ip}`);
}

async function resolveDriver(ip, preferredProtocol = 'auto') {
  if (preferredProtocol && preferredProtocol !== 'auto' && DRIVERS[preferredProtocol]) {
    return DRIVERS[preferredProtocol];
  }
  const detected = await detectProtocol(ip);
  return DRIVERS[detected];
}

module.exports = {
  DRIVERS,
  clearAllCaches,
  detectProtocol,
  resolveDriver
};

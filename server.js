'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const dgram = require('dgram');
const os = require('os');
const crypto = require('crypto');

const driverManager = require('./drivers');

const CONFIG_PATH = path.join(__dirname, 'config.json');
const SCENES_PATH = path.join(__dirname, 'scenes.json');
const SCENES_BACKUP_PATH = path.join(__dirname, 'scenes.backup.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

const SESSION_TOKEN = crypto.randomBytes(24).toString('hex');

const auditLog = [];
function logAudit(clientIp, action, detail = '', status = 'OK') {
  auditLog.unshift({
    time: new Date().toLocaleTimeString('pl-PL', { hour12: false }),
    ip: clientIp,
    action,
    detail: String(detail || '').slice(0, 120),
    status
  });
  if (auditLog.length > 30) auditLog.length = 30;
}

function atomicWriteFile(filePath, content) {
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, content, 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function isPrivateLanIp(ip) {
  if (typeof ip !== 'string') return false;
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip.trim());
  if (!m) return false;
  const [a, b, c, d] = m.slice(1).map(Number);
  if ([a, b, c, d].some((n) => n < 0 || n > 255)) return false;
  if (a === 192 && b === 168) return true;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

function normalizeClientIp(rawIp) {
  if (!rawIp) return 'unknown';
  if (rawIp === '::1') return '127.0.0.1';
  if (rawIp.startsWith('::ffff:')) return rawIp.slice(7);
  return rawIp;
}

function loadConfig() {
  const defaults = {
    yamahaIp: '',
    protocol: 'auto',
    zone: 'main',
    port: 3842,
    pollIntervalMs: 1500,
    safeMaxVolume: 141,
    allowLanAccess: false,
    maxVolumeJumpStep: 20,
    startReadOnly: false,
    windowMode: 'phone',
    windowWidth: 430,
    windowHeight: 840,
    firstRunDone: false
  };
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

function saveConfig(next) {
  atomicWriteFile(CONFIG_PATH, JSON.stringify(next, null, 2) + '\n');
}

function loadScenes() {
  try {
    const raw = fs.readFileSync(SCENES_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    try {
      const rawBak = fs.readFileSync(SCENES_BACKUP_PATH, 'utf8');
      const parsedBak = JSON.parse(rawBak);
      return Array.isArray(parsedBak) ? parsedBak : [];
    } catch {
      return [];
    }
  }
}

function saveScenes(scenes) {
  try {
    if (fs.existsSync(SCENES_PATH)) {
      fs.copyFileSync(SCENES_PATH, SCENES_BACKUP_PATH);
    }
  } catch {}
  atomicWriteFile(SCENES_PATH, JSON.stringify(scenes, null, 2) + '\n');
}

let config = loadConfig();

const rateBuckets = new Map();
function checkRateLimit(clientIp, maxHits = 14, windowMs = 2000) {
  const now = Date.now();
  const list = (rateBuckets.get(clientIp) || []).filter((ts) => now - ts < windowMs);
  if (list.length >= maxHits) {
    rateBuckets.set(clientIp, list);
    return false;
  }
  list.push(now);
  rateBuckets.set(clientIp, list);
  return true;
}

function getLocalLanIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const [name, addrs] of Object.entries(nets)) {
    if (!addrs) continue;
    if (/radmin|vpn|teredo|loopback/i.test(name)) continue;
    for (const addr of addrs) {
      if (addr.family === 'IPv4' && !addr.internal && isPrivateLanIp(addr.address)) {
        ips.push({ name, address: addr.address });
      }
    }
  }
  return ips;
}

function isAllowedClientIp(clientIp) {
  if (clientIp === '127.0.0.1') return true;
  if (!config.allowLanAccess) return false;
  if (!isPrivateLanIp(clientIp)) return false;
  const localPrefixes = getLocalLanIps().map((x) => x.address.split('.').slice(0, 3).join('.') + '.');
  return localPrefixes.some((p) => clientIp.startsWith(p));
}

function isAllowedHostHeader(hostHeader) {
  if (!hostHeader) return false;
  const hostOnly = hostHeader.split(':')[0].toLowerCase();
  if (hostOnly === '127.0.0.1' || hostOnly === 'localhost') return true;
  if (!config.allowLanAccess) return false;
  return getLocalLanIps().some((x) => x.address === hostOnly);
}

function isAllowedOrigin(originHeader) {
  if (!originHeader) return true;
  try {
    const u = new URL(originHeader);
    if (u.protocol !== 'http:') return false;
    if (Number(u.port || 80) !== Number(config.port)) return false;
    return isAllowedHostHeader(u.host);
  } catch {
    return false;
  }
}

function discoverYamaha(timeoutMs = 1700) {
  return new Promise((resolve) => {
    const socket = dgram.createSocket('udp4');
    const found = new Map();
    const message = Buffer.from(
      'M-SEARCH * HTTP/1.1\r\n' +
      'HOST: 239.255.255.250:1900\r\n' +
      'MAN: "ssdp:discover"\r\n' +
      'MX: 1\r\n' +
      'ST: ssdp:all\r\n\r\n'
    );

    socket.on('message', (msg, rinfo) => {
      const text = msg.toString('utf8');
      if (/Yamaha|RX-|CX-A|R-N|YSP-|WXC-|WXA-|Network_Module|AV_Receiver/i.test(text) && isPrivateLanIp(rinfo.address)) {
        const serverLine = (text.match(/^SERVER:\s*(.+)$/im) || [])[1] || 'Yamaha Network Device';
        found.set(rinfo.address, {
          ip: rinfo.address,
          server: serverLine.trim()
        });
      }
    });

    socket.on('error', () => {
      try { socket.close(); } catch {}
      resolve(Array.from(found.values()));
    });

    socket.bind(() => {
      try {
        socket.send(message, 0, message.length, 1900, '239.255.255.250');
      } catch {}
    });

    setTimeout(async () => {
      try { socket.close(); } catch {}
      const list = Array.from(found.values());
      // Probe protocol & model name for each discovered Yamaha device (read-only)
      const enriched = await Promise.all(list.map(async (item) => {
        try {
          const proto = await driverManager.detectProtocol(item.ip);
          return { ...item, protocol: proto };
        } catch {
          return item;
        }
      }));
      resolve(enriched);
    }, timeoutMs);
  });
}

let autoDiscoverInFlight = null;
async function ensureYamahaIp() {
  if (config.yamahaIp && isPrivateLanIp(config.yamahaIp)) {
    return config.yamahaIp;
  }
  if (!autoDiscoverInFlight) {
    autoDiscoverInFlight = discoverYamaha(1500)
      .then((devices) => {
        if (devices && devices.length > 0 && isPrivateLanIp(devices[0].ip)) {
          config.yamahaIp = devices[0].ip;
          driverManager.clearAllCaches();
          return config.yamahaIp;
        }
        return '';
      })
      .finally(() => {
        autoDiscoverInFlight = null;
      });
  }
  return autoDiscoverInFlight;
}

function baseSecurityHeaders(extra = {}) {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    ...extra
  };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, baseSecurityHeaders({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  }));
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 128 * 1024) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8'
};

function serveStatic(req, res, pathname) {
  const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const fullPath = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, baseSecurityHeaders());
    res.end('Forbidden');
    return;
  }
  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, baseSecurityHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }));
      res.end('Not found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, baseSecurityHeaders({
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    }));
    res.end(content);
  });
}

function proxyAlbumArt(res, artPath) {
  if (!config.yamahaIp || !artPath || !artPath.startsWith('/YamahaRemoteControl/') || artPath.includes('..') || /[\r\n@\\]/.test(artPath)) {
    res.writeHead(400, baseSecurityHeaders());
    res.end('Invalid albumart path');
    return;
  }
  const url = `http://${config.yamahaIp}${artPath}`;
  const req = http.get(url, { timeout: 3000 }, (upRes) => {
    res.writeHead(upRes.statusCode || 200, baseSecurityHeaders({
      'Content-Type': upRes.headers['content-type'] || 'image/jpeg',
      'Cache-Control': 'max-age=60'
    }));
    upRes.pipe(res);
  });
  req.on('error', () => {
    res.writeHead(502, baseSecurityHeaders());
    res.end('Failed to load album art');
  });
}

function sanitizeCustomScene(raw) {
  const id = typeof raw.id === 'string' && /^[a-z0-9_-]{1,64}$/i.test(raw.id)
    ? raw.id
    : `scene-${Date.now().toString(36)}`;
  const name = String(raw.name || 'Nowa scena').trim().slice(0, 60) || 'Nowa scena';
  const icon = String(raw.icon || '•').trim().slice(0, 6) || '•';
  const color = typeof raw.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#22c55e';
  const description = String(raw.description || '').trim().slice(0, 220);

  const a = raw.actions || {};
  const optBool = (v) => (typeof v === 'boolean' ? v : null);
  const optNum = (v, min, max) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : null;
  };
  const optStr = (v, rx) => (typeof v === 'string' && rx.test(v) ? v : null);

  const actions = {
    powerOn: a.powerOn !== false,
    unmute: optBool(a.unmute),
    input: optStr(a.input, /^[a-z0-9_-]+$/),
    sound_program: optStr(a.sound_program, /^[a-z0-9_-]+$/),
    volume: optNum(a.volume, 0, 161),
    extra_bass: optBool(a.extra_bass),
    enhancer: optBool(a.enhancer),
    pure_direct: optBool(a.pure_direct),
    adaptive_drc: optBool(a.adaptive_drc),
    dialogue_level: optNum(a.dialogue_level, 0, 3),
    bass: optNum(a.bass, -12, 12),
    treble: optNum(a.treble, -12, 12),
    subwoofer_volume: optNum(a.subwoofer_volume, -12, 12),
    sleep: [0, 30, 60, 90, 120].includes(Number(a.sleep)) && a.sleep !== null && a.sleep !== '' ? Number(a.sleep) : null
  };

  return { id, name, icon, color, description, actions };
}

let activeServer = null;
function rebindServerIfNeeded(prevAllowLan) {
  if (Boolean(prevAllowLan) === Boolean(config.allowLanAccess)) return;
  if (!activeServer) return;
  const bindHost = config.allowLanAccess ? '0.0.0.0' : '127.0.0.1';
  activeServer.close(() => {
    activeServer.listen(config.port, bindHost, () => {
      console.log(`Rebound listener to ${bindHost}:${config.port}`);
    });
  });
}

async function handleApi(req, res, urlObj, clientIp) {
  const pathname = urlObj.pathname;

  if (req.method === 'POST' || req.method === 'DELETE') {
    const token = req.headers['x-yamaha-token'];
    if (token !== SESSION_TOKEN) {
      logAudit(clientIp, pathname, 'Missing or invalid CSRF token', 'BLOCKED');
      return sendJson(res, 403, { error: 'Forbidden: invalid session token' });
    }
    if (!isAllowedOrigin(req.headers.origin)) {
      logAudit(clientIp, pathname, `Blocked Origin: ${req.headers.origin}`, 'BLOCKED');
      return sendJson(res, 403, { error: 'Forbidden: disallowed origin' });
    }
    if (!checkRateLimit(clientIp)) {
      logAudit(clientIp, pathname, 'Rate limit exceeded', 'BLOCKED');
      return sendJson(res, 429, { error: 'Too many requests — zwolnij na chwilę.' });
    }
  }

  try {
    // --- READ-ONLY ENDPOINTS ---
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        pid: process.pid,
        port: config.port,
        yamahaIp: config.yamahaIp,
        protocol: config.protocol,
        zone: config.zone,
        bindHost: config.allowLanAccess ? '0.0.0.0' : '127.0.0.1'
      });
    }

    if (req.method === 'GET' && pathname === '/api/session') {
      return sendJson(res, 200, {
        token: SESSION_TOKEN,
        startReadOnly: Boolean(config.startReadOnly),
        maxVolumeJumpStep: Number(config.maxVolumeJumpStep) || 20,
        allowLanAccess: Boolean(config.allowLanAccess)
      });
    }

    if (req.method === 'GET' && pathname === '/api/audit-log') {
      return sendJson(res, 200, { entries: auditLog });
    }

    if (req.method === 'GET' && pathname === '/api/config') {
      const lanList = getLocalLanIps();
      const subnetInfo = lanList.length
        ? lanList.map((x) => x.address.split('.').slice(0, 3).join('.') + '.*').join(', ')
        : 'LAN';
      return sendJson(res, 200, {
        ...config,
        bindHost: config.allowLanAccess ? `0.0.0.0 (${subnetInfo})` : '127.0.0.1 (localhost)',
        lanUrls: lanList.map((x) => ({
          name: x.name,
          url: `http://${x.address}:${config.port}`
        }))
      });
    }

    if (req.method === 'GET' && pathname === '/api/state') {
      await ensureYamahaIp();
      if (!config.yamahaIp) {
        return sendJson(res, 200, {
          connected: false,
          needsSetup: true,
          yamahaIp: '',
          safeMaxVolume: config.safeMaxVolume,
          maxVolumeJumpStep: config.maxVolumeJumpStep
        });
      }
      const forceMeta = urlObj.searchParams.get('refreshMeta') === '1';
      const driver = await driverManager.resolveDriver(config.yamahaIp, config.protocol);
      const state = await driver.getState(config.yamahaIp, config.zone, forceMeta);
      const deviceMax = Number(state.status?.max_volume) || 161;
      const effectiveSafeMax = Math.min(deviceMax, Number(config.safeMaxVolume) || deviceMax);

      return sendJson(res, 200, {
        connected: true,
        yamahaIp: config.yamahaIp,
        protocolLabel: driver.label,
        safeMaxVolume: effectiveSafeMax,
        deviceMaxVolume: deviceMax,
        maxVolumeJumpStep: config.maxVolumeJumpStep,
        ...state
      });
    }

    if (req.method === 'GET' && pathname === '/api/albumart') {
      const artPath = urlObj.searchParams.get('path') || '';
      return proxyAlbumArt(res, artPath);
    }

    if (req.method === 'GET' && pathname === '/api/discover') {
      const devices = await discoverYamaha(1700);
      return sendJson(res, 200, { devices });
    }

    // --- CUSTOM SCENES STORAGE ---
    if (req.method === 'GET' && pathname === '/api/custom-scenes') {
      return sendJson(res, 200, { scenes: loadScenes() });
    }

    if (req.method === 'POST' && pathname === '/api/custom-scenes') {
      const body = await readJsonBody(req);
      const scene = sanitizeCustomScene(body);
      const scenes = loadScenes();
      const idx = scenes.findIndex((s) => s.id === scene.id);
      if (idx >= 0) scenes[idx] = scene;
      else scenes.push(scene);
      saveScenes(scenes);
      logAudit(clientIp, 'save-scene', scene.name);
      return sendJson(res, 200, { ok: true, scene, scenes });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/custom-scenes/')) {
      const id = decodeURIComponent(pathname.slice('/api/custom-scenes/'.length));
      const scenes = loadScenes().filter((s) => s.id !== id);
      saveScenes(scenes);
      logAudit(clientIp, 'delete-scene', id);
      return sendJson(res, 200, { ok: true, scenes });
    }

    // --- APP CONFIG UPDATE ---
    if (req.method === 'POST' && pathname === '/api/config') {
      const body = await readJsonBody(req);
      const prevAllowLan = config.allowLanAccess;
      const next = { ...config };

      if (typeof body.yamahaIp === 'string' && body.yamahaIp.trim()) {
        const ip = body.yamahaIp.trim();
        if (!isPrivateLanIp(ip)) {
          logAudit(clientIp, 'config', `Rejected non-LAN IP: ${ip}`, 'BLOCKED');
          return sendJson(res, 400, { error: 'Dozwolone są wyłącznie prywatne adresy LAN (np. 192.168.x.x).' });
        }
        if (ip !== next.yamahaIp) {
          next.yamahaIp = ip;
          driverManager.clearAllCaches();
        }
      }
      if (typeof body.protocol === 'string' && ['auto', 'musiccast', 'xml', 'ynca'].includes(body.protocol)) {
        if (body.protocol !== next.protocol) {
          next.protocol = body.protocol;
          driverManager.clearAllCaches();
        }
      }
      if (typeof body.zone === 'string' && ['main', 'zone2', 'zone3', 'zone4'].includes(body.zone)) {
        if (body.zone !== next.zone) {
          next.zone = body.zone;
          driverManager.clearAllCaches();
        }
      }
      if (typeof body.safeMaxVolume === 'number' && body.safeMaxVolume >= 20 && body.safeMaxVolume <= 161) {
        next.safeMaxVolume = Math.round(body.safeMaxVolume);
      }
      if (typeof body.maxVolumeJumpStep === 'number' && body.maxVolumeJumpStep >= 4 && body.maxVolumeJumpStep <= 60) {
        next.maxVolumeJumpStep = Math.round(body.maxVolumeJumpStep);
      }
      if (typeof body.allowLanAccess === 'boolean') next.allowLanAccess = body.allowLanAccess;
      if (typeof body.startReadOnly === 'boolean') next.startReadOnly = body.startReadOnly;
      if (typeof body.windowMode === 'string' && ['phone', 'maximized', 'fullscreen', 'custom'].includes(body.windowMode)) {
        next.windowMode = body.windowMode;
      }
      if (typeof body.windowWidth === 'number' && body.windowWidth >= 320 && body.windowWidth <= 3840) {
        next.windowWidth = Math.round(body.windowWidth);
      }
      if (typeof body.windowHeight === 'number' && body.windowHeight >= 420 && body.windowHeight <= 2160) {
        next.windowHeight = Math.round(body.windowHeight);
      }

      config = next;
      saveConfig(config);
      logAudit(clientIp, 'config', `IP=${config.yamahaIp}, proto=${config.protocol}, zone=${config.zone}`);
      sendJson(res, 200, { ok: true, config });
      setTimeout(() => rebindServerIfNeeded(prevAllowLan), 150);
      return;
    }

    // --- YAMAHA CONTROL ENDPOINTS (DISPATCHED TO ACTIVE DRIVER) ---
    await ensureYamahaIp();
    if (!config.yamahaIp) {
      return sendJson(res, 400, { error: 'No Yamaha IP configured' });
    }
    const driver = await driverManager.resolveDriver(config.yamahaIp, config.protocol);

    if (req.method === 'POST' && pathname === '/api/custom-scenes/run') {
      const { id } = await readJsonBody(req);
      const scene = loadScenes().find((s) => s.id === id);
      if (!scene) return sendJson(res, 404, { error: 'Scene not found' });
      const volInfo = await driver.getCurrentVolume(config.yamahaIp, config.zone).catch(() => ({ maxVolume: 161 }));
      const effectiveSafeMax = Math.min(volInfo.maxVolume || 161, config.safeMaxVolume);
      const result = await driver.applyScene(config.yamahaIp, config.zone, scene, effectiveSafeMax);
      logAudit(clientIp, 'run-scene', `${scene.name} (${driver.id})`);
      return sendJson(res, 200, { ...result, sceneName: scene.name });
    }

    if (req.method === 'POST' && pathname === '/api/power') {
      const { power } = await readJsonBody(req);
      if (!['on', 'standby', 'toggle'].includes(power)) {
        return sendJson(res, 400, { error: 'Invalid power mode' });
      }
      const result = await driver.setPower(config.yamahaIp, config.zone, power);
      logAudit(clientIp, 'power', `${power} (${driver.id})`);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && pathname === '/api/volume') {
      const { volume, step, confirmed } = await readJsonBody(req);
      const cur = await driver.getCurrentVolume(config.yamahaIp, config.zone);
      const effectiveSafeMax = Math.min(cur.maxVolume || 161, config.safeMaxVolume);

      if (volume === 'up' || volume === 'down') {
        const s = Math.max(1, Math.min(10, Number(step) || 1));
        if (volume === 'up') {
          if (cur.volume >= effectiveSafeMax) {
            return sendJson(res, 200, { response_code: 0, clamped: true, safeMaxVolume: effectiveSafeMax });
          }
          const target = Math.min(effectiveSafeMax, cur.volume + s);
          const result = await driver.setVolume(config.yamahaIp, config.zone, target);
          logAudit(clientIp, 'volume', `+${s} -> ${target}`);
          return sendJson(res, 200, result);
        }
        const result = await driver.setVolume(config.yamahaIp, config.zone, 'down', s);
        logAudit(clientIp, 'volume', `-${s}`);
        return sendJson(res, 200, result);
      }

      const num = Number(volume);
      if (!Number.isFinite(num)) return sendJson(res, 400, { error: 'Invalid volume' });
      const clamped = Math.max(0, Math.min(effectiveSafeMax, Math.round(num)));

      const maxJump = Number(config.maxVolumeJumpStep) || 20;
      if (!confirmed && clamped - cur.volume > maxJump) {
        logAudit(clientIp, 'volume', `Anti-Blast blocked ${cur.volume} -> ${clamped}`, 'BLOCKED');
        return sendJson(res, 409, {
          requiresConfirm: true,
          currentVolume: cur.volume,
          targetVolume: clamped,
          maxJumpDb: (maxJump * 0.5).toFixed(1)
        });
      }

      const result = await driver.setVolume(config.yamahaIp, config.zone, clamped);
      logAudit(clientIp, 'volume', `set=${clamped}${confirmed ? ' (confirmed)' : ''}`);
      return sendJson(res, 200, { ...result, appliedVolume: clamped });
    }

    if (req.method === 'POST' && pathname === '/api/mute') {
      const { enable } = await readJsonBody(req);
      const result = await driver.setMute(config.yamahaIp, config.zone, Boolean(enable));
      logAudit(clientIp, 'mute', String(Boolean(enable)));
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && pathname === '/api/input') {
      const { input } = await readJsonBody(req);
      if (typeof input !== 'string' || !/^[a-z0-9_-]+$/i.test(input)) {
        return sendJson(res, 400, { error: 'Invalid input' });
      }
      const result = await driver.setInput(config.yamahaIp, config.zone, input);
      logAudit(clientIp, 'input', input);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && pathname === '/api/sound-program') {
      const { program } = await readJsonBody(req);
      if (typeof program !== 'string' || !/^[a-z0-9_ -]+$/i.test(program)) {
        return sendJson(res, 400, { error: 'Invalid sound program' });
      }
      const result = await driver.setSoundProgram(config.yamahaIp, config.zone, program);
      logAudit(clientIp, 'dsp', program);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && pathname === '/api/scene') {
      const { num } = await readJsonBody(req);
      const n = Number(num);
      if (!Number.isInteger(n) || n < 1 || n > 12) {
        return sendJson(res, 400, { error: 'Scene must be 1..12' });
      }
      const result = await driver.recallScene(config.yamahaIp, config.zone, n);
      logAudit(clientIp, 'hw-scene', `SCENE ${n}`);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && pathname === '/api/toggle') {
      const { feature, enable } = await readJsonBody(req);
      if (!['pure_direct', 'enhancer', 'extra_bass', 'adaptive_drc'].includes(feature)) {
        return sendJson(res, 400, { error: 'Invalid feature' });
      }
      const result = await driver.setToggle(config.yamahaIp, config.zone, feature, Boolean(enable));
      logAudit(clientIp, 'toggle', `${feature}=${Boolean(enable)}`);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && pathname === '/api/tone') {
      const body = await readJsonBody(req);
      const result = await driver.setTone(config.yamahaIp, config.zone, body);
      logAudit(clientIp, 'tone', JSON.stringify(body));
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && pathname === '/api/playback') {
      const { playback } = await readJsonBody(req);
      if (!['play', 'pause', 'stop', 'previous', 'next', 'play_pause'].includes(playback)) {
        return sendJson(res, 400, { error: 'Invalid playback command' });
      }
      const result = await driver.setPlayback(config.yamahaIp, config.zone, playback);
      logAudit(clientIp, 'playback', playback);
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && pathname === '/api/sleep') {
      const { sleep } = await readJsonBody(req);
      const allowed = [0, 30, 60, 90, 120];
      if (!allowed.includes(Number(sleep))) {
        return sendJson(res, 400, { error: 'Sleep must be 0, 30, 60, 90, or 120' });
      }
      const result = await driver.setSleep(config.yamahaIp, config.zone, Number(sleep));
      logAudit(clientIp, 'sleep', `${sleep} min`);
      return sendJson(res, 200, result);
    }

    return sendJson(res, 404, { error: 'Unknown API endpoint' });
  } catch (err) {
    return sendJson(res, 502, {
      connected: false,
      error: err.message || 'Yamaha request failed'
    });
  }
}

activeServer = http.createServer((req, res) => {
  const clientIp = normalizeClientIp(req.socket.remoteAddress);

  if (!isAllowedClientIp(clientIp)) {
    logAudit(clientIp, 'request', `Blocked client IP ${clientIp}`, 'BLOCKED');
    res.writeHead(403, baseSecurityHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }));
    res.end('Forbidden: client IP not allowed');
    return;
  }

  if (!isAllowedHostHeader(req.headers.host)) {
    logAudit(clientIp, 'request', `Blocked Host header: ${req.headers.host}`, 'BLOCKED');
    res.writeHead(403, baseSecurityHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }));
    res.end('Forbidden: invalid host');
    return;
  }

  const urlObj = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (urlObj.pathname.startsWith('/api/')) {
    handleApi(req, res, urlObj, clientIp);
  } else {
    serveStatic(req, res, urlObj.pathname);
  }
});

activeServer.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`Yamaha Control server is already running on port ${config.port}.`);
    process.exit(0);
  }
  console.error('Server error:', err);
  process.exit(1);
});

const initialBind = config.allowLanAccess ? '0.0.0.0' : '127.0.0.1';
activeServer.listen(config.port, initialBind, () => {
  console.log(`Yamaha Control running at http://${initialBind}:${config.port}`);
  console.log(`Protocol: ${config.protocol} | Zone: ${config.zone} | LAN access: ${config.allowLanAccess}`);
});

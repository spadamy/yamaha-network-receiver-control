(() => {
  'use strict';

  const I18N = window.YAMAHA_I18N || {};

  const PRIMARY_INPUT_ORDER = [
    'spotify', 'hdmi3', 'hdmi4', 'hdmi1', 'tv', 'audio5',
    'bluetooth', 'airplay', 'net_radio', 'tuner', 'usb', 'server'
  ];

  const FEATURED_PROGRAMS = [
    'all_ch_stereo', '2ch_stereo', 'straight', 'surr_decoder',
    'standard', 'sci-fi', 'adventure', 'drama', 'action_game', 'music_video'
  ];

  const SOURCE_SVGS = {
    spotify: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
    hdmi3: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square"><path d="M2 16.1A5 5 0 0 1 5.9 20M2 12.05A9 9 0 0 1 9.95 20M2 8V4h20v16h-8"/><rect x="2" y="19" width="1.5" height="1.5" fill="currentColor"/></svg>`,
    hdmi4: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="2" y="6" width="20" height="12" rx="1"/><path d="M6 12h4M8 10v4"/><rect x="14.5" y="10" width="1.6" height="1.6" fill="currentColor"/><rect x="17" y="12.2" width="1.6" height="1.6" fill="currentColor"/></svg>`,
    hdmi1: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="2" y="4" width="20" height="16"/><polygon points="10 8.5 16 12 10 15.5 10 8.5" fill="currentColor" stroke="none"/></svg>`,
    hdmi2: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="2" y="6" width="20" height="12"/><path d="M6 12h12"/></svg>`,
    tv: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="2" y="4" width="20" height="13"/><path d="M8 21h8M12 17v4"/></svg>`,
    audio5: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="2" y="6" width="20" height="12"/><circle cx="8" cy="12" r="2.3"/><path d="M14 10h4M14 14h4"/></svg>`,
    bluetooth: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6.5 6.5 17.5 17.5 12 22 12 2 17.5 6.5 6.5 17.5"/></svg>`,
    airplay: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M5 17H2V3h20v14h-3"/><polygon points="12 15 17 21 7 21 12 15"/></svg>`,
    net_radio: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5M19.1 4.9c3.9 3.9 3.9 10.3 0 14.2M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><rect x="10.8" y="10.8" width="2.4" height="2.4" fill="currentColor"/></svg>`,
    tuner: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="8" width="18" height="12"/><path d="M6 8l9-4"/><circle cx="8" cy="14" r="2"/><path d="M13 12h5M13 16h5"/></svg>`,
    usb: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="10" cy="7" r="1.5"/><circle cx="4" cy="20" r="1.5"/><path d="M4.7 19.3 19 5M21 3l-3 1 2 2 1-3ZM9.26 7.68 5 12l2 5M10 14l5 2 3.5-3.5M18 12l1-1 1 1-1 1-1-1Z"/></svg>`,
    server: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="18" height="7"/><rect x="3" y="14" width="18" height="7"/><rect x="6" y="5.7" width="1.6" height="1.6" fill="currentColor"/><rect x="6" y="16.7" width="1.6" height="1.6" fill="currentColor"/></svg>`,
    default: `<svg class="src-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>`
  };

  const THEME_PRESETS = [
    {
      id: 'cozy-walnut',
      name: 'Cozy Orzech',
      swatches: ['#1b1410', '#22c55e', '#dc2626'],
      theme: {
        presetId: 'cozy-walnut',
        activeColor: '#22c55e',
        dangerColor: '#dc2626',
        btnColor: '#f5ece0',
        btnAlpha: 5,
        inkColor: '#f3efe8',
        woodStyle: 'default',
        bgColor: '#0e0c0a',
        grainOpacity: 18,
        glassColor: '#0d0c0b',
        glassOpacity: 64,
        glassBlur: 14,
        borderAlpha: 13
      }
    },
    {
      id: 'ebony-mono',
      name: 'Heban Monochrom',
      swatches: ['#090808', '#e5e5e5', '#ef4444'],
      theme: {
        presetId: 'ebony-mono',
        activeColor: '#e5e5e5',
        dangerColor: '#ef4444',
        btnColor: '#ffffff',
        btnAlpha: 5,
        inkColor: '#f5f5f5',
        woodStyle: 'ebony',
        bgColor: '#080808',
        grainOpacity: 12,
        glassColor: '#09090a',
        glassOpacity: 70,
        glassBlur: 12,
        borderAlpha: 16
      }
    },
    {
      id: 'yamaha-amber',
      name: 'Yamaha Bursztyn',
      swatches: ['#221811', '#f59e0b', '#dc2626'],
      theme: {
        presetId: 'yamaha-amber',
        activeColor: '#f59e0b',
        dangerColor: '#dc2626',
        btnColor: '#fff2dc',
        btnAlpha: 6,
        inkColor: '#f5ebd8',
        woodStyle: 'walnut-warm',
        bgColor: '#160f0a',
        grainOpacity: 24,
        glassColor: '#140e0a',
        glassOpacity: 60,
        glassBlur: 16,
        borderAlpha: 14
      }
    },
    {
      id: 'studio-cyan',
      name: 'Studio Grafit',
      swatches: ['#14171c', '#38bdf8', '#f43f5e'],
      theme: {
        presetId: 'studio-cyan',
        activeColor: '#38bdf8',
        dangerColor: '#f43f5e',
        btnColor: '#e2e8f0',
        btnAlpha: 5,
        inkColor: '#edf2f7',
        woodStyle: 'graphite',
        bgColor: '#0c0e12',
        grainOpacity: 4,
        glassColor: '#0c0f14',
        glassOpacity: 58,
        glassBlur: 18,
        borderAlpha: 14
      }
    },
    {
      id: 'forest-copper',
      name: 'Nocny Las',
      swatches: ['#0f1713', '#10b981', '#ea580c'],
      theme: {
        presetId: 'forest-copper',
        activeColor: '#10b981',
        dangerColor: '#ea580c',
        btnColor: '#e8f3ec',
        btnAlpha: 5,
        inkColor: '#eef4ef',
        woodStyle: 'forest',
        bgColor: '#0a100d',
        grainOpacity: 20,
        glassColor: '#0a100d',
        glassOpacity: 56,
        glassBlur: 20,
        borderAlpha: 13
      }
    }
  ];

  function loadTheme() {
    const def = { ...THEME_PRESETS[0].theme };
    try {
      const saved = JSON.parse(localStorage.getItem('yamaha_theme_v1') || 'null');
      if (saved && typeof saved === 'object') return { ...def, ...saved };
    } catch {}
    return def;
  }

  function saveTheme() {
    try {
      localStorage.setItem('yamaha_theme_v1', JSON.stringify(themeState));
    } catch {}
  }

  function hexToRgbTuple(hex, fallback = '255, 255, 255') {
    if (typeof hex !== 'string') return fallback;
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return fallback;
    const n = parseInt(m[1], 16);
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
  }

  let appState = null;
  let customScenes = [];
  let sessionToken = '';
  let currentLang = localStorage.getItem('yamaha_lang') || 'pl';
  if (!I18N[currentLang]) currentLang = 'pl';

  let themeState = loadTheme();

  let readOnlyMode = false;
  let showAllInputs = false;
  let lastRunSceneId = null;
  let isDraggingSlider = false;
  let volumeDebounce = null;
  let toneDebounce = null;

  const $ = (id) => document.getElementById(id);

  function t(key) {
    return (I18N[currentLang] && I18N[currentLang][key]) || (I18N.pl && I18N.pl[key]) || key;
  }

  function applyAppearance() {
    const root = document.documentElement.style;
    root.setProperty('--active-rgb', hexToRgbTuple(themeState.activeColor, '34, 197, 94'));
    root.setProperty('--danger-rgb', hexToRgbTuple(themeState.dangerColor, '220, 38, 38'));
    root.setProperty('--btn-rgb', hexToRgbTuple(themeState.btnColor, '245, 236, 224'));
    root.setProperty('--btn-alpha', (Math.max(0, Math.min(24, Number(themeState.btnAlpha) || 0)) / 100).toFixed(3));
    root.setProperty('--ink', themeState.inkColor || '#f3efe8');
    const inkRgb = hexToRgbTuple(themeState.inkColor, '243, 239, 232');
    root.setProperty('--ink-soft', `rgba(${inkRgb}, 0.84)`);
    root.setProperty('--ink-muted', `rgba(${inkRgb}, 0.56)`);

    root.setProperty('--bg-custom', themeState.bgColor || '#0e0c0a');
    root.setProperty('--glass-rgb', hexToRgbTuple(themeState.glassColor, '13, 12, 11'));
    root.setProperty('--glass-opacity', (Math.max(25, Math.min(92, Number(themeState.glassOpacity) || 64)) / 100).toFixed(2));
    root.setProperty('--glass-blur', `${Math.max(0, Math.min(32, Number(themeState.glassBlur) || 0))}px`);
    root.setProperty('--line-alpha', (Math.max(5, Math.min(35, Number(themeState.borderAlpha) || 13)) / 100).toFixed(2));

    const stage = $('bgStage');
    const w = themeState.woodStyle || 'default';
    stage.className = 'bg-stage' + (w !== 'default' ? ` ${w}` : '');

    const grain = $('woodGrainSvg');
    if (grain) {
      grain.style.opacity = (Math.max(0, Math.min(45, Number(themeState.grainOpacity) || 0)) / 100).toFixed(2);
    }
  }

  function syncThemeControls() {
    $('cfgActiveColor').value = themeState.activeColor;
    $('cfgDangerColor').value = themeState.dangerColor;
    $('cfgBtnColor').value = themeState.btnColor;
    $('cfgInkColor').value = themeState.inkColor;
    $('cfgBtnAlpha').value = String(themeState.btnAlpha);
    $('cfgBtnAlphaVal').textContent = `${themeState.btnAlpha}%`;
    $('cfgWood').value = themeState.woodStyle;
    $('cfgBgColor').value = themeState.bgColor;
    $('cfgGrain').value = String(themeState.grainOpacity);
    $('cfgGrainVal').textContent = `${themeState.grainOpacity}%`;
    $('cfgGlassColor').value = themeState.glassColor;
    $('cfgGlass').value = String(themeState.glassOpacity);
    $('cfgGlassVal').textContent = `${themeState.glassOpacity}%`;
    $('cfgBlur').value = String(themeState.glassBlur);
    $('cfgBlurVal').textContent = `${themeState.glassBlur}px`;
    $('cfgBorderAlpha').value = String(themeState.borderAlpha);
    $('cfgBorderAlphaVal').textContent = `${themeState.borderAlpha}%`;
    renderThemePresets();
  }

  function renderThemePresets() {
    const grid = $('themePresetsGrid');
    if (!grid) return;
    grid.innerHTML = '';
    for (const preset of THEME_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ctrl-btn theme-preset-btn${themeState.presetId === preset.id ? ' active' : ''}`;
      const sw = preset.swatches.map((c) => `<span class="theme-swatch" style="background:${c}"></span>`).join('');
      btn.innerHTML = `<span class="theme-swatches">${sw}</span><span>${preset.name}</span>`;
      btn.addEventListener('click', () => {
        themeState = { ...preset.theme };
        saveTheme();
        applyAppearance();
        syncThemeControls();
      });
      grid.appendChild(btn);
    }
  }

  function applyStaticTranslations() {
    document.documentElement.lang = currentLang;
    $('langSelect').value = currentLang;
    $('settingsBtnLabel').textContent = t('setup');
    $('txtMainZone').textContent = t('mainZone');
    $('txtMasterVol').textContent = t('masterVol');
    $('txtPlayback').textContent = t('playback');
    $('txtHwScenes').textContent = t('hwScenes');
    $('toggleGuideBtn').textContent = t('howToSave');
    $('txtInputs').textContent = t('inputs');
    $('txtDsp').textContent = t('dsp');
    $('txtAudioToggles').textContent = t('audioToggles');
    $('txtScenesTitle').textContent = t('scenesTitle');
    $('txtScenesDesc').textContent = t('scenesDesc');
    $('captureSceneBtn').textContent = t('capture');
    $('newSceneBtn').textContent = t('newScene');
    $('txtGuideHead').textContent = t('guideHead');
    $('txtGuide1').textContent = t('guide1');
    $('txtGuide2').textContent = t('guide2');
    $('txtGuide3').textContent = t('guide3');
    $('txtTone').textContent = t('tone');
    $('resetToneBtn').textContent = t('resetTone');
    $('txtBass').textContent = t('bass');
    $('txtTreble').textContent = t('treble');
    $('txtSub').textContent = t('sub');
    $('txtDlg').textContent = t('dlg');
    $('txtSleep').textContent = t('sleep');
    $('txtSleepOff').textContent = t('sleepOff');
    $('txtKbdHint').textContent = t('kbdHint');

    // Scene modal labels
    $('txtSceneModalSub').textContent = t('sceneModalSub');
    $('lblScName').textContent = t('scName');
    $('lblScDesc').textContent = t('scDesc');
    $('txtCapturePrompt').textContent = t('capturePrompt');
    $('fillFromYamahaBtn').textContent = t('fillFromYamaha');
    $('txtWizStep1').textContent = t('wiz1');
    $('lblScPowerOn').textContent = t('scPowerOn');
    $('lblScUnmute').textContent = t('scUnmute');
    $('lblScInput').textContent = t('scInput');
    $('lblScProgram').textContent = t('scProgram');
    $('txtWizStep2').textContent = t('wiz2');
    $('lblScUseVol').textContent = t('scUseVol');
    $('txtWizStep3').textContent = t('wiz3');
    $('txtWizStep4').textContent = t('wiz4');
    $('lblScDlg').textContent = t('dlg');
    $('cancelSceneModalBtn').textContent = t('cancel');
    $('saveSceneBtn').textContent = t('saveScene');

    // Settings modal labels
    $('txtSettingsTitle').textContent = t('settingsTitle');
    $('lblCfgIp').textContent = t('cfgIp');
    $('discoverBtn').textContent = t('discover');
    $('lblCfgMaxVol').textContent = t('cfgMaxVol');
    $('lblWoodStyle').textContent = t('woodStyle');
    $('lblGlassOpacity').textContent = t('glassOpacity');
    $('lblLanUrls').textContent = t('lanUrls');
    $('cancelSettingsBtn').textContent = t('cancel');
    $('saveSettingsBtn').textContent = t('save');

    document.querySelectorAll('.tri-sel').forEach((sel) => {
      const cur = sel.value || 'skip';
      sel.innerHTML = `
        <option value="skip">${t('skip')}</option>
        <option value="true">${t('enable')}</option>
        <option value="false">${t('disable')}</option>
      `;
      sel.value = cur;
    });

    const sleepSel = $('scSleep');
    const curSleep = sleepSel.value || 'skip';
    sleepSel.innerHTML = `
      <option value="skip">${t('skip')}</option>
      <option value="0">${t('sleepDisable')}</option>
      <option value="30">30 min</option>
      <option value="60">60 min</option>
      <option value="90">90 min</option>
      <option value="120">120 min</option>
    `;
    sleepSel.value = curSleep;

    renderReadOnly();
    if (appState) renderState();
    else renderCustomScenes();
  }

  function isDbScale() {
    const st = appState?.status;
    if (!st) return true;
    if (st.actual_volume && st.actual_volume.mode) {
      return st.actual_volume.mode === 'db';
    }
    return (Number(st.max_volume) || 161) >= 140;
  }

  function formatVolumeFromRaw(raw) {
    if (!isDbScale()) return String(Math.round(raw));
    return formatDb(rawToDb(raw));
  }

  function volumeUnitLabel() {
    if (!isDbScale()) return '';
    return appState?.status?.actual_volume?.unit || 'dB';
  }

  function rawToDb(raw) {
    if (raw <= 0) return -80.5;
    return Number(((raw - 161) * 0.5).toFixed(1));
  }

  function formatDb(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return '--.-';
    return `${n > 0 ? '+' : ''}${n.toFixed(1)}`;
  }

  function halfStepToDb(step) {
    const val = Number(step) * 0.5;
    return `${val > 0 ? '+' : ''}${val.toFixed(1)} dB`;
  }

  function toast(msg, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    $('toastContainer').appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 220);
    }, 2400);
  }

  function getInputLabelMap() {
    const map = {};
    for (const item of appState?.nameText?.input_list || []) {
      map[item.id] = item.text && item.text.trim() !== '.' ? item.text.trim() : item.id.toUpperCase();
    }
    return map;
  }

  function getProgramLabelMap() {
    const map = {};
    for (const item of appState?.nameText?.sound_program_list || []) {
      map[item.id] = item.text || item.id;
    }
    return map;
  }

  async function ensureSession() {
    if (sessionToken) return sessionToken;
    const res = await fetch('/api/session', { cache: 'no-store' });
    const data = await res.json();
    if (data && data.token) {
      sessionToken = data.token;
    }
    return sessionToken;
  }

  async function initSession() {
    try {
      const res = await fetch('/api/session', { cache: 'no-store' });
      const data = await res.json();
      if (data && data.token) {
        sessionToken = data.token;
        if (data.startReadOnly) {
          readOnlyMode = true;
          renderReadOnly();
        }
      }
    } catch {}
  }

  async function apiPost(url, payload, label) {
    if (readOnlyMode) {
      toast(t('toastLocked'), 'warn');
      return null;
    }
    try {
      await ensureSession();
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Yamaha-Token': sessionToken
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      // Anti-Blast confirmation flow for large sudden volume jumps
      if (res.status === 409 && data.requiresConfirm && url === '/api/volume') {
        const fromDb = formatDb(rawToDb(data.currentVolume));
        const toDb = formatDb(rawToDb(data.targetVolume));
        const ok = confirm(`Anti-Blast: skok głośności przekracza +${data.maxJumpDb} dB (z ${fromDb} dB na ${toDb} dB).\n\nCzy na pewno chcesz ustawić głośność na ${toDb} dB?`);
        if (ok) {
          return apiPost(url, { ...payload, confirmed: true }, `${toDb} dB`);
        }
        fetchState();
        toast('Anulowano nagły skok głośności (Anti-Blast)', 'warn');
        return null;
      }

      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (data.clamped) {
        toast(`${t('maxLimit')}: ${formatDb(rawToDb(data.safeMaxVolume))} dB`, 'warn');
      } else if (label) {
        toast(label);
      }
      setTimeout(fetchState, 220);
      return data;
    } catch (err) {
      toast(`Error: ${err.message}`, 'error');
      return null;
    }
  }

  function renderConnection(online, errorText) {
    const badge = $('connBadge');
    badge.classList.remove('online', 'offline');
    if (online) {
      badge.classList.add('online');
      $('connText').textContent = t('online');
    } else {
      badge.classList.add('offline');
      $('connText').textContent = t('offline');
      if (errorText) $('deviceMeta').textContent = errorText;
    }
  }

  function renderReadOnly() {
    const btn = $('readOnlyBtn');
    btn.classList.toggle('locked', readOnlyMode);
    $('readOnlyLabel').textContent = readOnlyMode ? t('readOnly') : t('controlOn');
  }

  function renderHardwareScenes() {
    const grid = $('hwScenesGrid');
    const list = appState?.hardwareScenes?.length
      ? appState.hardwareScenes
      : [
          { num: 1, text: 'SCENE 1' },
          { num: 2, text: 'SCENE 2' },
          { num: 3, text: 'SCENE 3' },
          { num: 4, text: 'SCENE 4' }
        ];
    grid.innerHTML = '';
    for (const sc of list) {
      const btn = document.createElement('button');
      btn.className = 'ctrl-btn btn-scene';
      btn.innerHTML = `
        <span class="sc-num">SCENE ${sc.num}</span>
        <span class="sc-label">${sc.text || `Scene ${sc.num}`}</span>
      `;
      btn.addEventListener('click', () => {
        apiPost('/api/scene', { num: sc.num }, `SCENE ${sc.num}: ${sc.text}`);
      });
      grid.appendChild(btn);
    }
  }

  function summarizeScene(scene) {
    const a = scene.actions || {};
    const inLabels = getInputLabelMap();
    const prLabels = getProgramLabelMap();
    const tags = [];
    if (a.input) tags.push(inLabels[a.input] || a.input.toUpperCase());
    if (a.sound_program) tags.push(prLabels[a.sound_program] || a.sound_program);
    if (typeof a.volume === 'number') tags.push(`${formatDb(rawToDb(a.volume))} dB`);
    if (a.extra_bass === true) tags.push('Extra Bass');
    if (a.enhancer === true) tags.push('Enhancer');
    if (a.adaptive_drc === true) tags.push('DRC');
    if (a.pure_direct === true) tags.push('Pure Direct');
    if (typeof a.dialogue_level === 'number') tags.push(`${t('dlg')} ${a.dialogue_level}`);
    if (typeof a.sleep === 'number' && a.sleep > 0) tags.push(`Sleep ${a.sleep}m`);
    return tags;
  }

  function renderCustomScenes() {
    const grid = $('customScenesGrid');
    grid.innerHTML = '';
    if (!customScenes.length) {
      grid.innerHTML = `<div class="muted-text">${t('noScenes')}</div>`;
      return;
    }

    customScenes.forEach((sc, idx) => {
      const card = document.createElement('div');
      card.className = 'scene-card';
      const code = String(idx + 1).padStart(2, '0');
      const isActive = sc.id === lastRunSceneId;
      const tagsHtml = summarizeScene(sc).map((tag) => `<span class="scene-tag">${tag}</span>`).join('');

      card.innerHTML = `
        <div class="scene-card-head">
          <span class="scene-code">${code}</span>
          <div style="min-width:0">
            <div class="scene-name">${sc.name}</div>
          </div>
        </div>
        ${sc.description ? `<div class="scene-desc">${sc.description}</div>` : ''}
        <div class="scene-tags">${tagsHtml || '<span class="scene-tag">POWER ON</span>'}</div>
        <div class="scene-actions">
          <button class="ctrl-btn scene-run-btn${isActive ? ' active-green' : ''}">▶ ${t('run')}</button>
          <button class="ctrl-btn scene-mini-btn edit-btn" title="Edit">✎</button>
          <button class="ctrl-btn scene-mini-btn dup-btn" title="Duplicate">⧉</button>
          <button class="ctrl-btn scene-mini-btn danger del-btn" title="Delete">✕</button>
        </div>
      `;

      card.querySelector('.scene-run-btn').addEventListener('click', async () => {
        const res = await apiPost('/api/custom-scenes/run', { id: sc.id }, `${sc.name}`);
        if (res) {
          lastRunSceneId = sc.id;
          renderCustomScenes();
        }
      });
      card.querySelector('.edit-btn').addEventListener('click', () => openSceneModal(sc));
      card.querySelector('.dup-btn').addEventListener('click', () => {
        const copy = JSON.parse(JSON.stringify(sc));
        copy.id = '';
        copy.name = `${sc.name} (2)`;
        openSceneModal(copy);
      });
      card.querySelector('.del-btn').addEventListener('click', () => deleteCustomScene(sc));
      grid.appendChild(card);
    });
  }

  function renderInputs() {
    const grid = $('inputsGrid');
    const available = appState?.mainZoneFeatures?.input_list || [];
    const labels = getInputLabelMap();
    const activeInput = appState?.status?.input || '';

    let items = [];
    if (showAllInputs) {
      const primarySet = new Set(PRIMARY_INPUT_ORDER);
      const rest = available.filter((id) => !primarySet.has(id));
      items = [...PRIMARY_INPUT_ORDER.filter((id) => available.includes(id)), ...rest];
    } else {
      items = PRIMARY_INPUT_ORDER.filter((id) => available.includes(id));
      if (activeInput && !items.includes(activeInput) && available.includes(activeInput)) {
        items.unshift(activeInput);
      }
    }

    grid.innerHTML = '';
    for (const id of items) {
      const btn = document.createElement('button');
      btn.className = `ctrl-btn btn-input${id === activeInput ? ' active' : ''}`;
      const svg = SOURCE_SVGS[id] || SOURCE_SVGS.default;
      btn.innerHTML = `
        <div class="inp-top">
          <span class="inp-ico">${svg}</span>
          <span class="inp-id">${id}</span>
        </div>
        <span class="inp-name">${labels[id] || id.toUpperCase()}</span>
      `;
      btn.addEventListener('click', () => {
        apiPost('/api/input', { input: id }, `${labels[id] || id}`);
      });
      grid.appendChild(btn);
    }

    $('toggleAllInputsBtn').textContent = showAllInputs
      ? t('showMain')
      : `${t('showAll')} (${available.length})`;
  }

  function renderPrograms() {
    const available = appState?.mainZoneFeatures?.sound_program_list || [];
    const labels = getProgramLabelMap();
    const activeProgram = appState?.status?.sound_program || '';

    const grid = $('programsGrid');
    grid.innerHTML = '';
    const featured = FEATURED_PROGRAMS.filter((id) => available.includes(id));
    if (activeProgram && !featured.includes(activeProgram) && available.includes(activeProgram)) {
      featured.unshift(activeProgram);
    }

    for (const id of featured) {
      const btn = document.createElement('button');
      btn.className = `ctrl-btn btn-program${id === activeProgram ? ' active' : ''}`;
      btn.textContent = labels[id] || id;
      btn.addEventListener('click', () => {
        apiPost('/api/sound-program', { program: id }, `${labels[id] || id}`);
      });
      grid.appendChild(btn);
    }

    const select = $('allProgramsSelect');
    if (select.options.length !== available.length) {
      select.innerHTML = '';
      for (const id of available) {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = labels[id] || id;
        select.appendChild(opt);
      }
    }
    select.value = activeProgram;
  }

  function renderState() {
    if (!appState?.status) return;
    const st = appState.status;
    const play = appState.playInfo;
    const dev = appState.deviceInfo;
    const sig = appState.signalInfo;
    const inputLabels = getInputLabelMap();
    const progLabels = getProgramLabelMap();

    renderConnection(true);

    $('modelName').textContent = dev?.model_name || 'YAMAHA';
    const protoTag = appState.protocol === 'musiccast' ? 'MusicCast' : (appState.protocol === 'xml' ? 'Legacy XML' : (appState.protocol === 'ynca' ? 'YNCA TCP' : ''));
    const zoneTag = (appState.zone || 'main').toUpperCase();
    $('deviceMeta').textContent = `${appState.yamahaIp} • ${protoTag} • FW ${dev?.system_version || '—'} • ${zoneTag}`;
    $('txtMainZone').textContent = zoneTag === 'MAIN' ? t('mainZone') : zoneTag;
    $('yamahaSetupLink').href = `http://${appState.yamahaIp}/setup/`;
    $('yamahaSetupLink').textContent = `http://${appState.yamahaIp}/setup/`;

    const isOn = st.power === 'on';
    const powerBtn = $('powerBtn');
    powerBtn.classList.toggle('is-on', isOn);
    powerBtn.classList.toggle('is-standby', !isOn);
    $('powerLabel').textContent = isOn ? t('powerOn') : t('standby');
    $('vfdScreen').classList.toggle('standby', !isOn);

    const inText = st.input_text || inputLabels[st.input] || st.input || '---';
    $('vfdInput').textContent = inText;
    $('vfdProgram').textContent = progLabels[st.sound_program] || st.sound_program || '---';

    const audioFormat = sig?.audio?.format && sig.audio.format !== '---'
      ? `${sig.audio.format}${sig.audio.fs && sig.audio.fs !== '---' ? ' • ' + sig.audio.fs : ''}`
      : '';
    const sigEl = $('vfdSignal');
    if (isOn && audioFormat) {
      sigEl.textContent = audioFormat;
      sigEl.classList.remove('hidden');
    } else {
      sigEl.classList.add('hidden');
    }

    const unitStr = volumeUnitLabel();
    const displayVol = isDbScale()
      ? formatDb(st.actual_volume?.value ?? rawToDb(st.volume))
      : String(st.actual_volume?.value ?? st.volume);
    $('vfdVolume').textContent = st.mute ? 'MUTE' : displayVol;
    $('vfdUnit').textContent = st.mute ? '' : unitStr;

    $('indMute').classList.toggle('mute-on', Boolean(st.mute));
    $('indDirect').classList.toggle('on', Boolean(st.pure_direct));
    $('indExtraBass').classList.toggle('on', Boolean(st.extra_bass));
    $('indEnhancer').classList.toggle('on', Boolean(st.enhancer));
    $('indDrc').classList.toggle('on', Boolean(st.adaptive_drc));
    $('indSleep').classList.toggle('on', Number(st.sleep) > 0);
    $('indSleep').textContent = Number(st.sleep) > 0 ? `SLEEP ${st.sleep}M` : 'SLEEP';

    const deviceMax = appState.deviceMaxVolume || st.max_volume || 161;
    const safeMax = Math.min(deviceMax, appState.safeMaxVolume || deviceMax);
    const slider = $('volumeSlider');
    slider.max = String(safeMax);
    $('safeLimitLabel').textContent = `${t('maxLimit')}: ${formatVolumeFromRaw(safeMax)}${unitStr ? ' ' + unitStr : ''}`;
    if (!isDraggingSlider) {
      slider.value = String(Math.min(st.volume, safeMax));
    }

    const muteBtn = $('muteBtn');
    muteBtn.classList.toggle('active', Boolean(st.mute));
    muteBtn.textContent = st.mute ? t('muted') : t('mute');

    // Playback state: PLAY green, STOP red ONLY when stopped
    const pbRaw = (play?.playback || 'stop').toLowerCase();
    const isPlaying = pbRaw === 'play';
    const isStopped = pbRaw === 'stop';
    const pbTag = $('playbackState');
    pbTag.textContent = pbRaw.toUpperCase();
    pbTag.classList.toggle('is-play', isPlaying);
    pbTag.classList.toggle('is-stop', isStopped);

    $('playPauseBtn').classList.toggle('active-green', isPlaying);
    $('stopBtn').classList.toggle('active-red', isStopped);

    const hasTrack = Boolean(play?.track || play?.artist);
    $('trackTitle').textContent = hasTrack
      ? (play.track || play.artist)
      : (isOn ? `${t('sourcePrefix')}: ${inText}` : t('standbyTitle'));
    $('trackArtist').textContent = hasTrack
      ? (play.artist || '—')
      : (isOn ? t('noNetMeta') : t('standbySub'));
    $('trackAlbum').textContent = play?.album || '';

    const coverImg = $('coverImg');
    const coverPlaceholder = $('coverPlaceholder');
    if (play?.albumart_url) {
      const nextSrc = `/api/albumart?path=${encodeURIComponent(play.albumart_url)}&id=${play.albumart_id || ''}`;
      if (coverImg.dataset.src !== nextSrc) {
        coverImg.dataset.src = nextSrc;
        coverImg.src = nextSrc;
      }
      coverImg.classList.remove('hidden');
      coverPlaceholder.classList.add('hidden');
    } else {
      coverImg.classList.add('hidden');
      coverPlaceholder.classList.remove('hidden');
    }

    renderHardwareScenes();
    renderCustomScenes();
    renderInputs();
    renderPrograms();

    document.querySelectorAll('.btn-toggle').forEach((btn) => {
      btn.classList.toggle('active', Boolean(st[btn.dataset.feature]));
    });

    if (!isDraggingSlider) {
      const bass = st.tone_control?.bass ?? 0;
      const treble = st.tone_control?.treble ?? 0;
      const sub = st.subwoofer_volume ?? 0;
      const dlg = st.dialogue_level ?? 0;
      $('bassSlider').value = String(bass);
      $('bassVal').textContent = halfStepToDb(bass);
      $('trebleSlider').value = String(treble);
      $('trebleVal').textContent = halfStepToDb(treble);
      $('subSlider').value = String(sub);
      $('subVal').textContent = halfStepToDb(sub);
      $('dialogueSlider').value = String(dlg);
      $('dialogueVal').textContent = String(dlg);
    }

    document.querySelectorAll('#sleepPills .btn-sleep').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.sleep) === Number(st.sleep || 0));
    });
  }

  async function fetchState() {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      const data = await res.json();
      if (data && data.needsSetup) {
        renderConnection(false, 'Auto-discovery: otwórz USTAWIENIA i wpisz IP Yamahy');
        return;
      }
      if (!res.ok || !data.connected) throw new Error(data.error || `HTTP ${res.status}`);
      appState = data;
      renderState();
    } catch (err) {
      renderConnection(false, err.message);
    }
  }

  async function fetchCustomScenes() {
    try {
      const res = await fetch('/api/custom-scenes', { cache: 'no-store' });
      const data = await res.json();
      customScenes = Array.isArray(data.scenes) ? data.scenes : [];
      renderCustomScenes();
    } catch (err) {
      toast(`Error: ${err.message}`, 'error');
    }
  }

  async function deleteCustomScene(scene) {
    if (!confirm(`Delete "${scene.name}"?`)) return;
    try {
      await ensureSession();
      const res = await fetch(`/api/custom-scenes/${encodeURIComponent(scene.id)}`, {
        method: 'DELETE',
        headers: { 'X-Yamaha-Token': sessionToken }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      customScenes = data.scenes || [];
      renderCustomScenes();
    } catch (err) {
      toast(`Error: ${err.message}`, 'error');
    }
  }

  // SCENE CREATOR MODAL
  function populateSceneSelects() {
    const inSel = $('scInput');
    const availableIn = appState?.mainZoneFeatures?.input_list || PRIMARY_INPUT_ORDER;
    const inLabels = getInputLabelMap();
    inSel.innerHTML = `<option value="">— ${t('skip')} —</option>`;
    for (const id of availableIn) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = `${inLabels[id] || id.toUpperCase()} (${id})`;
      inSel.appendChild(opt);
    }

    const prSel = $('scProgram');
    const availablePr = appState?.mainZoneFeatures?.sound_program_list || FEATURED_PROGRAMS;
    const prLabels = getProgramLabelMap();
    prSel.innerHTML = `<option value="">— ${t('skip')} —</option>`;
    for (const id of availablePr) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = prLabels[id] || id;
      prSel.appendChild(opt);
    }
  }

  function setTri(id, val) { $(id).value = val === true ? 'true' : val === false ? 'false' : 'skip'; }
  function getTri(id) { const v = $(id).value; return v === 'true' ? true : v === 'false' ? false : null; }

  function openSceneModal(scene = null, captureLive = false) {
    populateSceneSelects();
    const safeMax = appState?.safeMaxVolume || 141;
    $('scVolume').max = String(safeMax);

    if (captureLive && appState?.status) {
      const st = appState.status;
      const inLabels = getInputLabelMap();
      const label = inLabels[st.input] || st.input || 'Yamaha';
      scene = {
        id: '',
        name: `${label}`,
        description: '',
        actions: {
          powerOn: true,
          unmute: true,
          input: st.input || null,
          sound_program: st.sound_program || null,
          volume: Math.min(st.volume, safeMax),
          extra_bass: Boolean(st.extra_bass),
          enhancer: Boolean(st.enhancer),
          pure_direct: Boolean(st.pure_direct),
          adaptive_drc: Boolean(st.adaptive_drc),
          dialogue_level: st.dialogue_level ?? 0,
          bass: st.tone_control?.bass ?? 0,
          treble: st.tone_control?.treble ?? 0,
          subwoofer_volume: st.subwoofer_volume ?? 0,
          sleep: Number(st.sleep) || 0
        }
      };
    }

    const isEdit = Boolean(scene && scene.id);
    $('sceneModalTitle').textContent = isEdit ? `${t('sceneModalEdit')}: ${scene.name}` : t('sceneModalNew');
    $('scId').value = scene?.id || '';
    $('scName').value = scene?.name || '';
    $('scDesc').value = scene?.description || '';

    const a = scene?.actions || { powerOn: true, unmute: true, volume: 91 };
    $('scPowerOn').checked = a.powerOn !== false;
    $('scUnmute').checked = a.unmute !== false;
    $('scInput').value = a.input || '';
    $('scProgram').value = a.sound_program || '';

    const hasVol = typeof a.volume === 'number';
    $('scUseVolume').checked = hasVol;
    const vRaw = hasVol ? Math.min(a.volume, safeMax) : 91;
    $('scVolume').value = String(vRaw);
    $('scVolLabel').textContent = `${formatDb(rawToDb(vRaw))} dB`;

    setTri('scExtraBass', a.extra_bass);
    setTri('scEnhancer', a.enhancer);
    setTri('scDrc', a.adaptive_drc);
    setTri('scPureDirect', a.pure_direct);

    const setOpt = (chkId, sldId, lblId, val, fmt) => {
      const enabled = typeof val === 'number';
      $(chkId).checked = enabled;
      const num = enabled ? val : 0;
      $(sldId).value = String(num);
      $(lblId).textContent = fmt(num);
    };
    setOpt('scUseBass', 'scBass', 'scBassVal', a.bass, halfStepToDb);
    setOpt('scUseTreble', 'scTreble', 'scTrebleVal', a.treble, halfStepToDb);
    setOpt('scUseSub', 'scSub', 'scSubVal', a.subwoofer_volume, halfStepToDb);
    setOpt('scUseDialogue', 'scDialogue', 'scDialogueVal', a.dialogue_level, (v) => String(v));

    $('scSleep').value = typeof a.sleep === 'number' ? String(a.sleep) : 'skip';
    $('sceneModal').classList.remove('hidden');
  }

  function closeSceneModal() {
    $('sceneModal').classList.add('hidden');
  }

  async function saveSceneFromModal() {
    const name = $('scName').value.trim();
    if (!name) {
      $('scName').focus();
      return;
    }

    const payload = {
      id: $('scId').value || undefined,
      name,
      icon: '•',
      color: '#22c55e',
      description: $('scDesc').value.trim(),
      actions: {
        powerOn: $('scPowerOn').checked,
        unmute: $('scUnmute').checked ? true : null,
        input: $('scInput').value || null,
        sound_program: $('scProgram').value || null,
        volume: $('scUseVolume').checked ? Number($('scVolume').value) : null,
        extra_bass: getTri('scExtraBass'),
        enhancer: getTri('scEnhancer'),
        adaptive_drc: getTri('scDrc'),
        pure_direct: getTri('scPureDirect'),
        bass: $('scUseBass').checked ? Number($('scBass').value) : null,
        treble: $('scUseTreble').checked ? Number($('scTreble').value) : null,
        subwoofer_volume: $('scUseSub').checked ? Number($('scSub').value) : null,
        dialogue_level: $('scUseDialogue').checked ? Number($('scDialogue').value) : null,
        sleep: $('scSleep').value === 'skip' ? null : Number($('scSleep').value)
      }
    };

    try {
      await ensureSession();
      const res = await fetch('/api/custom-scenes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Yamaha-Token': sessionToken
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');
      customScenes = data.scenes || [];
      renderCustomScenes();
      closeSceneModal();
      toast(t('toastSceneSaved'));
    } catch (err) {
      toast(`Error: ${err.message}`, 'error');
    }
  }

  // EVENT WIRING
  $('langSelect').addEventListener('change', (e) => {
    currentLang = e.target.value;
    localStorage.setItem('yamaha_lang', currentLang);
    applyStaticTranslations();
  });

  $('readOnlyBtn').addEventListener('click', () => {
    readOnlyMode = !readOnlyMode;
    renderReadOnly();
  });

  $('powerBtn').addEventListener('click', () => {
    const next = appState?.status?.power === 'on' ? 'standby' : 'on';
    apiPost('/api/power', { power: next }, next === 'on' ? t('powerOn') : t('standby'));
  });

  $('muteBtn').addEventListener('click', () => {
    const next = !appState?.status?.mute;
    apiPost('/api/mute', { enable: next }, next ? t('muted') : t('mute'));
  });

  document.querySelectorAll('[data-vol-delta]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const delta = Number(btn.dataset.volDelta);
      if (delta > 0) apiPost('/api/volume', { volume: 'up', step: delta });
      else apiPost('/api/volume', { volume: 'down', step: Math.abs(delta) });
    });
  });

  $('volumeSlider').addEventListener('input', (e) => {
    isDraggingSlider = true;
    const raw = Number(e.target.value);
    $('vfdVolume').textContent = formatVolumeFromRaw(raw);
    $('vfdUnit').textContent = volumeUnitLabel();
    clearTimeout(volumeDebounce);
    volumeDebounce = setTimeout(() => apiPost('/api/volume', { volume: raw }), 120);
  });

  $('volumeSlider').addEventListener('change', () => {
    setTimeout(() => { isDraggingSlider = false; }, 260);
  });

  document.querySelectorAll('[data-playback]').forEach((btn) => {
    btn.addEventListener('click', () => apiPost('/api/playback', { playback: btn.dataset.playback }));
  });

  $('toggleAllInputsBtn').addEventListener('click', () => {
    showAllInputs = !showAllInputs;
    renderInputs();
  });

  $('allProgramsSelect').addEventListener('change', (e) => {
    const program = e.target.value;
    const label = e.target.options[e.target.selectedIndex]?.textContent || program;
    apiPost('/api/sound-program', { program }, label);
  });

  document.querySelectorAll('.btn-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const feature = btn.dataset.feature;
      const next = !appState?.status?.[feature];
      apiPost('/api/toggle', { feature, enable: next });
    });
  });

  function wireToneSlider(id, valId, field, formatter) {
    const el = $(id);
    el.addEventListener('input', () => {
      isDraggingSlider = true;
      $(valId).textContent = formatter(Number(el.value));
      clearTimeout(toneDebounce);
      toneDebounce = setTimeout(() => apiPost('/api/tone', { [field]: Number(el.value) }), 150);
    });
    el.addEventListener('change', () => setTimeout(() => { isDraggingSlider = false; }, 260));
  }

  wireToneSlider('bassSlider', 'bassVal', 'bass', halfStepToDb);
  wireToneSlider('trebleSlider', 'trebleVal', 'treble', halfStepToDb);
  wireToneSlider('subSlider', 'subVal', 'subwoofer_volume', halfStepToDb);
  wireToneSlider('dialogueSlider', 'dialogueVal', 'dialogue_level', (v) => String(v));

  $('resetToneBtn').addEventListener('click', () => {
    apiPost('/api/tone', { bass: 0, treble: 0 }, t('resetTone'));
  });

  document.querySelectorAll('#sleepPills .btn-sleep').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sleep = Number(btn.dataset.sleep);
      apiPost('/api/sleep', { sleep }, sleep === 0 ? t('sleepOff') : `Sleep: ${sleep} min`);
    });
  });

  // Scene Creator events
  $('newSceneBtn').addEventListener('click', () => openSceneModal(null, false));
  $('captureSceneBtn').addEventListener('click', () => {
    if (!appState?.status) return toast(t('offline'), 'error');
    openSceneModal(null, true);
    toast(t('toastReadOk'));
  });
  $('fillFromYamahaBtn').addEventListener('click', () => {
    if (!appState?.status) return toast(t('offline'), 'error');
    const keepId = $('scId').value;
    const keepName = $('scName').value.trim();
    openSceneModal(null, true);
    if (keepId) $('scId').value = keepId;
    if (keepName) $('scName').value = keepName;
    toast(t('toastReadOk'));
  });
  $('closeSceneModalBtn').addEventListener('click', closeSceneModal);
  $('cancelSceneModalBtn').addEventListener('click', closeSceneModal);
  $('saveSceneBtn').addEventListener('click', saveSceneFromModal);
  $('toggleGuideBtn').addEventListener('click', () => $('sceneGuideBox').classList.toggle('hidden'));

  $('scVolume').addEventListener('input', (e) => {
    $('scUseVolume').checked = true;
    $('scVolLabel').textContent = `${formatDb(rawToDb(Number(e.target.value)))} dB`;
  });
  for (const [sId, cId, lId, fmt] of [
    ['scBass', 'scUseBass', 'scBassVal', halfStepToDb],
    ['scTreble', 'scUseTreble', 'scTrebleVal', halfStepToDb],
    ['scSub', 'scUseSub', 'scSubVal', halfStepToDb],
    ['scDialogue', 'scUseDialogue', 'scDialogueVal', (v) => String(v)]
  ]) {
    $(sId).addEventListener('input', (e) => {
      $(cId).checked = true;
      $(lId).textContent = fmt(Number(e.target.value));
    });
  }

  async function loadAuditLog() {
    const box = $('auditLogBox');
    if (!box) return;
    try {
      const res = await fetch('/api/audit-log', { cache: 'no-store' });
      const data = await res.json();
      const entries = data.entries || [];
      if (!entries.length) {
        box.textContent = 'Brak zarejestrowanych akcji w tej sesji.';
        return;
      }
      box.innerHTML = '';
      for (const e of entries) {
        const row = document.createElement('div');
        row.className = 'audit-row';
        const stCls = e.status === 'BLOCKED' ? 'audit-blocked' : 'audit-ok';
        row.innerHTML = `<span>[${e.time}] ${e.ip} • <strong>${e.action}</strong> ${e.detail}</span><span class="${stCls}">${e.status}</span>`;
        box.appendChild(row);
      }
    } catch {
      box.textContent = 'Nie udało się pobrać dziennika.';
    }
  }

  // SETTINGS MODAL
  async function openSettings() {
    try {
      const res = await fetch('/api/config');
      const cfg = await res.json();
      $('cfgIp').value = cfg.yamahaIp || '';
      $('cfgProtocol').value = cfg.protocol || 'auto';
      $('cfgZone').value = cfg.zone || 'main';
      $('cfgMaxVol').value = String(cfg.safeMaxVolume || 141);
      $('cfgMaxVolLabel').textContent = `${formatDb(rawToDb(cfg.safeMaxVolume || 141))} dB`;
      $('cfgAllowLan').checked = Boolean(cfg.allowLanAccess);
      $('cfgStartReadOnly').checked = Boolean(cfg.startReadOnly);
      const jumpStep = Number(cfg.maxVolumeJumpStep) || 20;
      $('cfgMaxJump').value = String(jumpStep);
      $('cfgMaxJumpVal').textContent = `+${(jumpStep * 0.5).toFixed(1)} dB`;
      $('cfgBindInfo').textContent = `Aktywny tryb nasłuchu: ${cfg.bindHost || '127.0.0.1'}`;
      $('cfgWindowMode').value = cfg.windowMode || 'phone';
      $('cfgWinW').value = String(cfg.windowWidth || 430);
      $('cfgWinH').value = String(cfg.windowHeight || 840);
      syncThemeControls();
      loadAuditLog();
      $('discoverResults').innerHTML = '';

      const lanBox = $('lanUrls');
      lanBox.innerHTML = '';
      for (const item of cfg.lanUrls || []) {
        const div = document.createElement('div');
        div.textContent = `${item.name}: ${item.url}`;
        lanBox.appendChild(div);
      }
      $('settingsModal').classList.remove('hidden');
    } catch (err) {
      toast(`Error: ${err.message}`, 'error');
    }
  }

  function closeSettings() {
    $('settingsModal').classList.add('hidden');
  }

  $('settingsBtn').addEventListener('click', openSettings);
  $('closeSettingsBtn').addEventListener('click', closeSettings);
  $('cancelSettingsBtn').addEventListener('click', closeSettings);

  $('cfgMaxVol').addEventListener('input', (e) => {
    $('cfgMaxVolLabel').textContent = `${formatDb(rawToDb(Number(e.target.value)))} dB`;
  });

  $('cfgMaxJump').addEventListener('input', (e) => {
    $('cfgMaxJumpVal').textContent = `+${(Number(e.target.value) * 0.5).toFixed(1)} dB`;
  });

  $('cfgWinW').addEventListener('input', () => { $('cfgWindowMode').value = 'custom'; });
  $('cfgWinH').addEventListener('input', () => { $('cfgWindowMode').value = 'custom'; });

  $('useCurrentSizeBtn').addEventListener('click', () => {
    const w = Math.max(320, Math.min(3840, Math.round(window.outerWidth || window.innerWidth)));
    const h = Math.max(420, Math.min(2160, Math.round(window.outerHeight || window.innerHeight)));
    $('cfgWindowMode').value = 'custom';
    $('cfgWinW').value = String(w);
    $('cfgWinH').value = String(h);
    toast(`Pobrano obecny rozmiar okna: ${w} × ${h} px`);
  });

  document.querySelectorAll('.win-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('cfgWindowMode').value = btn.dataset.wmode;
      $('cfgWinW').value = btn.dataset.w;
      $('cfgWinH').value = btn.dataset.h;
    });
  });

  $('refreshAuditBtn').addEventListener('click', loadAuditLog);

  function updateCustomTheme(patch) {
    themeState = { ...themeState, ...patch, presetId: 'custom' };
    saveTheme();
    applyAppearance();
    renderThemePresets();
  }

  $('resetThemeBtn').addEventListener('click', () => {
    themeState = { ...THEME_PRESETS[0].theme };
    saveTheme();
    applyAppearance();
    syncThemeControls();
  });

  $('cfgActiveColor').addEventListener('input', (e) => updateCustomTheme({ activeColor: e.target.value }));
  $('cfgDangerColor').addEventListener('input', (e) => updateCustomTheme({ dangerColor: e.target.value }));
  $('cfgBtnColor').addEventListener('input', (e) => updateCustomTheme({ btnColor: e.target.value }));
  $('cfgInkColor').addEventListener('input', (e) => updateCustomTheme({ inkColor: e.target.value }));
  $('cfgBtnAlpha').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    $('cfgBtnAlphaVal').textContent = `${v}%`;
    updateCustomTheme({ btnAlpha: v });
  });

  $('cfgWood').addEventListener('change', (e) => updateCustomTheme({ woodStyle: e.target.value }));
  $('cfgBgColor').addEventListener('input', (e) => {
    $('cfgWood').value = 'solid';
    updateCustomTheme({ bgColor: e.target.value, woodStyle: 'solid' });
  });
  $('cfgGrain').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    $('cfgGrainVal').textContent = `${v}%`;
    updateCustomTheme({ grainOpacity: v });
  });

  $('cfgGlassColor').addEventListener('input', (e) => updateCustomTheme({ glassColor: e.target.value }));
  $('cfgGlass').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    $('cfgGlassVal').textContent = `${v}%`;
    updateCustomTheme({ glassOpacity: v });
  });
  $('cfgBlur').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    $('cfgBlurVal').textContent = `${v}px`;
    updateCustomTheme({ glassBlur: v });
  });
  $('cfgBorderAlpha').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    $('cfgBorderAlphaVal').textContent = `${v}%`;
    updateCustomTheme({ borderAlpha: v });
  });

  $('discoverBtn').addEventListener('click', async () => {
    const box = $('discoverResults');
    box.innerHTML = '<div class="muted-text">SSDP...</div>';
    try {
      const res = await fetch('/api/discover');
      const data = await res.json();
      box.innerHTML = '';
      if (!data.devices?.length) {
        box.innerHTML = '<div class="muted-text">—</div>';
        return;
      }
      for (const dev of data.devices) {
        const row = document.createElement('div');
        row.className = 'discover-chip';
        const pBadge = dev.protocol ? ` [${dev.protocol.toUpperCase()}]` : '';
        row.innerHTML = `<span><strong>${dev.ip}</strong>${pBadge} — ${dev.server}</span>`;
        const useBtn = document.createElement('button');
        useBtn.className = 'btn-link';
        useBtn.textContent = 'OK';
        useBtn.addEventListener('click', () => {
          $('cfgIp').value = dev.ip;
          if (dev.protocol) $('cfgProtocol').value = dev.protocol;
        });
        row.appendChild(useBtn);
        box.appendChild(row);
      }
    } catch (err) {
      box.innerHTML = `<div class="muted-text">${err.message}</div>`;
    }
  });

  $('saveSettingsBtn').addEventListener('click', async () => {
    const yamahaIp = $('cfgIp').value.trim();
    const protocol = $('cfgProtocol').value;
    const zone = $('cfgZone').value;
    const safeMaxVolume = Number($('cfgMaxVol').value);
    const allowLanAccess = $('cfgAllowLan').checked;
    const startReadOnly = $('cfgStartReadOnly').checked;
    const maxVolumeJumpStep = Number($('cfgMaxJump').value);
    const windowMode = $('cfgWindowMode').value;
    const windowWidth = Number($('cfgWinW').value);
    const windowHeight = Number($('cfgWinH').value);
    try {
      await ensureSession();
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Yamaha-Token': sessionToken
        },
        body: JSON.stringify({
          yamahaIp,
          protocol,
          zone,
          safeMaxVolume,
          allowLanAccess,
          startReadOnly,
          maxVolumeJumpStep,
          windowMode,
          windowWidth,
          windowHeight
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');
      toast(t('toastSaved'));
      closeSettings();
      fetchState();
    } catch (err) {
      toast(`Error: ${err.message}`, 'error');
    }
  });

  // KEYBOARD SHORTCUTS
  window.addEventListener('keydown', (e) => {
    if (!$('sceneModal').classList.contains('hidden')) {
      if (e.key === 'Escape') closeSceneModal();
      return;
    }
    if (!$('settingsModal').classList.contains('hidden')) {
      if (e.key === 'Escape') closeSettings();
      return;
    }
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      apiPost('/api/volume', { volume: 'up', step: 2 });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      apiPost('/api/volume', { volume: 'down', step: 2 });
    } else if (e.key.toLowerCase() === 'm') {
      apiPost('/api/mute', { enable: !appState?.status?.mute });
    } else if (e.code === 'Space') {
      e.preventDefault();
      apiPost('/api/playback', { playback: 'play_pause' });
    }
  });

  applyAppearance();
  applyStaticTranslations();
  initSession();
  fetchCustomScenes();
  fetchState();
  setInterval(fetchState, 1500);
})();

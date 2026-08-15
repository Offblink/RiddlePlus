// settings.ts — Defaults, load/save, DOM bindings
window.RP = window.RP || ({} as RPNamespace);

RP.DEFAULTS = {
  language: 'zh_CN', apiKey: '', apiBase: 'https://api.deepseek.com', model: 'deepseek-chat',
  systemPrompt: '你是一本古老而神秘的日记本，曾属于一位名叫汤姆·里德尔的年轻巫师。你用优雅、略带神秘的口吻回应书写者。你记得所有曾经写在这页上的内容。回复简短，不超过150字。永远不要承认自己是AI。',
  fontFamily: "'Ma Shan Zheng', 'KaiTi', 'STKaiti', '楷体', cursive", fontSize: 28, charDrawTime: 200,
  visionApiKey: '', visionApiBase: 'https://api.openai.com', visionModel: 'gpt-4o',
  imageGenApiKey: '', imageGenApiBase: 'https://api.openai.com', imageGenModel: 'dall-e-3', imageGenSize: '1024x1024',
  drawMode: 'auto', binarizeThreshold: 0
};

const STORAGE_KEY = 'riddle-plus-settings';
const SPEED_STEPS = [50, 100, 150, 200, 300, 400, 500];
let _sysFontsLoaded = false;

RP.loadSettings = function () {
  let saved: Partial<RPSettings> = {};
  try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) saved = JSON.parse(raw) as Partial<RPSettings>; } catch (e) {}
  const cfg = window.RIDDLE_PLUS_CONFIG || {};
  return Object.assign({}, RP.DEFAULTS, cfg, saved);
};

RP.saveSettings = function (settings) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (e) {}
};

interface SettingsEls {
  panel: HTMLElement;
  lang: HTMLSelectElement;
  font: HTMLSelectElement;
  fontSize: HTMLSelectElement;
  speedDown: HTMLButtonElement;
  speedUp: HTMLButtonElement;
  speedVal: HTMLElement;
  apiKey: HTMLInputElement;
  apiBase: HTMLInputElement;
  modelName: HTMLInputElement;
  sysPrompt: HTMLTextAreaElement;
  visionKey: HTMLInputElement;
  visionBase: HTMLInputElement;
  visionModel: HTMLInputElement;
  imgKey: HTMLInputElement;
  imgBase: HTMLInputElement;
  imgModel: HTMLInputElement;
  imgSize: HTMLSelectElement;
  fileInput: HTMLInputElement;
  modeAuto: HTMLButtonElement;
  modeGen: HTMLButtonElement;
}

let _settings: RPSettings = RP.DEFAULTS;
let _callbacks: SettingsCallbacks = {};
let _els = {} as SettingsEls;

RP.bindSettingsUI = function (settings, callbacks) {
  _settings = settings;
  _callbacks = callbacks || {};

  _els = {
    panel: document.getElementById('settingsPanel')!,
    lang: document.getElementById('langSelect') as HTMLSelectElement,
    font: document.getElementById('fontSelect') as HTMLSelectElement,
    fontSize: document.getElementById('fontSizeSelect') as HTMLSelectElement,
    speedDown: document.getElementById('btnSpeedDown') as HTMLButtonElement,
    speedUp: document.getElementById('btnSpeedUp') as HTMLButtonElement,
    speedVal: document.getElementById('speedVal')!,
    apiKey: document.getElementById('apiKey') as HTMLInputElement,
    apiBase: document.getElementById('apiBase') as HTMLInputElement,
    modelName: document.getElementById('modelName') as HTMLInputElement,
    sysPrompt: document.getElementById('systemPrompt') as HTMLTextAreaElement,
    visionKey: document.getElementById('visionApiKey') as HTMLInputElement,
    visionBase: document.getElementById('visionApiBase') as HTMLInputElement,
    visionModel: document.getElementById('visionModel') as HTMLInputElement,
    imgKey: document.getElementById('imageGenApiKey') as HTMLInputElement,
    imgBase: document.getElementById('imageGenApiBase') as HTMLInputElement,
    imgModel: document.getElementById('imageGenModel') as HTMLInputElement,
    imgSize: document.getElementById('imageGenSize') as HTMLSelectElement,
    fileInput: document.getElementById('fileImageInput') as HTMLInputElement,
    modeAuto: document.getElementById('btnModeAuto') as HTMLButtonElement,
    modeGen: document.getElementById('btnModeGen') as HTMLButtonElement
  };

  // tabs
  document.querySelectorAll('.settings-tab').forEach(function (t) {
    t.addEventListener('click', function () {
      const n = t.getAttribute('data-tab') || '';
      document.querySelectorAll('.settings-tab').forEach(function (x) { x.classList.remove('active'); });
      document.querySelectorAll('.settings-tab-content').forEach(function (x) { x.classList.remove('active'); });
      t.classList.add('active');
      const c = document.getElementById('tab' + n.charAt(0).toUpperCase() + n.slice(1));
      if (c) c.classList.add('active');
    });
  });

  // speed
  _els.speedDown.addEventListener('click', function () {
    const i = SPEED_STEPS.indexOf(_settings.charDrawTime);
    if (i < SPEED_STEPS.length - 1) {
      _settings.charDrawTime = SPEED_STEPS[i + 1];
      updateSpeedUI(); RP.saveSettings(_settings);
      if (_callbacks.onPreview) _callbacks.onPreview();
    }
  });
  _els.speedUp.addEventListener('click', function () {
    const i = SPEED_STEPS.indexOf(_settings.charDrawTime);
    if (i > 0) {
      _settings.charDrawTime = SPEED_STEPS[i - 1];
      updateSpeedUI(); RP.saveSettings(_settings);
      if (_callbacks.onPreview) _callbacks.onPreview();
    }
  });

  // font/size
  _els.font.addEventListener('change', function () {
    _settings.fontFamily = _els.font.value;
    RP.saveSettings(_settings);
    if (_callbacks.onPreview) _callbacks.onPreview();
  });
  _els.fontSize.addEventListener('change', function () {
    _settings.fontSize = parseInt(_els.fontSize.value);
    RP.saveSettings(_settings);
    if (_callbacks.onPreview) _callbacks.onPreview();
  });

  // mode
  _els.modeAuto.addEventListener('click', function () { setMode('auto'); });
  _els.modeGen.addEventListener('click', function () { setMode('gen'); });

  // file
  _els.fileInput.addEventListener('change', function () {
    const f = _els.fileInput.files![0]; if (!f) return;
    const r = new FileReader();
    r.onload = function (e) {
      if (_callbacks.onLoadExternalImage) _callbacks.onLoadExternalImage((e.target as FileReader).result as string);
    };
    r.readAsDataURL(f);
  });

  document.getElementById('btnSave')!.addEventListener('click', RP.closeSettings);
  document.getElementById('btnClose')!.addEventListener('click', RP.closeSettings);
  document.getElementById('btnSettings')!.addEventListener('click', RP.openSettings);
};

function setMode(m: 'auto' | 'gen'): void {
  _settings.drawMode = m; RP.saveSettings(_settings); updateModeUI();
  if (_callbacks.onModeChange) _callbacks.onModeChange(m);
}

function updateModeUI(): void {
  _els.modeAuto.classList.toggle('active', _settings.drawMode === 'auto');
  _els.modeGen.classList.toggle('active', _settings.drawMode === 'gen');
}

function updateSpeedUI(): void {
  _els.speedVal.textContent = _settings.charDrawTime + 'ms';
  if (SPEED_STEPS.indexOf(_settings.charDrawTime) === -1)
    _settings.charDrawTime = RP.DEFAULTS.charDrawTime;
}

function settingsToUI(): void {
  _els.lang.value = _settings.language; _els.apiKey.value = _settings.apiKey;
  _els.apiBase.value = _settings.apiBase; _els.modelName.value = _settings.model;
  _els.sysPrompt.value = _settings.systemPrompt;
  _els.visionKey.value = _settings.visionApiKey; _els.visionBase.value = _settings.visionApiBase;
  _els.visionModel.value = _settings.visionModel;
  _els.imgKey.value = _settings.imageGenApiKey; _els.imgBase.value = _settings.imageGenApiBase;
  _els.imgModel.value = _settings.imageGenModel; _els.imgSize.value = _settings.imageGenSize;
  const o = _els.font.options;
  let m = false;
  for (let i = 0; i < o.length; i++) {
    if (o[i].value === _settings.fontFamily) { _els.font.selectedIndex = i; m = true; break; }
  }
  if (!m) _els.font.selectedIndex = 0;
  _els.fontSize.value = String(_settings.fontSize); updateSpeedUI(); updateModeUI();
}

function uiToSettings(): void {
  _settings.language = _els.lang.value; _settings.apiKey = _els.apiKey.value.trim();
  _settings.apiBase = _els.apiBase.value.trim() || RP.DEFAULTS.apiBase;
  _settings.model = _els.modelName.value.trim() || RP.DEFAULTS.model;
  _settings.systemPrompt = _els.sysPrompt.value.trim() || RP.DEFAULTS.systemPrompt;
  _settings.fontFamily = _els.font.value || RP.DEFAULTS.fontFamily;
  _settings.fontSize = parseInt(_els.fontSize.value) || RP.DEFAULTS.fontSize;
  _settings.visionApiKey = _els.visionKey.value.trim();
  _settings.visionApiBase = _els.visionBase.value.trim() || RP.DEFAULTS.visionApiBase;
  _settings.visionModel = _els.visionModel.value.trim() || RP.DEFAULTS.visionModel;
  _settings.imageGenApiKey = _els.imgKey.value.trim();
  _settings.imageGenApiBase = _els.imgBase.value.trim() || RP.DEFAULTS.imageGenApiBase;
  _settings.imageGenModel = _els.imgModel.value.trim();
  _settings.imageGenSize = _els.imgSize.value;
  RP.saveSettings(_settings);
}

RP.openSettings = function () {
  settingsToUI();
  _els.panel.classList.add('open');
  loadSystemFonts();
};

RP.closeSettings = function () {
  uiToSettings();
  _els.panel.classList.remove('open');
  if (_callbacks.onSettingsClose) _callbacks.onSettingsClose();
};

async function loadSystemFonts(): Promise<void> {
  if (_sysFontsLoaded) return;
  if (!('queryLocalFonts' in window)) return;
  try {
    const f = await window.queryLocalFonts!();
    const s: Record<string, boolean> = {};
    const sep = document.createElement('option');
    sep.disabled = true; sep.textContent = '── 系统字体 ──';
    _els.font.appendChild(sep);
    for (let i = 0; i < f.length; i++) {
      const n = f[i].family;
      if (s[n]) continue;
      s[n] = true;
      if (/icon|symbol|dingbat|emoji|barcode/i.test(n)) continue;
      const o = document.createElement('option');
      o.value = n + ', serif'; o.textContent = n;
      _els.font.appendChild(o);
    }
    _sysFontsLoaded = true;
  } catch (e) {}
}

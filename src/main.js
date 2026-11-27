
import './style.css';
import { PRESETS } from './themes.js';
import { translations } from './i18n.js';
import { generateCSS } from './generator.js';
import { createSimulator, updateSimulator, setSpeaking, toggleMetadata } from './preview.js';
import { sanitizeAvatarUrl, sanitizePlainString, escapeHtmlAttr, getDefaultAvatarUrl, AVATAR_URL_MAX_LENGTH } from './sanitize.js';

const DEFAULT_FILE_PREFIX = new Date().toISOString().slice(0, 10).replace(/-/g, '');

let state = {
  users: [
    { id: '12345678901', displayName: '', avatarUrl: '', color: '#ff4b4b', priority: 0 },
    { id: '12345678902', displayName: '', avatarUrl: '', color: '#4b4bff', priority: 1 }
  ],
  baseFontSize: 14,
  avatarSize: 32,
  gap: 8,
  direction: 'column',
  wrap: 'nowrap',
  justifyContent: 'flex-start',
  themeId: 'default',
  language: 'ja',
  onlyRegistered: false,
  hideNames: false,
  defaultColor: '#ffffff', // Added default color
  unsetUserCount: 3, // Unset user count
  unsetUserPriority: 100, // Sort order for unset users
  displayedUsers: [], // For speaking simulation
  padding: 0, // Container padding
  borderRadius: 50, // Container border radius
  backgroundColor: '#000000', // Container background colour (used when not transparent)
  backgroundTransparent: true, // Overlay backgrounds are transparent by default
  nameBackgroundColor: 'rgba(30, 33, 36, 0.95)', // Name background
  shadowEnabled: false, // Enable/disable shadow effect
  speakingAnimations: { bounce: false, glow: false, shake: false },
  filePrefix: DEFAULT_FILE_PREFIX, // File prefix
  isOverlayMode: new URLSearchParams(window.location.search).get('mode') === 'overlay',
  showMetadata: false
};

if (state.isOverlayMode) {
  document.body.classList.add('overlay-active');
}

const userListEl = document.getElementById('user-list');
const themeSelectorEl = document.getElementById('theme-selector');
const simulatorEl = document.getElementById('discord-simulator');
let currentSpeakingUserId = null;
const DEFAULT_SPEAKING_ANIMATIONS = { bounce: false, glow: false, shake: false };
const NUMBER_LIMITS = {
  baseFontSize: [8, 48],
  avatarSize: [32, 300],
  gap: [-50, 200],
  padding: [0, 120],
  borderRadius: [0, 50],
  unsetUserCount: [0, 20],
  unsetUserPriority: [-999, 999],
  priority: [-999, 999]
};
const ALLOWED_DIRECTIONS = new Set(['row', 'column']);
const ALLOWED_WRAP = new Set(['nowrap', 'wrap']);
const ALLOWED_JUSTIFY = new Set(['flex-start', 'center', 'flex-end']);
const ALLOWED_LANGUAGES = new Set(Object.keys(translations));
const MAX_IMPORTED_USERS = 50;
const NAME_BACKGROUND_ALPHA = 0.95;
// Controls that only reach the generated CSS for some presets. Anything not listed
// here applies everywhere.
const PRESET_ONLY_CONTROLS = {
  'shadow-enabled': ['circle'],
  'name-background-color': ['default', 'actor', 'portrait']
};

function iconSvg(name) {
  const paths = {
    eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/>',
    eyeOff: '<path d="m3 3 18 18"/><path d="M10.7 5.2A9.6 9.6 0 0 1 12 5c6 0 9.5 7 9.5 7a16.8 16.8 0 0 1-2.3 3.1"/><path d="M6.6 6.7C4 8.5 2.5 12 2.5 12s3.5 7 9.5 7a9.4 9.4 0 0 0 4.1-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    image: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m6.5 17 4.2-4.2 3.1 3.1 1.7-1.7L19 17.7"/>',
    close: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>'
  };
  return `<svg class="app-icon" aria-hidden="true" viewBox="0 0 24 24">${paths[name]}</svg>`;
}

function init() {
  initializeUI();
  setupEventListeners();
  applyStyles();
  startSpeakingSimulation();
}

function initializeUI() {
  updateLanguageUI();
  updateButtonTitles();
  renderPresetSelector();
  initializePresetState();
  renderPresetAnimationSettings();
  renderUserInputs();
  createSimulator(simulatorEl);
  updateUIFromState();
}

function initializePresetState() {
  migrateThemeId();
  migrateAnimationState();
  updateUIFromState();
  renderPresetAnimationSettings();
  applyStyles();
}

function setupEventListeners() {
  setupUserManagementListeners();
  setupToggleGroupListeners();
  setupInputSyncListeners();
  setupLanguageSwitcher();
  setupPaneNavigation();
  setupActionButtons();
}

function startSpeakingSimulation() {
  function runSpeakingLoop() {
    if (currentSpeakingUserId) {
      setSpeaking(currentSpeakingUserId, false);
      currentSpeakingUserId = null;
    }

    // Get users that are actually present in the main preview and not hidden
    const speakingUsers = Array.from(document.querySelectorAll('#simulator-list [data-userid]')).map(el => {
      const userId = el.dataset.userid;
      const user = state.displayedUsers.find(u => u.id === userId);
      return user && !user.isHidden ? user : null;
    }).filter(Boolean);

    if (speakingUsers.length > 0) {
      const randomUser = speakingUsers[Math.floor(Math.random() * speakingUsers.length)];
      currentSpeakingUserId = randomUser.id;
      setSpeaking(randomUser.id, true);

      const duration = 1800 + Math.random() * 1200;

      setTimeout(() => {
        setSpeaking(currentSpeakingUserId, false);
        currentSpeakingUserId = null;
        const pause = 400 + Math.random() * 1000;
        setTimeout(runSpeakingLoop, pause);
      }, duration);
    } else {
      setTimeout(runSpeakingLoop, 1000);
    }
  }
  runSpeakingLoop();
}

function setupUserManagementListeners() {
  document.getElementById('add-user').addEventListener('click', () => {
    state.users.push({
      id: Date.now().toString(),
      displayName: '',
      avatarUrl: '', // Initialized
      color: '#ffffff',
      priority: state.users.length
    });
    renderUserInputs();
    applyStyles();
  });

  // Handle Avatar Image Upload
  const avatarUploadBase = document.getElementById('avatar-upload-base');
  let activeUploadingUser = null;

  userListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-upload');
    if (btn) {
      activeUploadingUser = state.users[Number(btn.dataset.index)] || null;
      avatarUploadBase.click();
    }
  });

  avatarUploadBase.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file && activeUploadingUser) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64Data = event.target.result;
        // Reject oversized images instead of storing data that would be silently
        // truncated (and corrupted) by the avatar-length cap on export.
        if (base64Data.length > AVATAR_URL_MAX_LENGTH) {
          showNotification(translations[state.language].avatarTooLarge);
          return;
        }
        // Re-check by reference: the user list may have been reordered/edited while the file was being read.
        if (state.users.includes(activeUploadingUser)) {
          activeUploadingUser.avatarUrl = base64Data;
          renderUserInputs();
          applyStyles();
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = ''; // Reset for same-file selection
  });
}

function setupToggleGroup(groupId, stateKey) {
  const group = document.getElementById(groupId);
  if (!group) return;

  group.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const target = e.target.closest('.toggle-btn');
      if (!target || !group.contains(target)) return;

      group.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      target.classList.add('active');
      const value = target.dataset.value;
      if (stateKey === 'shadowEnabled') {
        state[stateKey] = value === 'true';
      } else {
        state[stateKey] = stateKey === 'onlyRegistered' ? value === 'hide' : value;
      }
      applyStyles();
    });
  });
}

function setupToggleGroupListeners() {
  setupToggleGroup('layout-direction-group', 'direction');
  setupToggleGroup('layout-wrap-group', 'wrap');
  setupToggleGroup('layout-align-group', 'justifyContent');
  setupToggleGroup('unlisted-toggle-group', 'onlyRegistered');
  setupSwitchControl('shadow-enabled', () => state.shadowEnabled, (value) => {
    state.shadowEnabled = value;
    applyStyles();
  });
  setupSwitchControl('show-names', () => !state.hideNames, (value) => {
    state.hideNames = !value;
    applyStyles();
  });
  setupSwitchControl('background-transparent', () => state.backgroundTransparent, (value) => {
    state.backgroundTransparent = value;
    applyStyles();
  });
}

function setupSwitchControl(id, getValue, setValue) {
  const control = document.getElementById(id);
  if (!control) return;

  control.addEventListener('click', () => {
    setValue(!Boolean(getValue()));
    syncSwitchState(id, getValue());
  });

  syncSwitchState(id, getValue());
}

function syncSwitchState(id, value) {
  const control = document.getElementById(id);
  if (!control) return;

  const isActive = Boolean(value);
  control.classList.toggle('active', isActive);
  control.setAttribute('aria-checked', String(isActive));
}

function syncDualInput(id, sliderId, stateKey) {
  const input = document.getElementById(id);
  const slider = document.getElementById(sliderId);

  const limits = NUMBER_LIMITS[stateKey];

  const update = (val, { echoToInput }) => {
    state[stateKey] = limits ? clampNumber(val, limits[0], limits[1], state[stateKey]) : (parseInt(val) || 0);
    if (echoToInput) {
      input.value = state[stateKey];
    }
    slider.value = state[stateKey];
    applyStyles();
    if (stateKey === 'unsetUserCount') {
      updateUnsetLabel();
    }
  };

  // While the field has focus, never write the clamped value back into it: doing so
  // makes a partially typed number ("5" on the way to "50") snap to the minimum and
  // makes the field impossible to clear and retype. Normalize on commit instead.
  input.addEventListener('input', (e) => update(e.target.value, { echoToInput: false }));
  input.addEventListener('change', (e) => update(e.target.value, { echoToInput: true }));
  input.addEventListener('blur', () => { input.value = state[stateKey]; });
  slider.addEventListener('input', (e) => update(e.target.value, { echoToInput: true }));
}

function setupInputSyncListeners() {
  syncDualInput('avatar-size', 'avatar-size-slider', 'avatarSize');
  syncDualInput('base-font-size', 'base-font-size-slider', 'baseFontSize');
  syncDualInput('container-padding', 'container-padding-slider', 'padding');
  syncDualInput('border-radius', 'border-radius-slider', 'borderRadius');
  syncDualInput('layout-gap', 'layout-gap-slider', 'gap');
  syncDualInput('unset-count', 'unset-count-slider', 'unsetUserCount');

  document.getElementById('unset-priority').addEventListener('input', (e) => {
    state.unsetUserPriority = clampNumber(e.target.value, ...NUMBER_LIMITS.unsetUserPriority, state.unsetUserPriority);
    applyStyles();
  });

  // File prefix input
  document.getElementById('file-prefix').addEventListener('input', (e) => {
    state.filePrefix = e.target.value;
  });

  document.getElementById('background-color').addEventListener('input', (e) => {
    state.backgroundColor = sanitizeHexColor(e.target.value, state.backgroundColor);
    applyStyles();
  });

  document.getElementById('name-background-color').addEventListener('input', (e) => {
    state.nameBackgroundColor = hexToRgbaString(e.target.value, NAME_BACKGROUND_ALPHA) || state.nameBackgroundColor;
    applyStyles();
  });

  document.getElementById('default-color').addEventListener('input', (e) => {
    state.defaultColor = e.target.value;
    applyStyles();
  });
}

function getRandomColor() {
  const colors = ['#ff4b4b', '#4b4bff', '#4bff4b', '#ffb74b', '#ff4bff', '#4bffff'];
  return colors[Math.floor(Math.random() * colors.length)];
}

function setupLanguageSwitcher() {
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      state.language = e.target.dataset.lang;

      document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');

      updateLanguageUI();
      updateButtonTitles();
      renderPresetSelector();
      renderUserInputs();
      applyStyles();
    });
  });
}

function setupPaneNavigation() {
  document.querySelectorAll('.mode-rail-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.paneTarget;
      document.querySelectorAll('.mode-rail-btn').forEach(item => {
        item.classList.toggle('active', item === btn);
      });
      document.querySelectorAll('.pane-panel').forEach(panel => {
        panel.classList.toggle('active', panel.dataset.pane === target);
      });
    });
  });
}

// The prefix is free-form user input; strip path separators and other characters
// that would produce a broken or misleading download name.
function getSafeFilePrefix() {
  return sanitizeFilePrefix(state.filePrefix, DEFAULT_FILE_PREFIX);
}

function getCssFilename() {
  return getSafeFilePrefix() + '_discordpyoko.css';
}

function getJsonFilename() {
  return getSafeFilePrefix() + '_discordpyoko-setting.json';
}

function getBundleFilename() {
  return getSafeFilePrefix() + '_discordpyoko.zip';
}

function getExportState() {
  const cleanState = sanitizeImportedConfig(state, { maxUsers: state.users.length });
  const { displayedUsers, isOverlayMode, showMetadata, ...exportState } = cleanState;
  return exportState;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let crc = i;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
    }
    table[i] = crc >>> 0;
  }
  return table;
})();

function getCrc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeUint16(view, offset, value) {
  view.setUint16(offset, value, true);
}

function writeUint32(view, offset, value) {
  view.setUint32(offset, value, true);
}

function getDosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { dosDate, dosTime };
}

function createZipBlob(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  // Bit 11 marks the filename as UTF-8; without it a Japanese file prefix is
  // mojibake on Windows. A zero date/time is also invalid for some extractors.
  const flags = 0x0800;
  const { dosDate, dosTime } = getDosDateTime();

  files.forEach(file => {
    const nameBytes = encoder.encode(file.name);
    const contentBytes = encoder.encode(file.content);
    const crc = getCrc32(contentBytes);

    const localHeader = new ArrayBuffer(30);
    const localView = new DataView(localHeader);
    writeUint32(localView, 0, 0x04034b50);
    writeUint16(localView, 4, 20);
    writeUint16(localView, 6, flags);
    writeUint16(localView, 8, 0);
    writeUint16(localView, 10, dosTime);
    writeUint16(localView, 12, dosDate);
    writeUint32(localView, 14, crc);
    writeUint32(localView, 18, contentBytes.length);
    writeUint32(localView, 22, contentBytes.length);
    writeUint16(localView, 26, nameBytes.length);
    writeUint16(localView, 28, 0);

    localParts.push(localHeader, nameBytes, contentBytes);

    const centralHeader = new ArrayBuffer(46);
    const centralView = new DataView(centralHeader);
    writeUint32(centralView, 0, 0x02014b50);
    writeUint16(centralView, 4, 20);
    writeUint16(centralView, 6, 20);
    writeUint16(centralView, 8, flags);
    writeUint16(centralView, 10, 0);
    writeUint16(centralView, 12, dosTime);
    writeUint16(centralView, 14, dosDate);
    writeUint32(centralView, 16, crc);
    writeUint32(centralView, 20, contentBytes.length);
    writeUint32(centralView, 24, contentBytes.length);
    writeUint16(centralView, 28, nameBytes.length);
    writeUint16(centralView, 30, 0);
    writeUint16(centralView, 32, 0);
    writeUint16(centralView, 34, 0);
    writeUint16(centralView, 36, 0);
    writeUint32(centralView, 38, 0);
    writeUint32(centralView, 42, offset);

    centralParts.push(centralHeader, nameBytes);
    offset += 30 + nameBytes.length + contentBytes.length;
  });

  const centralSize = centralParts.reduce((sum, part) => sum + part.byteLength, 0);
  const endHeader = new ArrayBuffer(22);
  const endView = new DataView(endHeader);
  writeUint32(endView, 0, 0x06054b50);
  writeUint16(endView, 4, 0);
  writeUint16(endView, 6, 0);
  writeUint16(endView, 8, files.length);
  writeUint16(endView, 10, files.length);
  writeUint32(endView, 12, centralSize);
  writeUint32(endView, 16, offset);
  writeUint16(endView, 20, 0);

  return new Blob([...localParts, ...centralParts, endHeader], { type: 'application/zip' });
}

function readZipTextFiles(buffer) {
  const view = new DataView(buffer);
  const decoder = new TextDecoder();
  const files = [];
  let offset = 0;

  while (offset + 30 <= buffer.byteLength && view.getUint32(offset, true) === 0x04034b50) {
    const compressionMethod = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const filenameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + filenameLength + extraLength;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > buffer.byteLength) {
      break;
    }

    const name = decoder.decode(new Uint8Array(buffer, nameStart, filenameLength));
    if (compressionMethod === 0) {
      const content = decoder.decode(new Uint8Array(buffer, dataStart, compressedSize));
      files.push({ name, content });
    }

    offset = dataEnd;
  }

  return files;
}

function importConfigText(text) {
  const config = JSON.parse(text);
  state = sanitizeImportedConfig(config);
  migrateThemeId();
  migrateAnimationState();
  updateLanguageUI();
  updateButtonTitles();
  updateUIFromState();
  renderPresetAnimationSettings();
  applyStyles();
  renderPresetSelector();
  renderUserInputs();
  showNotification(translations[state.language].loadConfig + ' OK');
}

function sanitizeImportedConfig(config, { maxUsers = MAX_IMPORTED_USERS } = {}) {
  const incoming = config && typeof config === 'object' ? config : {};
  const next = { ...state };

  next.users = Array.isArray(incoming.users)
    ? incoming.users.slice(0, maxUsers).map((user, index) => sanitizeUser(user, index))
    : state.users;
  next.baseFontSize = clampNumber(incoming.baseFontSize, ...NUMBER_LIMITS.baseFontSize, state.baseFontSize);
  next.avatarSize = clampNumber(incoming.avatarSize, ...NUMBER_LIMITS.avatarSize, state.avatarSize);
  next.gap = clampNumber(incoming.gap, ...NUMBER_LIMITS.gap, state.gap);
  next.padding = clampNumber(incoming.padding, ...NUMBER_LIMITS.padding, state.padding);
  next.borderRadius = clampNumber(incoming.borderRadius, ...NUMBER_LIMITS.borderRadius, state.borderRadius);
  next.unsetUserCount = clampNumber(incoming.unsetUserCount, ...NUMBER_LIMITS.unsetUserCount, state.unsetUserCount);
  next.unsetUserPriority = clampNumber(incoming.unsetUserPriority, ...NUMBER_LIMITS.unsetUserPriority, state.unsetUserPriority);
  next.direction = ALLOWED_DIRECTIONS.has(incoming.direction) ? incoming.direction : state.direction;
  next.wrap = ALLOWED_WRAP.has(incoming.wrap) ? incoming.wrap : state.wrap;
  next.justifyContent = ALLOWED_JUSTIFY.has(incoming.justifyContent) ? incoming.justifyContent : state.justifyContent;
  next.themeId = typeof incoming.themeId === 'string' ? incoming.themeId : state.themeId;
  next.language = ALLOWED_LANGUAGES.has(incoming.language) ? incoming.language : state.language;
  next.onlyRegistered = getBooleanValue(incoming, 'onlyRegistered', state.onlyRegistered);
  next.hideNames = getBooleanValue(incoming, 'hideNames', state.hideNames);
  next.defaultColor = sanitizeHexColor(incoming.defaultColor, state.defaultColor);
  Object.assign(next, sanitizeBackground(incoming));
  next.nameBackgroundColor = sanitizeCssColor(incoming.nameBackgroundColor, state.nameBackgroundColor);
  next.shadowEnabled = getBooleanValue(incoming, 'shadowEnabled', state.shadowEnabled);
  next.speakingAnimations = incoming.speakingAnimations !== undefined
    ? sanitizeSpeakingAnimations(incoming.speakingAnimations, state.speakingAnimations)
    : undefined;
  next.themeAnimations = incoming.themeAnimations && typeof incoming.themeAnimations === 'object'
    ? incoming.themeAnimations
    : state.themeAnimations;
  next.filePrefix = sanitizeFilePrefix(incoming.filePrefix, state.filePrefix);
  next.displayedUsers = [];
  next.isOverlayMode = new URLSearchParams(window.location.search).get('mode') === 'overlay';
  next.showMetadata = getBooleanValue(incoming, 'showMetadata', state.showMetadata);

  return next;
}

function sanitizeUser(user, index) {
  const source = user && typeof user === 'object' ? user : {};
  return {
    id: sanitizePlainString(source.id || `${Date.now()}-${index}`, 80),
    name: sanitizePlainString(source.name || '', 120),
    displayName: sanitizePlainString(source.displayName || '', 120),
    avatarUrl: sanitizeAvatarUrl(source.avatarUrl || ''),
    color: sanitizeHexColor(source.color, getRandomColor()),
    priority: clampNumber(source.priority, ...NUMBER_LIMITS.priority, index),
    isHidden: Boolean(source.isHidden)
  };
}

function clampNumber(value, min, max, fallback) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function getBooleanValue(source, key, fallback) {
  return Object.prototype.hasOwnProperty.call(source, key) ? Boolean(source[key]) : fallback;
}

function sanitizeHexColor(value, fallback) {
  return /^#[0-9a-fA-F]{6}$/.test(String(value || '')) ? String(value) : fallback;
}

function sanitizeCssColor(value, fallback) {
  const color = String(value || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(color)) return color;
  const rgba = color.match(/^rgba\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(0|1|0?\.\d+)\s*\)$/);
  if (!rgba) return fallback;
  const channels = rgba.slice(1, 4).map(Number);
  const alpha = Number(rgba[4]);
  if (channels.some(channel => channel < 0 || channel > 255) || alpha < 0 || alpha > 1) {
    return fallback;
  }
  return `rgba(${channels[0]}, ${channels[1]}, ${channels[2]}, ${alpha})`;
}

// Configs written before the transparency switch existed encoded "transparent" as
// backgroundColor: rgba(r, g, b, 0). Split that back into colour + flag.
function sanitizeBackground(incoming) {
  if (Object.prototype.hasOwnProperty.call(incoming, 'backgroundTransparent')) {
    return {
      backgroundColor: sanitizeHexColor(incoming.backgroundColor, state.backgroundColor),
      backgroundTransparent: Boolean(incoming.backgroundTransparent)
    };
  }

  const color = sanitizeCssColor(incoming.backgroundColor, null);
  if (!color) {
    return { backgroundColor: state.backgroundColor, backgroundTransparent: state.backgroundTransparent };
  }
  const rgba = color.match(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/);
  if (!rgba) {
    return { backgroundColor: color, backgroundTransparent: false };
  }
  return {
    backgroundColor: rgbToHex(Number(rgba[1]), Number(rgba[2]), Number(rgba[3])),
    backgroundTransparent: Number(rgba[4]) === 0
  };
}

function rgbToHex(r, g, b) {
  return `#${[r, g, b].map(channel => Math.min(255, Math.max(0, channel)).toString(16).padStart(2, '0')).join('')}`;
}

function hexToRgbaString(hex, alpha) {
  if (!/^#[0-9a-fA-F]{6}$/.test(String(hex || ''))) return '';
  const r = parseInt(hex.substring(1, 3), 16);
  const g = parseInt(hex.substring(3, 5), 16);
  const b = parseInt(hex.substring(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Accepts the hex the colour input needs, for either a hex or an rgba() state value.
function cssColorToHex(value, fallback) {
  const color = String(value || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(color)) return color;
  const rgba = color.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/);
  return rgba ? rgbToHex(Number(rgba[1]), Number(rgba[2]), Number(rgba[3])) : fallback;
}

function sanitizeFilePrefix(value, fallback) {
  const prefix = sanitizePlainString(value, 64).replace(/[\\/:*?"<>|]/g, '').trim();
  return prefix || fallback;
}

function sanitizeSpeakingAnimations(value, fallback = DEFAULT_SPEAKING_ANIMATIONS) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    bounce: getBooleanValue(source, 'bounce', Boolean(fallback?.bounce)),
    glow: getBooleanValue(source, 'glow', Boolean(fallback?.glow)),
    shake: getBooleanValue(source, 'shake', Boolean(fallback?.shake))
  };
}

function setupActionButtons() {
  document.getElementById('toggle-debug').addEventListener('click', () => {
    state.showMetadata = !state.showMetadata;
    syncSwitchState('toggle-debug', state.showMetadata);
    toggleMetadata(state.showMetadata);
  });

  document.getElementById('copy-css').addEventListener('click', async () => {
    const css = generateCSS(state);
    const t = translations[state.language];
    try {
      await navigator.clipboard.writeText(css);
      showNotification(t.copiedAction || 'Copied!');
    } catch (err) {
      // Clipboard access can be unavailable (non-secure origin, denied permission).
      console.error('Clipboard write failed:', err);
      showNotification(copyWithSelectionFallback(css) ? (t.copiedAction || 'Copied!') : t.copyFailed);
    }
  });

  document.getElementById('save-bundle').addEventListener('click', () => {
    const css = generateCSS(state);
    const settings = JSON.stringify(getExportState(), null, 2);
    const blob = createZipBlob([
      { name: getCssFilename(), content: css },
      { name: getJsonFilename(), content: settings }
    ]);
    downloadBlob(blob, getBundleFilename());
  });

  document.getElementById('import-json-btn').addEventListener('click', () => {
    document.getElementById('import-json-input').click();
  });

  document.getElementById('import-json-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        if (file.name.toLowerCase().endsWith('.zip')) {
          const files = readZipTextFiles(event.target.result);
          const settingsFile = files.find(item => item.name.toLowerCase().endsWith('.json'));
          if (!settingsFile) {
            throw new Error('settings json not found in zip');
          }
          importConfigText(settingsFile.content);
        } else {
          importConfigText(event.target.result);
        }
      } catch (err) {
        console.error('JSON parse error:', err);
        showNotification('Invalid JSON: ' + err.message);
      }
    };
    if (file.name.toLowerCase().endsWith('.zip')) {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file);
    }
    e.target.value = '';
  });
}

function copyWithSelectionFallback(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch (err) {
    copied = false;
  }
  area.remove();
  return copied;
}

function showNotification(msg) {
  const div = document.createElement('div');
  div.className = 'notification';
  div.textContent = msg;
  document.body.appendChild(div);
  setTimeout(() => div.classList.add('show'), 10);
  setTimeout(() => {
    div.classList.remove('show');
    setTimeout(() => div.remove(), 300);
  }, 2000);
}

function renderPresetAnimationSettings() {
  const container = document.getElementById('theme-animation-settings');
  if (!container) return;

  const preset = PRESETS.find(t => t.id === state.themeId);
  if (!preset) return;

  ensureSpeakingAnimations();
  const currentAnimations = state.speakingAnimations;

  container.innerHTML = `
    <div class="input-field horizontal switch-field">
      <label>Bounce</label>
      ${renderSwitch('bounce-toggle', currentAnimations.bounce)}
    </div>
    <div class="input-field horizontal switch-field">
      <label>Glow</label>
      ${renderSwitch('glow-toggle', currentAnimations.glow)}
    </div>
    <div class="input-field horizontal switch-field">
      <label>Shake</label>
      ${renderSwitch('shake-toggle', currentAnimations.shake)}
    </div>
  `;

  // Add event listeners
  ['bounce', 'glow', 'shake'].forEach(animationType => {
    setupSwitchControl(`${animationType}-toggle`, () => state.speakingAnimations[animationType], (value) => {
      state.speakingAnimations[animationType] = value;
      applyStyles();
    });
  });
}

function renderSwitch(id, isActive) {
  return `<button id="${id}" class="switch-control compact-switch" type="button" role="switch" aria-checked="${String(Boolean(isActive))}">
    <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
  </button>`;
}

function renderPresetSelector() {
  themeSelectorEl.innerHTML = ''; // Clear

  PRESETS.forEach(preset => {
    const btn = document.createElement('button');
    btn.className = `theme-card ${state.themeId === preset.id ? 'active' : ''}`;
    btn.dataset.theme = preset.id;
    btn.type = 'button';

    const previewContainer = document.createElement('div');
    previewContainer.className = 'theme-preview-container';

    const shadow = previewContainer.attachShadow({ mode: 'open' });

    shadow.innerHTML = `
      <style>
        :host {
          display: grid;
          place-items: center;
          width: 100%;
          height: 100%;
          overflow: hidden;
          background-color: #0b0d10;
        }

        *,
        *::before,
        *::after {
          box-sizing: border-box;
          animation: none !important;
          transition: none !important;
        }

        .thumb {
          width: 100%;
          height: 100%;
          padding: 10px;
          display: grid;
          place-items: center;
          color: #f4f4f5;
          font-family: system-ui, sans-serif;
          overflow: hidden;
        }

        .cluster {
          max-width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
        }

        .stack {
          display: grid;
          gap: 6px;
          justify-items: start;
        }

        .avatar {
          width: 34px;
          height: 34px;
          flex: 0 0 auto;
          display: grid;
          place-items: center;
          background: #5865f2;
          color: white;
          font-size: 12px;
          font-weight: 800;
          line-height: 1;
          box-shadow: 0 0 0 3px #ef4444, 0 0 18px rgba(239, 68, 68, 0.58);
        }

        .avatar::before {
          content: "";
          width: 17px;
          height: 12px;
          border-radius: 999px 999px 7px 7px;
          background: currentColor;
          box-shadow: inset 5px 5px 0 -3px #5865f2, inset -5px 5px 0 -3px #5865f2;
        }

        .avatar.idle {
          background: #52525b;
          box-shadow: 0 0 0 2px rgba(255,255,255,0.18);
          opacity: 0.72;
        }

        .avatar.idle::before {
          box-shadow: inset 5px 5px 0 -3px #52525b, inset -5px 5px 0 -3px #52525b;
        }

        .circle .avatar,
        .badge .avatar,
        .list .avatar {
          border-radius: 999px;
        }

        .square .avatar {
          width: 36px;
          height: 36px;
          border-radius: 0;
        }

        .badge .name,
        .list .name {
          min-width: 42px;
          padding: 4px 8px;
          border-radius: 5px;
          background: #dc2626;
          color: white;
          font-size: 10px;
          font-weight: 750;
          line-height: 1;
          text-align: center;
          box-shadow: 0 5px 18px rgba(220, 38, 38, 0.28);
        }

        .list .row {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .list .row + .row .name {
          background: #27272a;
          color: #d4d4d8;
          box-shadow: none;
        }

        .portrait-card {
          width: 48px;
          height: 64px;
          border: 2px solid #ef4444;
          border-radius: 8px;
          background: #18181b;
          box-shadow: 0 0 20px rgba(239, 68, 68, 0.48);
          display: grid;
          grid-template-rows: minmax(0, 1fr) 16px;
          overflow: hidden;
        }

        .portrait-card .mark {
          display: grid;
          place-items: center;
          min-height: 0;
          background: #5865f2;
        }

        .portrait-card .mark::before {
          content: "";
          width: 22px;
          height: 15px;
          border-radius: 999px 999px 8px 8px;
          background: #f4f4f5;
          box-shadow: inset 6px 6px 0 -4px #5865f2, inset -6px 6px 0 -4px #5865f2;
        }

        .portrait-card .caption {
          display: grid;
          place-items: center;
          background: rgba(0,0,0,0.62);
          font-size: 9px;
          font-weight: 750;
        }

        .standee {
          width: 46px;
          height: 68px;
          position: relative;
          filter: brightness(62%);
        }

        .standee::before {
          content: "";
          position: absolute;
          right: 7px;
          bottom: 0;
          left: 7px;
          height: 58px;
          border-radius: 999px 999px 8px 8px;
          background: linear-gradient(#5865f2 0 44%, #3f4ed8 44% 100%);
          box-shadow: 0 0 0 2px #ef4444, 0 0 18px rgba(239, 68, 68, 0.58);
        }

        .standee::after {
          content: "";
          position: absolute;
          left: 50%;
          bottom: 31px;
          width: 19px;
          height: 13px;
          transform: translateX(-50%);
          border-radius: 999px 999px 7px 7px;
          background: #f4f4f5;
          box-shadow: inset 5px 5px 0 -3px #5865f2, inset -5px 5px 0 -3px #5865f2;
        }
      </style>
      ${getPresetPreviewMarkup(preset.id)}
    `;

    btn.appendChild(previewContainer);

    const label = document.createElement('span');
    label.className = 'theme-name';
    label.textContent = getPresetLabel(preset);
    btn.appendChild(label);

    btn.addEventListener('click', () => {
      state.themeId = preset.id;
      if (Number.isFinite(preset.defaultBorderRadius)) {
        state.borderRadius = clampNumber(preset.defaultBorderRadius, ...NUMBER_LIMITS.borderRadius, state.borderRadius);
      }
      updateUIFromState();
      document.querySelectorAll('.theme-card').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      renderPresetAnimationSettings();
      applyStyles();
    });

    themeSelectorEl.appendChild(btn);
  });
}

function getPresetPreviewMarkup(presetId) {
  if (presetId === 'default') {
    return `
      <div class="thumb list">
        <div class="stack">
          <div class="row">
            <div class="avatar"></div>
            <div class="name">Discord</div>
          </div>
          <div class="row">
            <div class="avatar idle"></div>
            <div class="name">StreamKit</div>
          </div>
        </div>
      </div>
    `;
  }

  if (presetId === 'circle') {
    return `
      <div class="thumb circle">
        <div class="cluster">
          <div class="avatar"></div>
          <div class="avatar idle"></div>
          <div class="avatar idle"></div>
        </div>
      </div>
    `;
  }

  if (presetId === 'actor') {
    return `
      <div class="thumb portrait">
        <div class="portrait-card">
          <div class="mark"></div>
          <div class="caption">NAME</div>
        </div>
      </div>
    `;
  }

  return `
    <div class="thumb portrait">
      <div class="standee"></div>
    </div>
  `;
}

function getPresetLabel(preset) {
  const key = `preset_${preset.id}`;
  return translations[state.language][key] || preset.name;
}

function migrateThemeId() {
  if (!PRESETS.some(preset => preset.id === state.themeId)) {
    state.themeId = 'default';
  }
}

function migrateAnimationState() {
  if (!state.speakingAnimations) {
    state.speakingAnimations = state.themeAnimations?.[state.themeId] || { ...DEFAULT_SPEAKING_ANIMATIONS };
  }
  ensureSpeakingAnimations();
}

function ensureSpeakingAnimations() {
  state.speakingAnimations = {
    ...DEFAULT_SPEAKING_ANIMATIONS,
    ...(state.speakingAnimations || {})
  };
}

function renderUserInputs() {
  userListEl.innerHTML = '';
  const sortedUsers = [...state.users].map((user, originalIndex) => ({ ...user, originalIndex })).sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
  sortedUsers.forEach((user, sortedIndex) => {
    const userId = String(user.id);
    const escapedId = escapeHtmlAttr(userId);
    const escapedDisplayName = escapeHtmlAttr(user.displayName || '');
    const escapedAvatarUrl = escapeHtmlAttr(user.avatarUrl || '');
    const safeAvatarPreviewUrl = escapeHtmlAttr(sanitizeAvatarUrl(user.avatarUrl) || getDefaultAvatarUrl(userId));
    const escapedColor = escapeHtmlAttr(sanitizeHexColor(user.color, '#ffffff'));
    const escapedPriority = escapeHtmlAttr(clampNumber(user.priority, ...NUMBER_LIMITS.priority, sortedIndex));
    const avatarPreviewId = `preview-user-${user.originalIndex}`;
    const div = document.createElement('div');
    div.className = `user-item ${user.isHidden ? 'user-item-hidden' : ''}`;
    div.innerHTML = `
      <div class="user-row-head">
        <img src="${safeAvatarPreviewUrl}" class="avatar-preview" id="${avatarPreviewId}" />
        <div class="user-row-title">
          <input type="text" value="${escapedId}" data-type="id" data-index="${user.originalIndex}" placeholder="${translations[state.language].userId}" title="${translations[state.language].userId}" />
          <input type="text" value="${escapedDisplayName}" data-type="displayName" data-index="${user.originalIndex}" placeholder="${escapeHtmlAttr(translations[state.language].displayName)}" title="${escapeHtmlAttr(translations[state.language].displayName)}" ${user.isHidden ? 'disabled' : ''} />
        </div>
        <button class="visibility-toggle ${user.isHidden ? 'hidden' : ''}" data-index="${user.originalIndex}" title="${translations[state.language].visibility}">
          ${iconSvg(user.isHidden ? 'eyeOff' : 'eye')}
        </button>
      </div>

      <div class="user-row-controls">
        <input type="color" value="${escapedColor}" data-type="color" data-index="${user.originalIndex}" title="${translations[state.language].userColor}" ${user.isHidden ? 'disabled' : ''} />
        <input type="number" value="${escapedPriority}" data-type="priority" data-index="${user.originalIndex}" placeholder="0" title="${translations[state.language].priority}" ${user.isHidden ? 'disabled' : ''} />
        <input type="text" value="${escapedAvatarUrl}" data-type="avatarUrl" data-index="${user.originalIndex}" data-preview-id="${avatarPreviewId}" class="avatar-url-input" placeholder="${escapeHtmlAttr(translations[state.language].avatarUrlPlaceholder)}" title="${translations[state.language].avatarOverride}" ${user.isHidden ? 'disabled' : ''} />
        <button class="btn-upload" data-index="${user.originalIndex}" title="Upload Image" ${user.isHidden ? 'disabled' : ''}>
          ${iconSvg('image')}
        </button>
        <button type="button" class="remove-user" data-index="${user.originalIndex}" title="Remove">
          ${iconSvg('close')}
        </button>
      </div>
    `;
    userListEl.appendChild(div);
  });

  // Attach listeners to dynamic inputs
  userListEl.querySelectorAll('input').forEach(input => {
    input.addEventListener('input', (e) => {
      const type = e.target.dataset.type;
      const userIndex = Number(e.target.dataset.index);
      if (!Number.isInteger(userIndex) || !state.users[userIndex]) return;
      let value = e.target.value;

      if (type === 'priority') {
        value = clampNumber(value, ...NUMBER_LIMITS.priority, 0);
      } else if (type === 'id' || type === 'displayName') {
        value = sanitizePlainString(value, type === 'id' ? 80 : 120);
      } else if (type === 'avatarUrl') {
        value = sanitizePlainString(value, AVATAR_URL_MAX_LENGTH);
      }

      state.users[userIndex][type] = value;
      
      // Real-time preview update for Avatar URL
      if (type === 'avatarUrl') {
        const preview = document.getElementById(e.target.dataset.previewId);
        if (preview) preview.src = sanitizeAvatarUrl(value) || getDefaultAvatarUrl(state.users[userIndex].id);
      }

      applyStyles();
    });
  });

  // Reordering the list rebuilds the DOM, so only do it once the value is committed;
  // doing it on every keystroke drops focus after the first character.
  userListEl.querySelectorAll('input[data-type="priority"]').forEach(input => {
    input.addEventListener('change', () => renderUserInputs());
  });

  userListEl.querySelectorAll('.remove-user').forEach(span => {
    span.addEventListener('click', (e) => {
      const target = e.target.closest('.remove-user');
      const userIndex = Number(target?.dataset.index);
      if (!Number.isInteger(userIndex) || !state.users[userIndex]) return;
      state.users.splice(userIndex, 1);
      renderUserInputs();
      applyStyles();
    });
  });

  userListEl.querySelectorAll('.visibility-toggle').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const target = e.target.closest('.visibility-toggle');
      const userIndex = Number(target?.dataset.index);
      if (!Number.isInteger(userIndex) || !state.users[userIndex]) return;
      state.users[userIndex].isHidden = !state.users[userIndex].isHidden;
      renderUserInputs();
      applyStyles();
    });
  });
}

function updateLanguageUI() {
  const t = translations[state.language];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (t[key]) {
      const textSpan = el.querySelector(':scope > span:not(.app-icon)');
      if (textSpan) {
        textSpan.textContent = t[key];
        return;
      }
      el.textContent = t[key];
    }
  });

  updateUnsetLabel();

  // Special case for alert
  window.copiedMessage = t.copiedAction;
}

function updateButtonTitles() {
  const t = translations[state.language];
  document.getElementById('copy-css').title = t.copyCss;
  document.getElementById('save-bundle').title = t.saveBundle;
  document.getElementById('import-json-btn').title = t.loadConfig;
  document.getElementById('download-offline-app').title = t.offlineDownload;
  document.querySelector('#unlisted-toggle-group [data-value="show"]').title = t.unlistedShowHint;
  document.querySelector('#unlisted-toggle-group [data-value="hide"]').title = t.unlistedHideHint;
  document.querySelector('#layout-direction-group [data-value="row"]').title = t.directionRow;
  document.querySelector('#layout-direction-group [data-value="column"]').title = t.directionColumn;
  document.querySelector('#layout-wrap-group [data-value="nowrap"]').title = t.wrapOff;
  document.querySelector('#layout-wrap-group [data-value="wrap"]').title = t.wrapOn;
  document.querySelector('#layout-align-group [data-value="flex-start"]').title = t.alignStart;
  document.querySelector('#layout-align-group [data-value="center"]').title = t.alignCenter;
  document.querySelector('#layout-align-group [data-value="flex-end"]').title = t.alignEnd;
}

// Dim the controls the current preset (or another setting) makes a no-op, so the
// property bar never offers a slider that cannot change the output.
function updateControlAvailability() {
  const preset = PRESETS.find(item => item.id === state.themeId);
  const style = preset?.style || 'default';

  Object.entries(PRESET_ONLY_CONTROLS).forEach(([id, styles]) => {
    setControlInactive(id, !styles.includes(style));
  });
  setControlInactive('background-color', state.backgroundTransparent);
  setControlInactive('name-background-color', state.hideNames || !PRESET_ONLY_CONTROLS['name-background-color'].includes(style));
}

function setControlInactive(id, isInactive) {
  const control = document.getElementById(id);
  const field = control?.closest('.input-field');
  if (!field) return;
  field.classList.toggle('is-inactive', Boolean(isInactive));
  if (control.tagName === 'INPUT') {
    control.disabled = Boolean(isInactive);
  } else {
    control.setAttribute('aria-disabled', String(Boolean(isInactive)));
  }
}

function updateUnsetLabel() {
  const label = document.querySelector('label[for="unset-count"]');
  if (label) {
    const t = translations[state.language];
    label.textContent = `${t.unsetCount} (${state.unsetUserCount})`;
  }
}

function updateUIFromState() {
  // Sync inputs with state values
  document.getElementById('avatar-size').value = state.avatarSize;
  document.getElementById('avatar-size-slider').value = state.avatarSize;
  document.getElementById('base-font-size').value = state.baseFontSize;
  document.getElementById('base-font-size-slider').value = state.baseFontSize;
  document.getElementById('container-padding').value = state.padding;
  document.getElementById('container-padding-slider').value = state.padding;
  document.getElementById('border-radius').value = state.borderRadius;
  document.getElementById('border-radius-slider').value = state.borderRadius;
  // Sync Layout Settings
  document.getElementById('layout-gap').value = state.gap;
  document.getElementById('layout-gap-slider').value = state.gap;
  // Sync Unset User Count
  document.getElementById('unset-count').value = state.unsetUserCount;
  document.getElementById('unset-count-slider').value = state.unsetUserCount;
  document.getElementById('unset-priority').value = state.unsetUserPriority;
  updateUnsetLabel();
  syncSwitchState('toggle-debug', state.showMetadata);
  
  // Sync Toggle Groups Helper
  function syncToggleGroup(groupId, currentValue) {
    const group = document.getElementById(groupId);
    if (!group) return;
    group.querySelectorAll('.toggle-btn').forEach(btn => {
      if (btn.dataset.value === currentValue) btn.classList.add('active');
      else btn.classList.remove('active');
    });
  }

  syncToggleGroup('layout-direction-group', state.direction);
  syncToggleGroup('layout-wrap-group', state.wrap);
  syncToggleGroup('layout-align-group', state.justifyContent);
  syncSwitchState('shadow-enabled', state.shadowEnabled);
  syncSwitchState('show-names', !state.hideNames);
  
  // Sync Colors
  const defColorInput = document.getElementById('default-color');
  if (defColorInput) defColorInput.value = state.defaultColor || '#ffffff';

  const bgColorInput = document.getElementById('background-color');
  if (bgColorInput) bgColorInput.value = cssColorToHex(state.backgroundColor, '#000000');

  const nameBgColorInput = document.getElementById('name-background-color');
  if (nameBgColorInput) nameBgColorInput.value = cssColorToHex(state.nameBackgroundColor, '#1e2024');

  syncSwitchState('background-transparent', state.backgroundTransparent);

  // Sync Unlisted Visibility Toggle Group
  const toggleGroup = document.getElementById('unlisted-toggle-group');
  if (toggleGroup) {
    const targetValue = state.onlyRegistered ? 'hide' : 'show';
    toggleGroup.querySelectorAll('.toggle-btn').forEach(btn => {
      if (btn.dataset.value === targetValue) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  // Sync Language Buttons
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === state.language);
  });

  // Sync File Prefix
  document.getElementById('file-prefix').value = state.filePrefix;

  // Sync Sidebar Tabs (default to settings if active tab doesn't match new state context somehow)
  // (Usually sidebar tab state isn't in JSON but we want to reset to something sensible or keep current)
}

function applyStyles() {
  // Create displayed users with a unified sort model. CSS order mirrors this list.
  const unsetUsers = [];
  for (let i = 0; i < state.unsetUserCount; i++) {
    unsetUsers.push({
      id: `unset_${i}`,
      name: `Unset${i+1}`,
      color: state.defaultColor,
      priority: (state.unsetUserPriority ?? 100) + i,
      isHidden: false
    });
  }
  const displayedUsers = [...state.users, ...unsetUsers]
    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
  state.displayedUsers = displayedUsers;

  const css = generateCSS(state);
  // The live preview shares this page, so outside overlay mode the body reset
  // (margin/overflow/transparent background) must not be applied to the editor.
  const previewCss = state.isOverlayMode ? css : generateCSS(state, { includeBodyReset: false });

  let styleEl = document.getElementById('generated-styles');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'generated-styles';
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = previewCss;

  const cssOutput = document.getElementById('css-output');
  if (cssOutput) {
    cssOutput.textContent = css;
  }

  // Update simulator with displayed users
  updateSimulator(displayedUsers, state);
  updateControlAvailability();
  toggleMetadata(state.showMetadata);
  if (currentSpeakingUserId) {
    setSpeaking(currentSpeakingUserId, true);
  }
}

init();

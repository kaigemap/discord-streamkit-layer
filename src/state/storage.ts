// localStorage は無効・満杯・プライベートウィンドウで失敗するので、すべて try/catch で囲む。
const SETTINGS_KEY = 'discordpyoko:settings';
const UI_KEY = 'discordpyoko:ui';
const LANG_KEY = 'discordpyoko:lang';
const THEME_KEY = 'discordpyoko:theme';

export function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function readString(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeString(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* 保存できなくても動作は続ける */
  }
}

export const KEYS = { settings: SETTINGS_KEY, ui: UI_KEY, lang: LANG_KEY, theme: THEME_KEY };

import { KEYS, readString, writeString } from './state/storage';

/** 明るい表示・暗い表示。設定で選べ、選んでいなければ端末に合わせる。選んだものはこの端末にだけ覚える */
export type ThemeChoice = 'system' | 'light' | 'dark';

export const THEME_CHOICES: ThemeChoice[] = ['system', 'light', 'dark'];

// スマホの上の帯（時計などのところ）の色。style.css の --bg と合わせる
const BAR = { light: '#ffffff', dark: '#131824' } as const;
const systemDark = (): boolean => matchMedia('(prefers-color-scheme: dark)').matches;

export function loadTheme(): ThemeChoice {
  const v = readString(KEYS.theme);
  return v === 'light' || v === 'dark' ? v : 'system';
}

export function resolveTheme(choice: ThemeChoice, prefersDark: boolean): 'light' | 'dark' {
  return choice === 'system' ? (prefersDark ? 'dark' : 'light') : choice;
}

/** <html data-theme> と上の帯の色を入れ直す。画面を描く前の分は public/theme.js が入れている */
export function applyTheme(choice: ThemeChoice = loadTheme()): void {
  const theme = resolveTheme(choice, systemDark());
  document.documentElement.dataset.theme = theme;
  // 帯の色は端末の設定で切り替わるよう 2 つあるので、選んだものに合わせて両方を同じ色にする
  for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    m.removeAttribute('media');
    m.content = BAR[theme];
  }
}

export function saveTheme(choice: ThemeChoice): void {
  if (choice === 'system') {
    try {
      localStorage.removeItem(KEYS.theme);
    } catch {
      /* 覚えられなくても、今開いている間は動く */
    }
  } else {
    writeString(KEYS.theme, choice);
  }
  applyTheme(choice);
}

/** 端末に合わせているときは、端末の設定が変わったら切り替える */
export function followSystemTheme(): void {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (loadTheme() === 'system') applyTheme('system');
  });
}

import { LIMITS } from './limits';
import { clamp, sanitizeColor } from './sanitize';
import type { Settings } from './types';

export type UrlResult =
  | { ok: true; apply: (s: Settings) => void; found: number }
  | { ok: false; reason: 'empty' | 'invalid' | 'notStreamKit' };

function flag(params: URLSearchParams, key: string): boolean | null {
  if (!params.has(key)) return null;
  const v = (params.get(key) ?? '').toLowerCase();
  return v !== 'false' && v !== '0';
}

function num(params: URLSearchParams, key: string): number | null {
  const raw = params.get(key);
  if (raw === null || raw.trim() === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function color(params: URLSearchParams, key: string): string | null {
  const raw = params.get(key);
  if (!raw) return null;
  const c = sanitizeColor(raw.startsWith('#') ? raw : `#${raw}`, '');
  return c || null;
}

/**
 * StreamKit の URL（voice ウィジェット）から見た目のパラメーターを読み取る。
 * URL に含まれるのは guild/channel の ID だけで、メンバーの ID は読み取れない。
 */
export function parseStreamKitUrl(input: string): UrlResult {
  const text = input.trim();
  if (!text) return { ok: false, reason: 'empty' };
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return { ok: false, reason: 'invalid' };
  if (!/(^|\.)streamkit\.discord\.com$/i.test(url.hostname) && !url.pathname.includes('overlay')) {
    return { ok: false, reason: 'notStreamKit' };
  }

  const p = url.searchParams;
  let found = 0;
  const patches: Array<(s: Settings) => void> = [];
  const add = (fn: (s: Settings) => void) => {
    found += 1;
    patches.push(fn);
  };

  const textColor = color(p, 'text_color');
  if (textColor) add(s => (s.textColor = textColor));
  const textSize = num(p, 'text_size');
  if (textSize !== null) add(s => (s.fontSize = clamp(textSize, LIMITS.fontSize, s.fontSize)));

  const outlineColor = color(p, 'text_outline_color');
  if (outlineColor) add(s => (s.outline.color = outlineColor));
  const outlineSize = num(p, 'text_outline_size');
  if (outlineSize !== null) add(s => (s.outline.size = clamp(outlineSize, LIMITS.outline, s.outline.size)));

  const shadowColor = color(p, 'text_shadow_color');
  if (shadowColor) add(s => (s.textShadow.color = shadowColor));
  const shadowSize = num(p, 'text_shadow_size');
  if (shadowSize !== null) add(s => (s.textShadow.size = clamp(shadowSize, LIMITS.textShadow, s.textShadow.size)));

  const bgColor = color(p, 'bg_color');
  if (bgColor) add(s => (s.nameBg = bgColor));
  const bgOpacity = num(p, 'bg_opacity');
  if (bgOpacity !== null) add(s => (s.nameBgOpacity = clamp(bgOpacity * 100, LIMITS.nameBgOpacity, s.nameBgOpacity)));

  const bgShadowColor = color(p, 'bg_shadow_color');
  if (bgShadowColor) add(s => (s.nameShadow.color = bgShadowColor));
  const bgShadowSize = num(p, 'bg_shadow_size');
  if (bgShadowSize !== null) add(s => (s.nameShadow.size = clamp(bgShadowSize, LIMITS.nameShadow, s.nameShadow.size)));

  const small = flag(p, 'small_avatars');
  if (small !== null) add(s => (s.source.smallAvatars = small));
  const hide = flag(p, 'hide_names');
  if (hide !== null) add(s => (s.hideNames = hide));
  const limit = flag(p, 'limit_speaking');
  if (limit !== null) add(s => (s.source.limitSpeaking = limit));
  const first = flag(p, 'streamer_avatar_first');
  if (first !== null) add(s => (s.source.streamerFirst = first));

  return {
    ok: true,
    found,
    apply: s => {
      for (const fn of patches) fn(s);
    }
  };
}

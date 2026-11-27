import { AVATAR_IMPORT_MAX_LENGTH } from './limits';

const HEX6 = /^#[0-9a-f]{6}$/i;
const HEX3 = /^#[0-9a-f]{3}$/i;
export const USER_ID = /^\d{1,25}$/;

export function clamp(value: unknown, [min, max]: readonly [number, number], fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** `#rrggbb` に正規化する。形式が違えば fallback */
export function sanitizeColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const v = value.trim();
  if (HEX6.test(v)) return v.toLowerCase();
  if (HEX3.test(v)) return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`.toLowerCase();
  return fallback;
}

/** 制御文字・行区切りを除き、長さを制限する */
export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, '').slice(0, maxLength);
}

export function sanitizeUserId(value: unknown): string {
  if (typeof value !== 'string') return '';
  const v = value.trim();
  return USER_ID.test(v) ? v : '';
}

/** https の URL か、画像の data URL だけを通す。ほかは空文字 */
export function sanitizeAvatar(value: unknown): string {
  if (typeof value !== 'string') return '';
  const v = value.trim();
  if (!v || v.length > AVATAR_IMPORT_MAX_LENGTH) return '';
  if (/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(v)) return v;
  if (/^https:\/\//i.test(v)) {
    try {
      const url = new URL(v);
      if (url.protocol !== 'https:') return '';
      return url.href;
    } catch {
      return '';
    }
  }
  return '';
}

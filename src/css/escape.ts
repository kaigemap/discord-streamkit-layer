/**
 * CSS に入れる値のエスケープ。
 * ユーザーの入力（名前・URL）は必ずここを通してから文字列リテラルに入れる。
 */

/** `"..."` の中に入れる文字列。引用符・バックスラッシュ・改行・`<` などを 16 進のエスケープにする */
export function cssString(value: string): string {
  let out = '';
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f || (code >= 0x80 && code <= 0x9f) || code === 0x2028 || code === 0x2029) {
      continue;
    }
    if (ch === '"' || ch === '\\' || ch === '<' || ch === '>' || ch === '&' || ch === '{' || ch === '}' || ch === ';') {
      out += `\\${code.toString(16)} `;
    } else {
      out += ch;
    }
  }
  return out;
}

/** `[attr="..."]` に入れる値 */
export function cssAttrValue(value: string): string {
  return cssString(value);
}

/** コメントの中に入れる文字列。コメントを閉じる並びと改行を除く */
export function cssComment(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/\*\//g, '* /').replace(/</g, '＜');
}

export function hexToRgb(hex: string): [number, number, number] {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return [0, 0, 0];
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 100) / 100;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

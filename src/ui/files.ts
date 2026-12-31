import { AVATAR_MAX_LENGTH, FILE_MAX_BYTES } from '../state/limits';
import type { Settings } from '../state/types';

export function downloadBlob(content: string, filename: string, type = 'application/octet-stream'): void {
  // type を text/css などにすると、ブラウザが保存せずに開くことがあるので octet-stream にする
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeFileName(filename);
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function safeFileName(name: string): string {
  // eslint-disable-next-line no-control-regex
  return name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^[\s.]+|[\s.]+$/g, '') || 'file';
}

export function dateStamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

/** 設定をファイルに保存する（「設定を読み込み」で開ける形） */
export function downloadSettings(settings: Settings): void {
  downloadBlob(JSON.stringify({ app: 'DiscordPyoko', settings }, null, 2), `discordpyoko-${dateStamp()}.json`);
}

export type FileError = 'tooBig' | 'invalid';

/** 設定ファイルは JSON として読むだけ。HTML としては扱わない */
export async function readTextFile(file: File, maxBytes = FILE_MAX_BYTES): Promise<string> {
  if (file.size > maxBytes) throw new Error('tooBig' satisfies FileError);
  return file.text();
}

const IMAGE_TYPES = /^image\/(png|jpeg|gif|webp)$/;

/** 画像を縮小して data URL にする。CSS に埋め込むので小さく保つ */
export async function fileToAvatar(file: File): Promise<string> {
  if (!IMAGE_TYPES.test(file.type)) throw new Error('invalid' satisfies FileError);
  if (file.size > FILE_MAX_BYTES) throw new Error('tooBig' satisfies FileError);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('invalid' satisfies FileError);
  }
  try {
    for (const maxSide of [320, 224, 160, 112]) {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('invalid' satisfies FileError);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      let url = canvas.toDataURL('image/webp', 0.88);
      if (!url.startsWith('data:image/webp')) url = canvas.toDataURL('image/png');
      if (url.length <= AVATAR_MAX_LENGTH) return url;
    }
  } finally {
    bitmap.close();
  }
  throw new Error('tooBig' satisfies FileError);
}

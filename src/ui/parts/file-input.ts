import { h } from '../dom';

/** ファイルを選ぶ。画面には出さず、open() で選択を開く。名前・中身は HTML として扱わない（読むのは呼び出し側） */
export function filePicker(accept: string, onFile: (file: File) => void): { el: HTMLInputElement; open: () => void } {
  const input = h('input', { type: 'file', accept, class: 'visually-hidden', tabindex: '-1', 'aria-hidden': 'true' });
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) onFile(file);
  });
  return { el: input, open: () => input.click() };
}

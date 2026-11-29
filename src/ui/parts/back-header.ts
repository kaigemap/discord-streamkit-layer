import { h } from '../dom';
import { iconButton } from './icon-button';

export interface BackHeaderOptions {
  /** 戻るボタンの名前（aria-label と吹き出し） */
  label: string;
  title: string;
  onBack: () => void;
  /** 右端に並べる操作（アイコンだけのボタン） */
  actions?: Node[];
}

export interface BackHeaderPart {
  el: HTMLElement;
  back: HTMLButtonElement;
  setTitle(title: string): void;
}

/** 詳細の先頭。戻るボタンと、今見ているものの名前（長いときは省略）、右端に操作 */
export function backHeader(o: BackHeaderOptions): BackHeaderPart {
  const back = iconButton({ icon: 'arrow_back', label: o.label, tipAlign: 'start', className: 'back-btn', onClick: () => o.onBack() });
  const title = h('h3', { class: 'back-title' }, o.title);
  return { el: h('header', { class: 'back-header' }, back, title, ...(o.actions ?? [])), back, setTitle: v => (title.textContent = v) };
}

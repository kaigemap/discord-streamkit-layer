import { h } from '../dom';

export interface AvatarButtonOptions {
  label: string;
  src: string;
  onClick: () => void;
}

/** 丸い画像のボタン（アバターを選択する） */
export function avatarButton(o: AvatarButtonOptions): { el: HTMLButtonElement; img: HTMLImageElement } {
  const img = h('img', { class: 'thumb', alt: '', src: o.src });
  const el = h('button', { type: 'button', class: 'avatar-btn', 'aria-label': o.label, 'data-tip': o.label, 'data-tip-align': 'start', onclick: o.onClick }, img);
  return { el, img };
}

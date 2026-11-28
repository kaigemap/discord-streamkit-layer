import { h } from '../dom';

/** 押している間だけ選択になる、小さな絞り込みのチップ。選択中は塗り */
export function chip(label: string, pressed: boolean, onClick: () => void): HTMLElement {
  const main = h('button', { type: 'button', class: 'chip-main', 'aria-pressed': String(pressed), onclick: onClick }, h('span', { class: 'chip-label' }, label));
  return h('span', { class: `chip${pressed ? ' on' : ''}` }, main);
}

export function setChipPressed(el: HTMLElement, pressed: boolean): void {
  el.classList.toggle('on', pressed);
  el.querySelector('.chip-main')?.setAttribute('aria-pressed', String(pressed));
}

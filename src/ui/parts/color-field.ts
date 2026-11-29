import { h } from '../dom';

export interface ColorFieldOptions {
  label: string;
  value: string;
  onInput: (value: string) => void;
}

/** 色の見本だけの四角（<input type="color"> を重ねる）。一覧の行や数値の欄の横に置く */
export function colorSwatch(o: ColorFieldOptions): HTMLElement {
  const input = h('input', { type: 'color', value: o.value, 'aria-label': o.label });
  const el = h('span', { class: 'swatch' }, input);
  el.style.setProperty('--swatch', o.value);
  input.addEventListener('input', () => {
    el.style.setProperty('--swatch', input.value);
    o.onInput(input.value);
  });
  return el;
}

/** 名前・値・色の見本の行。行全体が <input type="color"> を兼ねる */
export function colorField(o: ColorFieldOptions): HTMLLabelElement {
  const input = h('input', { type: 'color', value: o.value, 'aria-label': o.label });
  const value = h('span', { class: 'color-value' }, o.value.toUpperCase());
  const swatch = h('span', { class: 'color-swatch', 'aria-hidden': 'true' });
  swatch.style.setProperty('--swatch', o.value);
  input.addEventListener('input', () => {
    value.textContent = input.value.toUpperCase();
    swatch.style.setProperty('--swatch', input.value);
    o.onInput(input.value);
  });
  return h('label', { class: 'field color-field' }, h('span', { class: 'color-label' }, o.label), value, swatch, input);
}

/** 色の小さな丸（見るだけ。一覧の行の印） */
export function colorDot(value: string): HTMLElement {
  const el = h('span', { class: 'color-dot', 'aria-hidden': 'true' });
  el.style.setProperty('--swatch', value);
  return el;
}

import { h } from '../dom';
import { colorSwatch } from './color-field';
import { field } from './field';

export interface SliderOptions {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  unit?: string;
  onInput: (value: number) => void;
  /** 数値の欄の左に置く色の見本 */
  color?: { value: string; label: string; onInput: (value: string) => void };
}

/** 名前と数値の欄が上、スライダーが下。スライダーと数値の欄は連動する。入力中は値を丸めず、確定時に範囲へ収める */
export function slider(o: SliderOptions): HTMLElement {
  const step = o.step ?? 1;
  const range = h('input', { type: 'range', min: o.min, max: o.max, step, value: o.value, 'aria-label': o.label });
  const fill = (v: number) => range.style.setProperty('--fill', `${((v - o.min) / (o.max - o.min)) * 100}%`);
  fill(o.value);
  const clamp = (v: number) => Math.min(o.max, Math.max(o.min, v));
  const num = field({
    label: o.label,
    type: 'number',
    value: o.value,
    min: o.min,
    max: o.max,
    step,
    inputMode: 'numeric',
    unit: o.unit,
    className: 'num',
    onInput: (value, input) => {
      if (value.trim() === '' || !Number.isFinite(Number(value))) return;
      const v = clamp(Math.round(Number(value)));
      range.value = String(v);
      fill(v);
      o.onInput(v);
      void input;
    },
    onChange: (value, input) => {
      const v = clamp(Math.round(Number(value) || o.min));
      input.value = String(v);
      range.value = String(v);
      fill(v);
      o.onInput(v);
    }
  });
  range.addEventListener('input', () => {
    const v = Number(range.value);
    num.input.value = String(v);
    fill(v);
    o.onInput(v);
  });
  return h(
    'div',
    { class: 'slider-row' },
    h('span', { class: 'row-label' }, o.label),
    h('div', { class: 'slider-tools' }, o.color ? colorSwatch(o.color) : null, num.el),
    h('div', { class: 'slider' }, range)
  );
}

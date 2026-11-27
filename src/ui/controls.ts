import { h, icon } from './dom';
import type { IconName } from './icons.generated';

/** パネル内のスクロール領域。数値欄の wheel をここへ渡す */
function scrollParent(el: HTMLElement): HTMLElement | null {
  return el.closest<HTMLElement>('[data-scroll]');
}

/** フォーカス中でも、ホイールで値を変えない。スクロールはパネルに渡す */
export function guardWheel(input: HTMLInputElement): void {
  input.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      const parent = scrollParent(input);
      if (parent) parent.scrollTop += e.deltaY;
    },
    { passive: false }
  );
}

export interface SliderOptions {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  unit?: string;
  onInput: (value: number) => void;
}

/** range と number の連動。入力中は値を丸めず、確定時に範囲へ収める */
export function sliderRow(o: SliderOptions): HTMLElement {
  const step = o.step ?? 1;
  const range = h('input', { type: 'range', min: o.min, max: o.max, step, value: o.value, 'aria-label': o.label });
  const number = h('input', { type: 'number', min: o.min, max: o.max, step, value: o.value, inputmode: 'numeric', 'aria-label': o.label });
  guardWheel(number);

  const clampValue = (v: number): number => Math.min(o.max, Math.max(o.min, v));
  range.addEventListener('input', () => {
    const v = Number(range.value);
    number.value = String(v);
    o.onInput(v);
  });
  number.addEventListener('input', () => {
    if (number.value.trim() === '' || !Number.isFinite(Number(number.value))) return;
    const v = clampValue(Math.round(Number(number.value)));
    range.value = String(v);
    o.onInput(v);
  });
  number.addEventListener('change', () => {
    const v = clampValue(Math.round(Number(number.value) || o.min));
    number.value = String(v);
    range.value = String(v);
    o.onInput(v);
  });

  return h('div', { class: 'row row-slider' },
    h('span', { class: 'row-label' }, o.label),
    h('div', { class: 'slider' }, range, h('span', { class: 'num' }, number, o.unit ? h('span', { class: 'unit' }, o.unit) : null))
  );
}

export function colorInput(value: string, label: string, onInput: (v: string) => void): HTMLInputElement {
  const input = h('input', { type: 'color', value, class: 'swatch', 'aria-label': label });
  input.addEventListener('input', () => onInput(input.value));
  return input;
}

export function colorRow(label: string, value: string, onInput: (v: string) => void): HTMLElement {
  return h('div', { class: 'row' },
    h('span', { class: 'row-label' }, label),
    h('div', { class: 'row-control' }, colorInput(value, label, onInput))
  );
}

export function toggleRow(label: string, checked: boolean, onChange: (v: boolean) => void): HTMLElement {
  const input = h('input', { type: 'checkbox', class: 'switch', role: 'switch', checked });
  input.addEventListener('change', () => onChange(input.checked));
  return h('label', { class: 'row row-toggle' }, h('span', { class: 'row-label' }, label), input);
}

export interface SegmentOption<T extends string> {
  value: T;
  label?: string;
  /** 狭い画面で使う短い表記 */
  short?: string;
  icon?: IconName;
  tip?: string;
}

export function segment<T extends string>(
  options: SegmentOption<T>[],
  value: T,
  onChange: (v: T) => void,
  ariaLabel: string
): HTMLElement {
  const buttons = options.map(opt => {
    const btn = h('button', {
      type: 'button',
      class: 'seg-btn',
      'aria-pressed': String(opt.value === value),
      'aria-label': opt.tip ?? opt.label ?? opt.value,
      'data-tip': opt.icon ? (opt.tip ?? opt.label) : null,
      'data-tip-pos': 'center'
    }, opt.icon ? icon(opt.icon) : null, opt.label && !opt.icon
      ? opt.short
        ? [h('span', { class: 'long' }, opt.label), h('span', { class: 'short' }, opt.short)]
        : opt.label
      : null);
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      onChange(opt.value);
    });
    return btn;
  });
  return h('div', { class: 'segment', role: 'group', 'aria-label': ariaLabel }, ...buttons);
}

export function segmentRow<T extends string>(
  label: string,
  options: SegmentOption<T>[],
  value: T,
  onChange: (v: T) => void
): HTMLElement {
  return h('div', { class: 'row' },
    h('span', { class: 'row-label' }, label),
    h('div', { class: 'row-control' }, segment(options, value, onChange, label))
  );
}

/** 右側に色を置く、サイズ＋色の行 */
export function sliderColorRow(o: SliderOptions & { color: string; colorLabel: string; onColor: (v: string) => void }): HTMLElement {
  const row = sliderRow(o);
  row.querySelector('.slider')?.append(colorInput(o.color, o.colorLabel, o.onColor));
  return row;
}

export function section(title: string, ...children: Array<Node | null>): HTMLElement {
  return h('section', { class: 'section' }, h('h2', { class: 'section-title' }, title), ...children);
}

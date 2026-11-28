import { h, icon } from '../dom';
import type { IconName } from '../icons.generated';

export interface FieldOptions {
  /** 欄の名前。画面には出さず、aria-label と placeholder になる */
  label: string;
  /** 欄の中に薄く出す文字。なければ label */
  placeholder?: string;
  /** 欄の頭のアイコン。内容が分かるよう、ラベルの文字の代わりに付ける */
  icon?: IconName;
  value?: string | number;
  type?: 'text' | 'url' | 'number';
  inputMode?: 'numeric' | 'text' | 'url';
  maxLength?: number;
  min?: number;
  max?: number;
  step?: number;
  /** 欄の右に置く短い文字（単位など） */
  unit?: string;
  /** 自動入力の候補（連絡先など）を出さないための名前 */
  name?: string;
  className?: string;
  onInput?: (value: string, input: HTMLInputElement) => void;
  onChange?: (value: string, input: HTMLInputElement) => void;
  onEnter?: () => void;
}

export interface FieldPart {
  el: HTMLLabelElement;
  input: HTMLInputElement;
  setError(on: boolean): void;
}

/** 下線と、ごく淡い背景だけの入力欄（角は丸めない）。文字は 16px 以上（小さいと iPhone が拡大したまま戻さない） */
export function field(o: FieldOptions): FieldPart {
  const input = h('input', {
    type: o.type ?? 'text',
    value: o.value === undefined ? null : String(o.value),
    placeholder: o.placeholder ?? o.label,
    'aria-label': o.label,
    inputmode: o.inputMode ?? null,
    maxlength: o.maxLength ?? null,
    min: o.min ?? null,
    max: o.max ?? null,
    step: o.step ?? null,
    name: o.name ?? null,
    autocomplete: 'off',
    spellcheck: 'false'
  });
  if (o.type === 'number') {
    // 数値欄の上でスクロールしても値が変わらないようにする
    input.addEventListener('wheel', () => input.blur(), { passive: true });
  }
  const el = h(
    'label',
    { class: ['field', o.className ?? ''].filter(Boolean).join(' ') },
    o.icon ? icon(o.icon) : null,
    input,
    o.unit ? h('span', { class: 'unit' }, o.unit) : null
  );
  input.addEventListener('input', () => o.onInput?.(input.value, input));
  input.addEventListener('change', () => o.onChange?.(input.value, input));
  if (o.onEnter) {
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        o.onEnter?.();
      }
    });
  }
  const setError = (on: boolean) => {
    el.classList.toggle('error', on);
    if (on) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  };
  return { el, input, setError };
}

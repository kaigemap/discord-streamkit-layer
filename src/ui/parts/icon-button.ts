import { h, icon } from '../dom';
import type { IconName } from '../icons.generated';

export interface IconButtonOptions {
  /** アイコン。text と、どちらか一方 */
  icon?: IconName;
  /** アイコンの代わりに出す短い文字（現在の言語など。2 文字ほど） */
  text?: string;
  /** 操作の名前。aria-label と、hover・キーボードのフォーカスで出る吹き出し（data-tip）の両方になる */
  label: string;
  onClick?: (e: MouseEvent) => void;
  /** 吹き出しの位置。画面の端で切れないよう、右端のボタンは end、左端は start */
  tipAlign?: 'start' | 'center' | 'end';
  danger?: boolean;
  disabled?: boolean;
  pressed?: boolean;
  className?: string;
}

/** アイコンだけのボタン。title は使わない（表示が遅く、見た目も合わない）ので、data-tip の吹き出しを使う */
export function iconButton(o: IconButtonOptions): HTMLButtonElement {
  return h(
    'button',
    {
      type: 'button',
      class: ['icon-btn', o.danger ? 'danger' : '', o.className ?? ''].filter(Boolean).join(' '),
      'aria-label': o.label,
      'data-tip': o.label,
      'data-tip-align': o.tipAlign ?? 'end',
      'aria-pressed': o.pressed === undefined ? null : String(o.pressed),
      disabled: o.disabled,
      onclick: o.onClick ? (e: Event) => o.onClick?.(e as MouseEvent) : null
    },
    o.text !== undefined ? h('span', { class: 'icon-btn-text' }, o.text) : o.icon ? icon(o.icon) : null
  );
}

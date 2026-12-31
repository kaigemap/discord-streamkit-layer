import { h, icon } from '../dom';
import type { IconName } from '../icons.generated';

export type ButtonVariant = 'primary' | 'tonal' | 'text' | 'danger';

export interface ButtonOptions {
  label: string;
  variant?: ButtonVariant;
  icon?: IconName;
  /** 横幅いっぱいに広げる（シートの下のボタンなど） */
  full?: boolean;
  /** 絵だけにする（label は aria-label と吹き出しになる） */
  iconOnly?: boolean;
  onClick?: (e: MouseEvent) => void;
  disabled?: boolean;
  className?: string;
}

const classes = (o: ButtonOptions): string =>
  ['btn', `btn-${o.variant ?? 'primary'}`, o.icon ? 'has-icon' : '', o.full ? 'full' : '', o.iconOnly ? 'icon-only' : '', o.className ?? ''].filter(Boolean).join(' ');

/** 色で塗った、両端が丸いボタン。主な操作は primary、そのほかは tonal・text、取り消せない削除は danger */
export function button(o: ButtonOptions): HTMLButtonElement {
  return h(
    'button',
    {
      type: 'button',
      class: classes(o),
      'aria-label': o.iconOnly ? o.label : null,
      'data-tip': o.iconOnly ? o.label : null,
      'data-tip-align': o.iconOnly ? 'end' : null,
      disabled: o.disabled,
      onclick: o.onClick ? (e: Event) => o.onClick?.(e as MouseEvent) : null
    },
    o.icon ? icon(o.icon) : null,
    o.iconOnly ? null : h('span', { class: 'btn-label' }, o.label)
  );
}

/** リンクだが、見た目はボタン（ダウンロードなど） */
export function buttonLink(o: ButtonOptions & { href: string; download?: string; newTab?: boolean }): HTMLAnchorElement {
  return h(
    'a',
    { class: classes(o), href: o.href, download: o.download, target: o.newTab ? '_blank' : null, rel: o.newTab ? 'noopener' : null },
    o.icon ? icon(o.icon) : null,
    h('span', { class: 'btn-label' }, o.label)
  );
}

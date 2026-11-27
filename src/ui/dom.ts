import { ICON_PATHS, type IconName } from './icons.generated';

type Child = Node | string | null | undefined | false | Child[];
type Attrs = Record<string, string | number | boolean | null | undefined | ((e: Event) => void)>;

/**
 * DOM を作る小さなヘルパー。innerHTML は使わず、文字は textContent で入れる
 * （Trusted Types の CSP で innerHTML が禁止されている）。
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
    } else if (key === 'class') {
      el.className = String(value);
    } else if (key === 'value' && 'value' in el) {
      (el as unknown as HTMLInputElement).value = String(value);
    } else if (key === 'checked' && 'checked' in el) {
      (el as unknown as HTMLInputElement).checked = Boolean(value);
    } else {
      el.setAttribute(key, value === true ? '' : String(value));
    }
  }
  for (const child of children.flat(2) as Exclude<Child, Child[]>[]) {
    if (child === null || child === undefined || child === false) continue;
    el.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return el;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

export function icon(name: IconName, className = 'ico'): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 -960 960 960');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', ICON_PATHS[name]);
  svg.appendChild(path);
  return svg;
}

export interface IconButtonOptions {
  tip: string;
  onClick: (e: MouseEvent) => void;
  /** ツールチップを出す向き。端のボタンは画面の外に出ないよう揃える */
  tipPos?: 'center' | 'end' | 'start' | 'up' | 'up-end';
  className?: string;
  disabled?: boolean;
  pressed?: boolean;
}

/** アイコンだけのボタン。ツールチップ（data-tip）と aria-label を付ける */
export function iconButton(name: IconName, opts: IconButtonOptions): HTMLButtonElement {
  const btn = h('button', {
    type: 'button',
    class: `icon-btn ${opts.className ?? ''}`.trim(),
    'data-tip': opts.tip,
    'data-tip-pos': opts.tipPos ?? 'center',
    'aria-label': opts.tip,
    'aria-pressed': opts.pressed === undefined ? null : String(opts.pressed),
    disabled: opts.disabled,
    onclick: (e: Event) => opts.onClick(e as MouseEvent)
  }, icon(name));
  return btn;
}

export function clear(el: Element): void {
  el.replaceChildren();
}

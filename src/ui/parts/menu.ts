import { h, icon } from '../dom';
import type { IconName } from '../icons.generated';
import { iconButton } from './icon-button';
import { removeAfterExit } from './motion';

export interface MenuItem {
  label: string;
  icon?: IconName;
  danger?: boolean;
  /** 現在の選択（言語など）。左にチェックが付く */
  checked?: boolean;
  onSelect: () => void;
}

let seq = 0;

/** 「…」で開く、その場に出るメニュー（ポップオーバー）。下が足りなければ上に開き、画面の端からはみ出さない */
export function menu(o: { label: string; items: () => MenuItem[]; icon?: IconName; tipAlign?: 'start' | 'center' | 'end' }): HTMLButtonElement {
  const id = `menu-${++seq}`;
  let pop: HTMLElement | null = null;
  const trigger = iconButton({ icon: o.icon ?? 'more_vert', label: o.label, tipAlign: o.tipAlign ?? 'end', onClick: () => (pop ? close() : open()) });
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-expanded', 'false');

  const offs: Array<() => void> = [];
  function close(restoreFocus = true): void {
    if (!pop) return;
    removeAfterExit(pop, 'closing');
    pop = null;
    offs.splice(0).forEach(fn => fn());
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-controls');
    if (restoreFocus) trigger.focus({ preventScroll: true });
  }

  function open(): void {
    const items = o.items();
    const el = h(
      'div',
      { id, class: 'menu', role: 'menu', 'aria-label': o.label },
      ...items.map(item => {
        const lead = item.icon ? icon(item.icon) : item.checked !== undefined ? (item.checked ? icon('check') : h('span', { class: 'ico' })) : null;
        return h(
          'button',
          {
            type: 'button',
            role: item.checked === undefined ? 'menuitem' : 'menuitemradio',
            'aria-checked': item.checked === undefined ? null : String(item.checked),
            class: `menu-item${item.danger ? ' danger' : ''}`,
            onclick: () => {
              close();
              item.onSelect();
            }
          },
          lead,
          h('span', {}, item.label)
        );
      })
    );
    el.style.visibility = 'hidden';
    document.body.appendChild(el);
    pop = el;
    // ボタンの位置とメニューの大きさから置き場所を決める（描く前に決めるので、ずれた位置が見えない）
    const b = trigger.getBoundingClientRect();
    const m = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const left = Math.max(8, Math.min(b.right - m.width, vw - m.width - 8));
    const below = b.bottom + 4;
    const top = below + m.height + 8 <= vh ? below : Math.max(8, b.top - m.height - 4);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    // 開く動きは、押したボタンの角から広がる
    el.style.setProperty('--origin', `${b.left + b.width / 2 - left}px ${top >= below ? 'top' : 'bottom'}`);
    el.style.visibility = '';
    trigger.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-controls', id);
    el.querySelector<HTMLElement>('[role^="menuitem"]')?.focus({ preventScroll: true });

    const onDown = (e: PointerEvent) => {
      if (!el.contains(e.target as Node) && !trigger.contains(e.target as Node)) close(false);
    };
    const onAway = () => close(false);
    document.addEventListener('pointerdown', onDown, true);
    window.addEventListener('resize', onAway);
    window.addEventListener('scroll', onAway, true);
    offs.push(
      () => document.removeEventListener('pointerdown', onDown, true),
      () => window.removeEventListener('resize', onAway),
      () => window.removeEventListener('scroll', onAway, true)
    );
    el.addEventListener('keydown', e => {
      const els = [...el.querySelectorAll<HTMLElement>('[role^="menuitem"]')];
      const i = els.indexOf(document.activeElement as HTMLElement);
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        els[(i + (e.key === 'ArrowDown' ? 1 : -1) + els.length) % els.length]?.focus();
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        els[e.key === 'Home' ? 0 : els.length - 1]?.focus();
      } else if (e.key === 'Tab') {
        close(false);
      }
    });
  }
  return trigger;
}

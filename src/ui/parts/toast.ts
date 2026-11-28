import { h, icon } from '../dom';
import type { IconName } from '../icons.generated';
import { reduced } from './motion';

export interface ToastAction {
  /** 読み上げ用の名前（「元に戻す」など） */
  label: string;
  icon?: IconName;
  run: () => void;
}

export interface ToastOptions {
  id?: string;
  tone?: 'info' | 'error';
  duration?: number;
  action?: ToastAction;
}

interface Entry {
  el: HTMLElement;
  timer: number;
}

const entries = new Map<string, Entry>();
let host: HTMLElement | null = null;
let seq = 0;

function ensureHost(): HTMLElement {
  if (!host) {
    host = h('div', { class: 'toaster', role: 'status', 'aria-live': 'polite' });
    document.body.appendChild(host);
  }
  return host;
}

/**
 * 画面の下に暗い帯で一時的なお知らせを出す。同じ id で呼ぶと差し替える。
 * 削除などの取り消せる操作には action（元に戻す）を付ける。確認ダイアログは出さない。
 */
export function showToast(text: string, opts: ToastOptions = {}): string {
  const id = opts.id ?? `t${++seq}`;
  const tone = opts.tone ?? 'info';
  dismissToast(id, true);
  const el = h(
    'div',
    { class: `toast ${tone}`, onclick: () => dismissToast(id) },
    h('span', { class: 'toast-text' }, text),
    opts.action
      ? h(
          'button',
          {
            type: 'button',
            class: 'toast-action',
            'aria-label': opts.action.label,
            onclick: (e: Event) => {
              e.stopPropagation();
              dismissToast(id);
              opts.action?.run();
            }
          },
          icon(opts.action.icon ?? 'undo')
        )
      : null
  );
  ensureHost().appendChild(el);
  const duration = opts.duration ?? (tone === 'error' || opts.action ? 6000 : 3000);
  const timer = duration > 0 ? window.setTimeout(() => dismissToast(id), duration) : 0;
  entries.set(id, { el, timer });
  return id;
}

export function dismissToast(id: string, immediate = false): void {
  const entry = entries.get(id);
  if (!entry) return;
  entries.delete(id);
  window.clearTimeout(entry.timer);
  if (immediate || reduced()) {
    entry.el.remove();
    return;
  }
  // 下へ消える動きを見せてから外す
  entry.el.classList.add('leaving');
  window.setTimeout(() => entry.el.remove(), 160);
}

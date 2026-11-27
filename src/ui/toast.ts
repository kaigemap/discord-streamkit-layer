import { h } from './dom';

let host: HTMLElement | null = null;
let timer = 0;

function ensureHost(): HTMLElement {
  if (!host) {
    host = h('div', { class: 'toast-host', role: 'status', 'aria-live': 'polite' });
    document.body.appendChild(host);
  }
  return host;
}

export interface ToastAction {
  label: string;
  onClick: () => void;
}

/** 画面の下に出す短い通知。操作を付けると「元に戻す」などに使える */
export function showToast(message: string, action?: ToastAction, duration = 5000): void {
  const el = ensureHost();
  window.clearTimeout(timer);
  const close = () => el.replaceChildren();
  el.replaceChildren(
    h('div', { class: 'toast' },
      h('span', {}, message),
      action
        ? h('button', {
            type: 'button',
            class: 'toast-action',
            onclick: () => {
              action.onClick();
              close();
            }
          }, action.label)
        : null
    )
  );
  timer = window.setTimeout(close, action ? duration : 2600);
}

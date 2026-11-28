import { h } from '../dom';
import { smooth } from './motion';

export interface TabOption<T extends string> {
  value: T;
  label: string;
}

export interface TabsPart<T extends string> {
  el: HTMLElement;
  set(value: T): void;
  /** 幅を測り直す（表示されたとき・言語が変わったとき） */
  layout(): void;
}

/**
 * 下線のタブ。切り替えると中身の種類が変わるときに使う。選んだタブの下線は 1 本で、タブの間を滑る。
 * 並べ方は幅で自動で切り替わる。収まるなら均等割り（data-mode="fit"）、溢れるなら横に送れる並び（data-mode="scroll"）。
 * 選んだタブへの送りは、タブの帯だけを動かす（scrollIntoView は使わない）
 */
export function tabs<T extends string>(o: { options: TabOption<T>[]; value: T; onChange: (v: T) => void; label: string }): TabsPart<T> {
  let current = o.value;
  let ready = false;
  const line = h('span', { class: 'tab-line', 'aria-hidden': 'true' });
  const buttons = o.options.map(opt =>
    h('button', { type: 'button', role: 'tab', class: 'tab', 'data-value': opt.value, onclick: () => choose(opt.value) }, opt.label)
  );
  const el = h('div', { class: 'tabs', role: 'tablist', 'aria-label': o.label }, ...buttons, line);

  const selected = () => buttons.find(b => b.dataset.value === current) ?? null;
  function layout(): void {
    if (!el.isConnected || el.clientWidth === 0) return;
    el.dataset.mode = 'scroll'; // 文字の幅のまま並べて、必要な幅を測る
    const need = buttons.reduce((sum, b) => sum + b.offsetWidth, 0);
    el.dataset.mode = need <= el.clientWidth ? 'fit' : 'scroll';
    const sel = selected();
    if (!sel) return;
    line.style.transform = `translateX(${sel.offsetLeft}px) scaleX(${sel.offsetWidth})`;
    if (el.dataset.mode === 'scroll') el.scrollTo({ left: sel.offsetLeft - (el.clientWidth - sel.offsetWidth) / 2, behavior: ready ? smooth() : 'auto' });
    if (!ready) requestAnimationFrame(() => {
      ready = true;
      line.classList.add('ready');
    });
  }
  function set(value: T): void {
    current = value;
    buttons.forEach(b => {
      const on = b.dataset.value === value;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    layout();
  }
  function choose(value: T): void {
    if (value === current) return;
    set(value);
    o.onChange(value);
  }
  el.addEventListener('keydown', e => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = o.options.findIndex(x => x.value === current);
    const next = o.options[(i + step + o.options.length) % o.options.length];
    choose(next.value);
    el.querySelector<HTMLElement>(`[data-value="${CSS.escape(next.value)}"]`)?.focus({ preventScroll: true });
  });
  // 帯の外側の幅が変わったら（リサイズ・言語・フォントの読み込み）測り直す
  new ResizeObserver(() => requestAnimationFrame(layout)).observe(el, { box: 'border-box' });
  void document.fonts?.ready.then(layout);
  set(o.value);
  return { el, set, layout };
}

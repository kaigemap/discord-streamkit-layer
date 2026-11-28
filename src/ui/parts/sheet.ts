import { t } from '../../i18n';
import { h } from '../dom';
import { iconButton } from './icon-button';
import { removeAfterExit } from './motion';
import { revealFocused, watchVisibleArea } from './visible-area';

export interface SheetOptions {
  title: string;
  body: Node | Node[];
  /** 下の端に固定するボタンの帯（button() を並べる）。中身が短くても、帯はいつも親指の届く下の端にある */
  actions?: Node[];
  onClose?: () => void;
  /** 開いたときにフォーカスする要素。指定しなければシート自身（キーボードを勝手に出さない） */
  focus?: () => HTMLElement | null;
}

export interface SheetHandle {
  close(): void;
}

let locks = 0;
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
let seq = 0;

/**
 * 下から出るシート（PC では中央のダイアログ）。外側を押すか Esc で閉じる。
 * - 画面の半分より低くしない（出たことに気づけるように）
 * - キーボードが出たら、見えている範囲（visualViewport）に収め、入力中の欄が見える位置まで中身を送る
 * - 閉じたら元のボタンにフォーカスを戻す
 */
export function openSheet(o: SheetOptions): SheetHandle {
  const titleId = `sheet-title-${++seq}`;
  const before = document.activeElement;
  const body = h('div', { class: 'sheet-body' }, ...(Array.isArray(o.body) ? o.body : [o.body]));
  const sheet = h(
    'div',
    { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, tabindex: '-1' },
    h('header', { class: 'sheet-head' }, h('h2', { id: titleId, class: 'sheet-title' }, o.title), iconButton({ icon: 'close', label: t('close'), onClick: () => close() })),
    body,
    o.actions && o.actions.length ? h('div', { class: 'sheet-actions' }, ...o.actions) : null
  );
  const backdrop = h('div', { class: 'sheet-backdrop' }, sheet);
  let closed = false;

  // 文字を選ぶドラッグがシートの外で終わっても閉じないよう、click ではなく押した場所で判断する
  backdrop.addEventListener('pointerdown', e => {
    if (e.target === backdrop) close();
  });
  sheet.addEventListener('focusin', () => requestAnimationFrame(() => revealFocused(body)));
  sheet.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    // フォーカスをシートの中で回す
    const items = [...sheet.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === sheet)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  });
  const stopWatch = watchVisibleArea(area => {
    backdrop.classList.toggle('keyboard', Boolean(area));
    if (area) {
      backdrop.style.top = `${area.top}px`;
      backdrop.style.height = `${area.height}px`;
      backdrop.style.bottom = 'auto';
      requestAnimationFrame(() => revealFocused(body));
    } else {
      backdrop.style.removeProperty('top');
      backdrop.style.removeProperty('height');
      backdrop.style.removeProperty('bottom');
    }
  });

  if (locks++ === 0) document.body.style.overflow = 'hidden';
  document.body.appendChild(backdrop);
  (o.focus?.() ?? sheet).focus({ preventScroll: true });

  function close(): void {
    if (closed) return;
    closed = true;
    stopWatch();
    if (--locks === 0) document.body.style.removeProperty('overflow');
    removeAfterExit(backdrop, 'closing');
    if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
    o.onClose?.();
  }
  return { close };
}

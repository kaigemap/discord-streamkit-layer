import { t } from '../../i18n';
import { h, icon } from '../dom';
import type { IconName } from '../icons.generated';
import { iconButton } from './icon-button';
import { playSwap, reduced } from './motion';
import { revealFocused, watchVisibleArea, type VisibleArea } from './visible-area';

export interface DockItem<T extends string> {
  id: T;
  icon: IconName;
  /** ボタンの短い文字（長いと省略される）。シートの見出しにもなる */
  label: string;
}

export interface DockPart<T extends string> {
  /** 画面の下に浮かぶバー */
  bar: HTMLElement;
  /** 下から出るシート */
  drawer: HTMLElement;
  /** シートの本文。ここに項目の中身を置く */
  body: HTMLElement;
  /** バーとシートを出す・隠す（PC では隠す。隠すと閉じる） */
  setEnabled(enabled: boolean): void;
  /** 選択中の項目（シートの見出しとバーの塗りの位置）を変える。中身は呼び出し側で入れ替える */
  setActive(id: T): void;
  /** 項目のラベルが変わったとき（言語の切り替え）に作り直す */
  setItems(items: DockItem<T>[]): void;
  isOpen(): boolean;
  close(instant?: boolean): void;
}

const DISMISS_FRACTION = 0.25; // シートの高さの 1/4 より下へ動かして離すと閉じる
const DISMISS_VELOCITY = 0.4; // px/ms。はじくと、距離が短くても閉じる
const MIN_SCALE = 0.45; // これより小さくすると、オーバーレイの文字が読めない。足りない分はシートの下に隠れる

/**
 * フローティングのタブ。画面の下に浮かぶ細いバーに、アイコン＋短いラベルのボタンを 3〜5 個並べる。
 * 押すと、その項目の中身が下から出るシートに出る。開くのは一度に 1 つで、選んだボタンは塗り（aria-expanded）。
 * もう一度押すか、閉じる・Esc・プレビューを押す・シートのつかみ（上の線と見出し）を下へ動かすと戻る。
 * - シートはいつも DOM にあり、transform の transition（--dur-drawer・--ease-drawer）で出入りする。途中で止めて戻せる
 * - 項目を切り替えても、シートは出し直さない。中身だけが短く入れ替わり、高さが変わるときは上の端が滑って移る
 * - プレビューの中身（fit）は、シートの上の空きに収まるよう、左上を軸に縮む。下地（市松など）は縮めず、端まで広がったまま
 * - キーボードが出たら、シートは見えている範囲の下端に付き、押した欄が見える位置まで中身を送る。バーは隠す
 */
export function dock<T extends string>(o: {
  items: DockItem<T>[];
  label: string;
  active: T;
  onSelect: (id: T) => void;
  /** 縮めるプレビューの中身（下地は縮めない。iframe など） */
  fit: HTMLElement;
  /** プレビューを置く枠（押すと閉じる） */
  visual: HTMLElement;
}): DockPart<T> {
  let items = o.items;
  let active = o.active;
  let openId: T | null = null;
  let enabled = true;
  let area: VisibleArea | undefined;
  let wasOpen = false;
  let drag: { id: number; y0: number; t0: number; dy: number; height: number } | null = null;

  const titleId = 'dock-title';
  const thumb = h('span', { class: 'dock-thumb', 'aria-hidden': 'true' });
  const bar = h('nav', { class: 'dock', 'aria-label': o.label });
  const title = h('h2', { id: titleId });
  const body = h('div', { class: 'dock-drawer-body' });
  const drawer = h(
    'div',
    { class: 'dock-drawer', role: 'dialog', 'aria-labelledby': titleId, id: 'dock-drawer' },
    h('div', { class: 'dock-grabber', 'aria-hidden': 'true' }),
    h('header', { class: 'dock-drawer-head' }, title, iconButton({ icon: 'close', label: t('close'), onClick: () => close() })),
    body
  );

  const buttonFor = (id: string) => bar.querySelector<HTMLElement>(`.dock-btn[data-id="${CSS.escape(id)}"]`);

  function renderBar(): void {
    bar.replaceChildren(
      thumb,
      ...items.map(item =>
        h(
          'button',
          {
            type: 'button',
            class: 'dock-btn',
            'data-id': item.id,
            'aria-expanded': String(openId === item.id),
            'aria-controls': 'dock-drawer',
            onclick: () => (openId === item.id ? close() : choose(item.id))
          },
          icon(item.icon),
          h('span', { class: 'dock-label' }, item.label)
        )
      )
    );
    title.textContent = items.find(i => i.id === active)?.label ?? '';
    placeThumb();
  }

  function choose(id: T): void {
    const switching = openId !== null && openId !== id;
    openId = id;
    active = id;
    o.onSelect(id);
    title.textContent = items.find(i => i.id === id)?.label ?? '';
    syncState();
    if (switching) playSwap(body);
  }

  function close(instant = false): void {
    if (openId === null) return;
    if (instant) skipMotion();
    // シートの中にフォーカスがあったら、押したボタンに戻す
    const prev = openId;
    if (drawer.contains(document.activeElement)) buttonFor(prev)?.focus({ preventScroll: true });
    openId = null;
    syncState();
  }

  /** キーボードで閉じるときは、動きを待たない */
  function skipMotion(): void {
    const els = [drawer, o.fit];
    els.forEach(el => el.classList.add('instant'));
    requestAnimationFrame(() => requestAnimationFrame(() => els.forEach(el => el.classList.remove('instant'))));
  }

  function syncState(): void {
    drawer.classList.toggle('open', openId !== null);
    bar.querySelectorAll<HTMLElement>('.dock-btn').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.id === openId)));
    drawer.toggleAttribute('inert', openId === null);
    placeThumb();
    fitStage();
  }

  /** プレビューの中身を、左上を動かさずに縮めて、シートの上の空きに収める（offset は、つかんで下へ動かしている分）。小さくしすぎない（MIN_SCALE） */
  function fitStage(offset = 0): void {
    const box = o.fit;
    if (openId === null || !enabled) {
      box.style.transform = '';
      return;
    }
    const drawerTop = innerHeight - drawer.offsetHeight + Math.max(0, offset);
    const top = box.getBoundingClientRect().top; // 左上を軸に縮めるので、縮めても上の端は動かない
    const hgt = box.offsetHeight;
    if (hgt === 0) return;
    const room = drawerTop - top - 16;
    const k = Math.min(1, Math.max(MIN_SCALE, room / hgt));
    box.style.transform = k < 1 ? `scale(${k})` : '';
  }

  /** 選んでいるボタンの塗り（1 枚）。押した項目へ transform で滑る。閉じたら opacity で消える */
  function placeThumb(): void {
    const btn = openId ? buttonFor(openId) : null;
    if (!btn) {
      thumb.style.opacity = '0';
      wasOpen = false;
      return;
    }
    thumb.style.width = `${btn.offsetWidth}px`;
    if (!wasOpen) {
      thumb.classList.add('no-slide');
      thumb.style.transform = `translateX(${btn.offsetLeft}px)`;
      void thumb.offsetWidth; // その位置から始める
      thumb.classList.remove('no-slide');
    } else {
      thumb.style.transform = `translateX(${btn.offsetLeft}px)`;
    }
    thumb.style.opacity = '1';
    wasOpen = true;
  }

  // キーボード
  watchVisibleArea(next => {
    area = next;
    const on = Boolean(next) && openId !== null;
    drawer.classList.toggle('keyboard', on);
    bar.classList.toggle('keyboard', Boolean(next) && enabled);
    if (next) {
      drawer.style.bottom = `${window.innerHeight - (next.top + next.height)}px`;
      drawer.style.maxHeight = `${next.height - 12}px`;
      requestAnimationFrame(() => revealFocused(body));
    } else {
      drawer.style.removeProperty('bottom');
      drawer.style.removeProperty('max-height');
    }
    fitStage();
  });
  drawer.addEventListener('focusin', () => requestAnimationFrame(() => revealFocused(body)));

  // 開いている間に、シートの高さが変わったら（別の項目・中身の変化）、上の端が滑って移る
  let lastHeight = 0;
  new ResizeObserver(() => {
    const height = drawer.offsetHeight;
    const delta = height - lastHeight;
    lastHeight = height;
    const moving = drawer.getAnimations().some(a => (a as CSSTransition).transitionProperty === 'transform');
    if (openId !== null && !drag && !moving && Math.abs(delta) > 1 && lastHeight - delta > 0 && !reduced()) {
      drawer.classList.add('instant');
      drawer.style.transform = `translateY(${delta}px)`;
      void drawer.offsetHeight; // そこから始める
      drawer.classList.remove('instant');
      drawer.style.transform = '';
    }
    fitStage();
  }).observe(drawer);
  new ResizeObserver(() => fitStage()).observe(o.fit);
  new ResizeObserver(() => placeThumb()).observe(bar);
  window.addEventListener('resize', () => fitStage());
  void document.fonts?.ready.then(() => placeThumb());

  // Esc で閉じる。プレビューの空いたところを押しても閉じる
  document.addEventListener('keydown', e => {
    if (openId !== null && e.key === 'Escape' && !document.querySelector('.sheet-backdrop:not(.closing), .menu:not(.closing)')) close(true);
  });
  o.visual.addEventListener('click', e => {
    if (openId === null) return;
    if (!(e.target as HTMLElement).closest('button, a, input, select, label, [role="radio"], [role="tab"]')) close();
  });

  // つかみ（上の線）と見出しの行を下へ動かして、閉じる
  drawer.addEventListener('pointerdown', e => {
    const el = e.target as HTMLElement;
    if (openId === null || drag || !el.closest('.dock-grabber, .dock-drawer-head') || el.closest('button, a, input, select, label')) return;
    drag = { id: e.pointerId, y0: e.clientY, t0: performance.now(), dy: 0, height: drawer.offsetHeight };
    drawer.setPointerCapture?.(e.pointerId); // 指がシートの外に出ても続ける
    drawer.classList.add('dragging');
    o.fit.classList.add('dragging');
  });
  drawer.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y0;
    // 上へは、抵抗をかけながら少しだけ動く
    drag.dy = dy >= 0 ? dy : -8 * Math.log1p(-dy / 8);
    drawer.style.transform = `translateY(${drag.dy}px)`;
    fitStage(drag.dy);
  });
  const release = (e: PointerEvent) => {
    const d = drag;
    if (!d || e.pointerId !== d.id) return;
    const velocity = d.dy / Math.max(1, performance.now() - d.t0);
    drag = null;
    drawer.classList.remove('dragging');
    o.fit.classList.remove('dragging');
    drawer.style.transform = '';
    if (d.dy > 4 && (d.dy > d.height * DISMISS_FRACTION || velocity > DISMISS_VELOCITY)) close();
    else fitStage();
  };
  drawer.addEventListener('pointerup', release);
  drawer.addEventListener('pointercancel', release);

  // バーの中は、左右の矢印でボタンを移る
  bar.addEventListener('keydown', e => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    const buttons = [...bar.querySelectorAll<HTMLButtonElement>('.dock-btn')];
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    buttons[(i + step + buttons.length) % buttons.length].focus();
  });

  renderBar();
  syncState();
  void area;

  return {
    bar,
    drawer,
    body,
    setEnabled(next) {
      enabled = next;
      bar.hidden = !next;
      drawer.hidden = !next;
      if (!next) {
        openId = null;
        syncState();
      }
    },
    setActive(id) {
      active = id;
      title.textContent = items.find(i => i.id === id)?.label ?? '';
    },
    setItems(next) {
      items = next;
      renderBar();
    },
    isOpen: () => openId !== null,
    close
  };
}

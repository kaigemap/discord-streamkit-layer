export interface VisibleArea {
  top: number;
  height: number;
}

/**
 * 今見えている範囲（スマホのキーボードが出ているときは、キーボードより上）。画面いっぱい見えているときは undefined。
 * iPhone の Safari ではキーボードが出ても画面の下端が動かないので、下からのシートが入力欄ごとキーボードに隠れる。シートをこの範囲に収める
 */
export function computeVisibleArea(innerHeight: number, vv: { height: number; offsetTop: number }): VisibleArea | undefined {
  const narrowed = innerHeight - vv.height > 1 || vv.offsetTop > 1;
  return narrowed ? { top: vv.offsetTop, height: vv.height } : undefined;
}

/** 見えている範囲が変わるたびに fn を呼ぶ。返り値で購読を止める */
export function watchVisibleArea(fn: (area: VisibleArea | undefined) => void): () => void {
  const vv = window.visualViewport;
  if (!vv) return () => undefined;
  let prev: VisibleArea | undefined;
  const update = () => {
    const next = computeVisibleArea(window.innerHeight, vv);
    if (prev && next && prev.top === next.top && prev.height === next.height) return;
    if (!prev && !next) return;
    prev = next;
    fn(next);
  };
  vv.addEventListener('resize', update);
  vv.addEventListener('scroll', update);
  update();
  return () => {
    vv.removeEventListener('resize', update);
    vv.removeEventListener('scroll', update);
  };
}

/** 押している欄を、scroller の上の端と下の端のあいだに入れる。欄が入りきらない高さなら上の端をそろえる */
export function revealFocused(scroller: HTMLElement | null): void {
  const el = document.activeElement;
  if (!scroller || !(el instanceof HTMLElement) || !scroller.contains(el) || !el.matches('input, textarea, select')) return;
  const box = scroller.getBoundingClientRect();
  const top = box.top + 8;
  const bottom = box.bottom - 8;
  const r = el.getBoundingClientRect();
  if (r.bottom > bottom) scroller.scrollTop += Math.min(r.bottom - bottom, r.top - top);
  else if (r.top < top) scroller.scrollTop -= top - r.top;
}

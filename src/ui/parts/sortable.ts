import { reduced } from './motion';

export interface SortableOptions {
  /** 行を並べた要素（ul） */
  list: HTMLElement;
  /** 行（list の子）を選ぶセレクタ */
  row: string;
  /** 行の中の持ち手（押して動かす）を選ぶセレクタ。上下の矢印キーでも 1 つずつ動かせる */
  handle: string;
  /** 一覧を縦にスクロールしている要素（端に寄せたら自動で送る） */
  scroller: () => HTMLElement | null;
  /** from の行を、取り除いたあとの位置 to に移す。via は、ポインタで動かしたか、キーボードか */
  onMove: (from: number, to: number, via: 'pointer' | 'key') => void;
}

const EDGE = 48; // 端からこの距離（px）に入ったら、スクロールを始める

/**
 * 並べ替え。持ち手を押して動かす（マウス・タッチ・ペンとも pointer イベント。HTML5 のドラッグは iPhone で使いにくいので使わない）。
 * 動かしている間は、行が薄くなり、落とす位置に線が出る。離したところで onMove を 1 回呼ぶ。
 */
export function sortable(o: SortableOptions): void {
  const rows = (): HTMLElement[] => [...o.list.querySelectorAll<HTMLElement>(o.row)].filter(r => r.parentElement === o.list);
  let drag: { id: number; row: HTMLElement; from: number; to: number; y: number; raf: number } | null = null;

  const clearMarks = () => o.list.querySelectorAll('.drop-before, .drop-after').forEach(el => el.classList.remove('drop-before', 'drop-after'));

  function locate(): void {
    if (!drag) return;
    const others = rows().filter(r => r !== drag!.row);
    let to = 0;
    for (const r of others) {
      const b = r.getBoundingClientRect();
      if (drag.y > b.top + b.height / 2) to++;
    }
    drag.to = to;
    clearMarks();
    if (others.length === 0) return;
    if (to < others.length) others[to].classList.add('drop-before');
    else others[others.length - 1].classList.add('drop-after');
  }

  function autoScroll(): void {
    if (!drag) return;
    const box = o.scroller();
    if (box) {
      const b = box.getBoundingClientRect();
      const speed = drag.y < b.top + EDGE ? -10 : drag.y > b.bottom - EDGE ? 10 : 0;
      if (speed) {
        box.scrollTop += reduced() ? speed * 2 : speed;
        locate();
      }
    }
    drag.raf = requestAnimationFrame(autoScroll);
  }

  function finish(commit: boolean): void {
    const d = drag;
    if (!d) return;
    drag = null;
    cancelAnimationFrame(d.raf);
    d.row.classList.remove('dragging');
    clearMarks();
    if (commit && d.to !== d.from) o.onMove(d.from, d.to, 'pointer');
  }

  o.list.addEventListener('pointerdown', e => {
    const handle = (e.target as HTMLElement).closest<HTMLElement>(o.handle);
    const row = handle?.closest<HTMLElement>(o.row);
    if (!handle || !row || drag || e.button > 0) return;
    handle.setPointerCapture?.(e.pointerId);
    drag = { id: e.pointerId, row, from: rows().indexOf(row), to: rows().indexOf(row), y: e.clientY, raf: 0 };
    row.classList.add('dragging');
    drag.raf = requestAnimationFrame(autoScroll);
  });
  o.list.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.y = e.clientY;
    locate();
  });
  o.list.addEventListener('pointerup', e => {
    if (drag && e.pointerId === drag.id) finish(true);
  });
  o.list.addEventListener('pointercancel', e => {
    if (drag && e.pointerId === drag.id) finish(false);
  });
  o.list.addEventListener('keydown', e => {
    const handle = (e.target as HTMLElement).closest<HTMLElement>(o.handle);
    const row = handle?.closest<HTMLElement>(o.row);
    if (!handle || !row || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    const all = rows();
    const from = all.indexOf(row);
    const to = from + (e.key === 'ArrowUp' ? -1 : 1);
    if (to >= 0 && to < all.length) o.onMove(from, to, 'key');
  });
}

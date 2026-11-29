/** 動きを減らす設定か */
export const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** スクロールを滑らかにするか（動きを減らす設定のときは、すぐに動かす） */
export const smooth = (): ScrollBehavior => (reduced() ? 'auto' : 'smooth');

/** 消える動きを見せてから外すまでの時間（ms）。style.css の --dur-out と同じ */
export const EXIT_MS = 160;

/** 中身が入れ替わったとき、ふわっと出す（transform と opacity だけ） */
export function playSwap(el: HTMLElement): void {
  el.classList.remove('swap');
  void el.offsetWidth;
  el.classList.add('swap');
}

/** 消える動きを付けてから外す。動きを減らす設定のときはすぐ外す */
export function removeAfterExit(el: HTMLElement, closingClass: string, done?: () => void): void {
  el.classList.add(closingClass);
  window.setTimeout(
    () => {
      el.remove();
      done?.();
    },
    reduced() ? 0 : EXIT_MS
  );
}

/** 一覧 → 詳細は右から、詳細 → 一覧は左から、短く滑って出る（transform と opacity だけ。動きを減らす設定では止まる） */
export function playSlide(el: HTMLElement, dir: 'forward' | 'back'): void {
  el.classList.remove('slide-forward', 'slide-back');
  void el.offsetWidth;
  el.classList.add(dir === 'forward' ? 'slide-forward' : 'slide-back');
  el.addEventListener('animationend', () => el.classList.remove('slide-forward', 'slide-back'), { once: true });
}

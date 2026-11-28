import { h, icon } from '../dom';
import type { IconName } from '../icons.generated';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
}

export interface SegmentedPart<T extends string> {
  el: HTMLElement;
  set(value: T): void;
}

/**
 * 塗りの切り替えボタン。切り替えても同じ種類のまま（背景・言語など）のときに使う。
 * 切り替えると中身の種類が変わるときは tabs。選んだものの背景は 1 枚で、選び直すと滑る
 */
export function segmented<T extends string>(o: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  /** アイコンだけにする（各項目の label は aria-label と吹き出しになる） */
  iconOnly?: boolean;
}): SegmentedPart<T> {
  const n = o.options.length;
  const thumb = h('span', { class: 'segment-thumb', 'aria-hidden': 'true' });
  thumb.style.width = `calc((100% - 6px - ${(n - 1) * 2}px) / ${n})`;
  const buttons = o.options.map((opt, i) =>
    h(
      'button',
      {
        type: 'button',
        role: 'radio',
        class: 'segment',
        'data-value': opt.value,
        'aria-label': o.iconOnly ? opt.label : null,
        'data-tip': o.iconOnly ? opt.label : null,
        'data-tip-align': o.iconOnly ? (i === 0 ? 'start' : i === n - 1 ? 'end' : 'center') : null,
        onclick: () => {
          if (current === opt.value) return;
          set(opt.value);
          o.onChange(opt.value);
        }
      },
      opt.icon ? icon(opt.icon) : null,
      o.iconOnly ? null : h('span', { class: 'segment-label' }, opt.label)
    )
  );
  const el = h('div', { class: `segmented${o.iconOnly ? ' icon-only' : ''}`, role: 'radiogroup', 'aria-label': o.label }, thumb, ...buttons);
  let current = o.value;
  function set(value: T): void {
    current = value;
    const index = Math.max(0, o.options.findIndex(x => x.value === value));
    thumb.style.transform = `translateX(calc(${index} * (100% + 2px)))`;
    buttons.forEach((b, i) => {
      const on = i === index;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
  }
  set(o.value);
  el.addEventListener('keydown', e => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = o.options.findIndex(x => x.value === current);
    const next = o.options[(i + step + n) % n];
    set(next.value);
    o.onChange(next.value);
    el.querySelector<HTMLElement>(`[data-value="${CSS.escape(next.value)}"]`)?.focus({ preventScroll: true });
  });
  return { el, set };
}

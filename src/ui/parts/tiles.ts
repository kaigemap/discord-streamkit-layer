import { h } from '../dom';

export interface TileOption<T extends string> {
  value: T;
  label: string;
  /** 絵（記号）。aria-hidden で包んで入れる */
  art: Node;
}

/** 絵つきの選択肢。選択中は塗り。プリセットの選択に使う */
export function tiles<T extends string>(options: TileOption<T>[], value: T, onChange: (v: T) => void, label: string): HTMLElement {
  const buttons = options.map(o =>
    h(
      'button',
      {
        type: 'button',
        class: 'tile',
        'aria-pressed': String(o.value === value),
        onclick: () => onChange(o.value)
      },
      o.art,
      h('span', { class: 'tile-name' }, o.label)
    )
  );
  return h('div', { class: 'tiles', role: 'group', 'aria-label': label }, ...buttons);
}

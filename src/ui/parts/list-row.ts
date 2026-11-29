import { h, icon } from '../dom';

export interface ListRowOptions {
  /** 行の名前。長いときは省略される */
  title: string;
  /** 読み上げ用の名前（省略すると title） */
  label?: string;
  /** 先頭の絵（アバターなど） */
  leading?: Node;
  /** 名前の右に並べる印（色の丸・非表示のアイコンなど） */
  trailing?: Array<Node | null | undefined>;
  /** 中身を薄くする（非表示の項目） */
  dim?: boolean;
  onClick: () => void;
}

/**
 * 一覧の 1 行。行全体が 1 つのボタンで、押すと詳細へ進む（右端の > が目印）。当たり判定は 44px 以上。
 * 名前は 1 行に収め、長いときは省略する。
 */
export function listRow(o: ListRowOptions): HTMLButtonElement {
  return h(
    'button',
    { type: 'button', class: `list-row${o.dim ? ' dim' : ''}`, 'aria-label': o.label ?? o.title, onclick: () => o.onClick() },
    o.leading ?? null,
    h('span', { class: 'list-row-title' }, o.title),
    ...(o.trailing ?? []),
    icon('chevron_right', 'ico list-row-go')
  );
}

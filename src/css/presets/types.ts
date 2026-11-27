import type { Settings } from '../../state/types';

export interface PresetContext {
  s: Settings;
  /** 名前の text-shadow。ユーザーが指定していなければ preset 側の既定を使う */
  hasTextShadow: boolean;
}

export interface PresetModule {
  /** 登録メンバーを再表示するときの display（プリセット固有の値を壊さないため） */
  display: 'flex' | 'block' | 'grid';
  /** 話していないときの見た目 */
  base(ctx: PresetContext): string;
  /** 話している状態の見た目。メンバーごとの色は --pk-color で参照する */
  speaking(ctx: PresetContext): string;
}

/** font-size 基準の長さ。名前を別の文字で置き換えても崩れないよう em は使わない */
export function fs(n: number): string {
  return `calc(var(--pk-font-size) * ${n})`;
}

export function shadowOr(ctx: PresetContext, fallback: string): string {
  return ctx.hasTextShadow ? '' : `text-shadow: ${fallback} !important;`;
}

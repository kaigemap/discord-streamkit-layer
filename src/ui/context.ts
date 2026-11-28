import type { Store } from '../state/store';

/** 各パネルが使う、アプリ全体の操作 */
export interface AppContext {
  store: Store;
  copyCss(): Promise<void>;
  currentCss(): string;
  openUrlDialog(): void;
  /** 初期化する。「元に戻す」付きの通知を出すので、確認は出さない */
  reset(): void;
  /** 言語が変わったとき、画面全体を描き直す */
  rerender(): void;
}

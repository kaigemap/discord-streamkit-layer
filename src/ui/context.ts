import type { Store } from '../state/store';

/** 各パネルが使う、アプリ全体の操作 */
export interface AppContext {
  store: Store;
  copyCss(): Promise<void>;
  currentCss(): string;
  openUrlDialog(): void;
  confirmReset(): void;
}

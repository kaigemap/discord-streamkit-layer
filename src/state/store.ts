import { createDefaultSettings, createDefaultUi } from './defaults';
import { normalizeSettings, normalizeUi } from './normalize';
import { KEYS, readJson, writeJson } from './storage';
import type { Settings, UiState } from './types';

/**
 * - `value`: 数値や文字の入力など。入力中の欄を作り直さないよう、編集パネルは再描画しない
 * - `structure`: メンバーの追加・並べ替え、プリセット変更など。編集パネルを作り直す
 */
export type ChangeKind = 'value' | 'structure';
type Listener = (kind: ChangeKind) => void;

const HISTORY_LIMIT = 50;

export class Store {
  settings: Settings;
  ui: UiState;
  private listeners = new Set<Listener>();
  private undoStack: string[] = [];
  private redoStack: string[] = [];
  private saveTimer = 0;
  /** 保存データがなかった（初回） */
  readonly fresh: boolean;

  constructor() {
    const saved = readJson(KEYS.settings);
    this.fresh = saved === null;
    this.settings = saved === null ? createDefaultSettings() : normalizeSettings(saved);
    const ui = readJson(KEYS.ui);
    this.ui = ui === null ? createDefaultUi() : normalizeUi(ui);
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(kind: ChangeKind): void {
    this.scheduleSave();
    for (const fn of this.listeners) fn(kind);
  }

  private scheduleSave(): void {
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => this.saveNow(), 250);
  }

  saveNow(): boolean {
    window.clearTimeout(this.saveTimer);
    const a = writeJson(KEYS.settings, this.settings);
    const b = writeJson(KEYS.ui, this.ui);
    return a && b;
  }

  /** 入力中の値の変更 */
  edit(mutator: (s: Settings) => void): void {
    mutator(this.settings);
    this.emit('value');
  }

  /** 構造の変更。直前の状態を履歴に残す */
  change(mutator: (s: Settings) => void): void {
    this.pushHistory();
    mutator(this.settings);
    this.emit('structure');
  }

  /** 画面の状態（タブ・背景など）。履歴に残さない */
  setUi(mutator: (u: UiState) => void, kind: ChangeKind = 'value'): void {
    mutator(this.ui);
    this.emit(kind);
  }

  replace(next: Settings): void {
    this.pushHistory();
    this.settings = next;
    this.emit('structure');
  }

  private pushHistory(): void {
    this.undoStack.push(JSON.stringify(this.settings));
    if (this.undoStack.length > HISTORY_LIMIT) this.undoStack.shift();
    this.redoStack = [];
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(): boolean {
    const prev = this.undoStack.pop();
    if (prev === undefined) return false;
    this.redoStack.push(JSON.stringify(this.settings));
    this.settings = normalizeSettings(JSON.parse(prev));
    this.emit('structure');
    return true;
  }

  redo(): boolean {
    const next = this.redoStack.pop();
    if (next === undefined) return false;
    this.undoStack.push(JSON.stringify(this.settings));
    this.settings = normalizeSettings(JSON.parse(next));
    this.emit('structure');
    return true;
  }
}

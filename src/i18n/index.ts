import { KEYS, readString, writeString } from '../state/storage';
import { en } from './en';
import { ja, type Dict } from './ja';

export type Lang = 'ja' | 'en';
const dictionaries: Record<Lang, Dict> = { ja, en };

function detect(): Lang {
  const saved = readString(KEYS.lang);
  if (saved === 'ja' || saved === 'en') return saved;
  return (navigator.language || 'en').toLowerCase().startsWith('ja') ? 'ja' : 'en';
}

let current: Lang = detect();

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  current = lang;
  writeString(KEYS.lang, lang);
  document.documentElement.lang = lang;
}

type Args<K extends keyof Dict> = Dict[K] extends (...a: infer A) => string ? A : [];

/** 画面の文字はすべてここから取る（文言をコードに直接書かない） */
export function t<K extends keyof Dict>(key: K, ...args: Args<K>): string {
  const value = dictionaries[current][key];
  return typeof value === 'function' ? (value as (...a: unknown[]) => string)(...args) : (value as string);
}

export function tList(key: 'helpSteps' | 'helpNotes'): string[] {
  return dictionaries[current][key];
}

document.documentElement.lang = current;

/** 言語の名前は、その言語自身の表記で固定 */
export const LANG_NAMES: Record<Lang, string> = { ja: '日本語', en: 'English' };
export const LANG_SHORT: Record<Lang, string> = { ja: 'JA', en: 'EN' };

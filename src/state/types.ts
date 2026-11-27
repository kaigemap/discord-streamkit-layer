export const SCHEMA_VERSION = 1;

export type PresetId = 'default' | 'circle' | 'actor' | 'portrait';
export type Direction = 'row' | 'column';
export type Align = 'start' | 'center' | 'end';

export interface Member {
  /** 画面内でだけ使う識別子（CSS には出さない） */
  key: string;
  /** Discord ユーザー ID（数字のみ。空のときは下書き） */
  id: string;
  name: string;
  color: string;
  /** https URL または data:image の data URL。空なら StreamKit のまま */
  avatar: string;
  hidden: boolean;
}

export interface SizedColor {
  size: number;
  color: string;
}

export interface Animations {
  bounce: boolean;
  glow: boolean;
  shake: boolean;
}

/** StreamKit の URL パラメーターのうち、プレビューの DOM に影響するもの */
export interface SourceOptions {
  limitSpeaking: boolean;
  smallAvatars: boolean;
  streamerFirst: boolean;
}

export interface Settings {
  version: typeof SCHEMA_VERSION;
  preset: PresetId;
  members: Member[];
  showUnregistered: boolean;
  avatarSize: number;
  radius: number;
  gap: number;
  direction: Direction;
  wrap: boolean;
  align: Align;
  fontSize: number;
  textColor: string;
  outline: SizedColor;
  textShadow: SizedColor;
  nameBg: string;
  nameBgOpacity: number;
  nameShadow: SizedColor;
  shadow: boolean;
  hideNames: boolean;
  accent: string;
  anim: Animations;
  source: SourceOptions;
}

export type PreviewBg = 'checker' | 'dark' | 'light';
export type TabId = 'members' | 'look' | 'export';

/** 保存はするが、書き出しには含めない画面の状態 */
export interface UiState {
  tab: TabId;
  bg: PreviewBg;
  guests: number;
  /** 話している状態にするメンバーの key。guest は `guest:1` のような名前 */
  speaking: string[];
  onboarded: boolean;
}

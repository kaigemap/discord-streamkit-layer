import { LIMITS, ID_MAX, NAME_MAX } from './limits';
import { createDefaultSettings, createDefaultUi, newKey, MEMBER_COLORS } from './defaults';
import { clamp, sanitizeAvatar, sanitizeColor, sanitizeText } from './sanitize';
import type { Align, Direction, Member, PresetId, Settings, SizedColor, UiState } from './types';
import { SCHEMA_VERSION } from './types';

const PRESETS: readonly PresetId[] = ['default', 'circle', 'actor', 'portrait'];

type Obj = Record<string, unknown>;

function obj(value: unknown): Obj {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Obj) : {};
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function sized(value: unknown, limit: readonly [number, number], fallback: SizedColor): SizedColor {
  const o = obj(value);
  return { size: clamp(o.size, limit, fallback.size), color: sanitizeColor(o.color, fallback.color) };
}

/** ID は数字だけ。ただし下書き（空）は残す。数字以外が混じる値は空にする */
function memberId(value: unknown): string {
  if (typeof value !== 'string') return '';
  const v = value.trim().slice(0, ID_MAX);
  return /^\d+$/.test(v) ? v : '';
}

function normalizeMember(raw: unknown, index: number): Member {
  const o = obj(raw);
  return {
    key: typeof o.key === 'string' && /^[a-z0-9]{4,16}$/.test(o.key) ? o.key : newKey(),
    id: memberId(o.id),
    name: sanitizeText(o.name, NAME_MAX),
    color: sanitizeColor(o.color, MEMBER_COLORS[index % MEMBER_COLORS.length]),
    avatar: sanitizeAvatar(o.avatar),
    hidden: bool(o.hidden, false)
  };
}

/** 保存データ・設定ファイルなど、信頼できない値から Settings を作る */
export function normalizeSettings(raw: unknown): Settings {
  const d = createDefaultSettings();
  const o = obj(raw);
  const anim = obj(o.anim);
  const source = obj(o.source);
  const members = Array.isArray(o.members) ? o.members.slice(0, LIMITS.members[1]) : [];
  const seen = new Set<string>();

  return {
    version: SCHEMA_VERSION,
    preset: PRESETS.includes(o.preset as PresetId) ? (o.preset as PresetId) : d.preset,
    members: members.map(normalizeMember).filter(m => {
      if (seen.has(m.key)) return false;
      seen.add(m.key);
      return true;
    }),
    showUnregistered: bool(o.showUnregistered, d.showUnregistered),
    avatarSize: clamp(o.avatarSize, LIMITS.avatarSize, d.avatarSize),
    radius: clamp(o.radius, LIMITS.radius, d.radius),
    gap: clamp(o.gap, LIMITS.gap, d.gap),
    direction: (o.direction === 'row' || o.direction === 'column' ? o.direction : d.direction) as Direction,
    wrap: bool(o.wrap, d.wrap),
    align: (o.align === 'start' || o.align === 'center' || o.align === 'end' ? o.align : d.align) as Align,
    fontSize: clamp(o.fontSize, LIMITS.fontSize, d.fontSize),
    textColor: sanitizeColor(o.textColor, d.textColor),
    outline: sized(o.outline, LIMITS.outline, d.outline),
    textShadow: sized(o.textShadow, LIMITS.textShadow, d.textShadow),
    nameBg: sanitizeColor(o.nameBg, d.nameBg),
    nameBgOpacity: clamp(o.nameBgOpacity, LIMITS.nameBgOpacity, d.nameBgOpacity),
    nameShadow: sized(o.nameShadow, LIMITS.nameShadow, d.nameShadow),
    shadow: bool(o.shadow, d.shadow),
    hideNames: bool(o.hideNames, d.hideNames),
    accent: sanitizeColor(o.accent, d.accent),
    anim: {
      bounce: bool(anim.bounce, false),
      glow: bool(anim.glow, false),
      shake: bool(anim.shake, false)
    },
    source: {
      limitSpeaking: bool(source.limitSpeaking, false),
      smallAvatars: bool(source.smallAvatars, false),
      streamerFirst: bool(source.streamerFirst, false)
    }
  };
}

export function normalizeUi(raw: unknown): UiState {
  const d = createDefaultUi();
  const o = obj(raw);
  return {
    tab: o.tab === 'members' || o.tab === 'look' || o.tab === 'export' ? o.tab : d.tab,
    bg: o.bg === 'checker' || o.bg === 'dark' || o.bg === 'light' ? o.bg : d.bg,
    guests: clamp(o.guests, LIMITS.guests, d.guests),
    speaking: Array.isArray(o.speaking)
      ? o.speaking.filter((k): k is string => typeof k === 'string' && /^[a-z0-9:]{1,20}$/.test(k)).slice(0, 60)
      : [],
    onboarded: bool(o.onboarded, false)
  };
}

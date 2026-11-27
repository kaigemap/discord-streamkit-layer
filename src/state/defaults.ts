import { SCHEMA_VERSION, type Member, type PresetId, type Settings, type UiState } from './types';

export const MEMBER_COLORS = ['#57f287', '#5865f2', '#fee75c', '#eb459e', '#ed4245', '#3ba5ff', '#f0883e', '#a78bfa'];

export function newKey(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function createMember(id: string, index: number): Member {
  return { key: newKey(), id, name: '', color: MEMBER_COLORS[index % MEMBER_COLORS.length], avatar: '', hidden: false };
}

export interface PresetLook {
  avatarSize: number;
  fontSize: number;
  radius: number;
  gap: number;
  direction: 'row' | 'column';
  wrap: boolean;
  align: 'start' | 'center' | 'end';
  nameBgOpacity: number;
  shadow: boolean;
}

/** プリセットを選んだときに設定へ反映する値 */
export const PRESET_LOOKS: Record<PresetId, PresetLook> = {
  default: { avatarSize: 56, fontSize: 18, radius: 50, gap: 12, direction: 'column', wrap: false, align: 'start', nameBgOpacity: 90, shadow: false },
  circle: { avatarSize: 96, fontSize: 16, radius: 50, gap: 24, direction: 'row', wrap: true, align: 'start', nameBgOpacity: 0, shadow: false },
  actor: { avatarSize: 120, fontSize: 16, radius: 10, gap: 18, direction: 'row', wrap: true, align: 'start', nameBgOpacity: 92, shadow: true },
  portrait: { avatarSize: 150, fontSize: 16, radius: 0, gap: 8, direction: 'row', wrap: true, align: 'start', nameBgOpacity: 85, shadow: false }
};

export function createDefaultSettings(): Settings {
  return {
    version: SCHEMA_VERSION,
    preset: 'default',
    members: [],
    showUnregistered: true,
    ...PRESET_LOOKS.default,
    textColor: '#ffffff',
    outline: { size: 0, color: '#000000' },
    textShadow: { size: 0, color: '#000000' },
    nameBg: '#1e2124',
    nameShadow: { size: 0, color: '#000000' },
    hideNames: false,
    accent: '#57f287',
    anim: { bounce: false, glow: false, shake: false },
    source: { limitSpeaking: false, smallAvatars: false, streamerFirst: false }
  };
}

export function createDefaultUi(): UiState {
  return { tab: 'members', bg: 'checker', guests: 2, speaking: ['guest:1'], onboarded: false };
}

import type { Settings, UiState } from '../state/types';
import { USER_ID } from '../state/sanitize';
import { t } from '../i18n';
import { placeholderAvatar, type PreviewMember, type PreviewModel } from './frame';

export interface PreviewTarget {
  key: string;
  label: string;
}

/** プレビューに並べる対象（登録メンバーと、登録外のゲスト） */
export function previewTargets(s: Settings, ui: UiState): PreviewTarget[] {
  const seen = new Set<string>();
  const out: PreviewTarget[] = [];
  s.members.forEach(m => {
    if (!USER_ID.test(m.id) || seen.has(m.id)) return;
    seen.add(m.id);
    if (m.hidden) return;
    out.push({ key: m.key, label: m.name.trim() || t('memberLabel', out.length + 1) });
  });
  for (let i = 1; i <= ui.guests; i += 1) out.push({ key: `guest:${i}`, label: t('guestLabel', i) });
  return out;
}

export function buildPreviewModel(s: Settings, ui: UiState, css: string): PreviewModel {
  const cutout = s.preset === 'portrait';
  const speaking = new Set(ui.speaking);
  const seen = new Set<string>();
  const members: PreviewMember[] = [];

  s.members.forEach(m => {
    if (!USER_ID.test(m.id) || seen.has(m.id)) return;
    seen.add(m.id);
    members.push({
      key: m.key,
      userId: m.id,
      // StreamKit が返す Discord 上の名前。表示名の上書きは CSS が行う
      name: t('memberLabel', members.length + 1),
      avatar: placeholderAvatar(m.id, cutout),
      speaking: speaking.has(m.key),
      owner: false
    });
  });

  for (let i = 1; i <= ui.guests; i += 1) {
    members.push({
      key: `guest:${i}`,
      userId: `9000000000000000${String(i).padStart(3, '0')}`,
      name: t('guestLabel', i),
      avatar: placeholderAvatar(`guest${i}`, cutout),
      speaking: speaking.has(`guest:${i}`),
      owner: false
    });
  }

  // StreamKit は名前順に並べる。streamer_avatar_first では自分（先頭の登録メンバー）が先頭
  members.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  if (s.source.streamerFirst) {
    const first = members.find(m => !m.key.startsWith('guest:'));
    if (first) {
      first.owner = true;
      members.splice(members.indexOf(first), 1);
      members.unshift(first);
    }
  }

  return {
    css,
    members,
    smallAvatars: s.source.smallAvatars,
    hideNames: false,
    limitSpeaking: s.source.limitSpeaking
  };
}

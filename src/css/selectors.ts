// StreamKit の DOM（reference/streamkit/README.md）。固定クラスを優先し、
// 名前の span だけは固定クラスがないので、ハッシュ付きクラスの一部一致も併用する。
export const LIST = '.voice_states';
export const ITEM = '.voice_states .voice_state';
export const AVATAR = `${ITEM} .voice_avatar`;
export const USER = `${ITEM} .voice_username`;

export function nameOf(item = ITEM): string[] {
  return [`${item} .voice_username > span`, `${item} span[class*="Voice_name"]`];
}

export const NAME = nameOf();

export function rule(selectors: string | string[], declarations: string[]): string {
  const list = Array.isArray(selectors) ? selectors : [selectors];
  const body = declarations.filter(Boolean).map(d => `  ${d}`).join('\n');
  return `${list.join(',\n')} {\n${body}\n}`;
}

export function memberItem(userId: string): string {
  return `.voice_states .voice_state[data-userid="${userId}"]`;
}

export const SPEAKING = `${ITEM}.wrapper_speaking`;
export const SPEAKING_AVATAR = `${SPEAKING} .voice_avatar`;
export const SPEAKING_NAME = nameOf(SPEAKING);

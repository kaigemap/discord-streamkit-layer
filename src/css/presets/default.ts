import { AVATAR, ITEM, NAME, SPEAKING_AVATAR, SPEAKING_NAME, USER, rule } from '../selectors';
import { fs, type PresetModule } from './types';

/** 横並び: アバターの右に名前。標準の見た目を整えた版 */
export const defaultPreset: PresetModule = {
  display: 'flex',

  base({ s }) {
    const lift = s.shadow ? '0 3px 8px rgba(0, 0, 0, 0.45)' : '0 0 0 transparent';
    return [
      rule(ITEM, ['display: flex;', 'flex-direction: row;', 'align-items: center;', 'gap: calc(var(--pk-avatar-size) * 0.2);']),
      rule(AVATAR, [
        'flex: none;',
        'opacity: 0.55;',
        `box-shadow: 0 0 0 3px transparent, 0 0 0 transparent, ${lift};`,
        'transition: opacity 0.15s ease, box-shadow 0.15s ease;'
      ]),
      rule(USER, ['min-width: 0;']),
      rule(NAME, [
        'display: inline-block;',
        `max-width: ${fs(16)};`,
        'overflow: hidden;',
        'text-overflow: ellipsis;',
        'white-space: nowrap;',
        'vertical-align: middle;',
        `padding: ${fs(0.3)} ${fs(0.8)};`,
        `border-radius: ${fs(0.5)};`,
        'opacity: 0.7;',
        'transition: opacity 0.15s ease;'
      ])
    ].join('\n\n');
  },

  speaking({ s }) {
    const lift = s.shadow ? '0 3px 8px rgba(0, 0, 0, 0.45)' : '0 0 0 transparent';
    return [
      rule(SPEAKING_AVATAR, [
        'opacity: 1;',
        `box-shadow: 0 0 0 3px var(--pk-color), 0 0 16px var(--pk-color-soft), ${lift};`
      ]),
      rule(SPEAKING_NAME, ['opacity: 1;'])
    ].join('\n\n');
  }
};

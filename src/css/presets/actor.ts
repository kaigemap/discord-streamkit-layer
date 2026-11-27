import { AVATAR, ITEM, NAME, SPEAKING, SPEAKING_AVATAR, SPEAKING_NAME, USER, rule } from '../selectors';
import { fs, shadowOr, type PresetModule } from './types';

/** カード型: 正方形の写真に名前の帯。話している人の枠が光る */
export const actorPreset: PresetModule = {
  display: 'flex',

  base(ctx) {
    const { s } = ctx;
    const lift = s.shadow ? '0 8px 18px rgba(0, 0, 0, 0.45)' : '0 0 0 rgba(0, 0, 0, 0)';
    return [
      rule(ITEM, [
        'display: flex;',
        'flex-direction: column;',
        'width: var(--pk-avatar-size);',
        'overflow: hidden;',
        `border-radius: calc(var(--pk-avatar-size) * ${s.radius / 100});`,
        'background-color: var(--pk-name-bg);',
        `box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.14), 0 0 0 rgba(0, 0, 0, 0), ${lift};`,
        'transition: box-shadow 0.18s ease;'
      ]),
      rule(AVATAR, [
        'width: 100%;',
        'height: var(--pk-avatar-size);',
        'border-radius: 0;',
        'filter: grayscale(0.7) brightness(0.6);',
        'transition: filter 0.18s ease;'
      ]),
      rule(USER, ['width: 100%;']),
      rule(NAME, [
        'display: block;',
        'box-sizing: border-box;',
        'width: 100%;',
        'overflow: hidden;',
        'text-align: center;',
        'text-overflow: ellipsis;',
        'white-space: nowrap;',
        `padding: ${fs(0.5)} ${fs(0.5)};`,
        'border-radius: 0;',
        'background-color: transparent !important;',
        'opacity: 0.7;',
        'transition: opacity 0.18s ease;',
        shadowOr(ctx, '0 1px 3px rgba(0, 0, 0, 0.7)')
      ])
    ].join('\n\n');
  },

  speaking({ s }) {
    const lift = s.shadow ? '0 12px 24px rgba(0, 0, 0, 0.5)' : '0 0 0 rgba(0, 0, 0, 0)';
    return [
      rule(SPEAKING, ['box-shadow: 0 0 0 3px var(--pk-color), 0 0 24px var(--pk-color-soft), ' + lift + ';']),
      rule(SPEAKING_AVATAR, ['filter: none;']),
      rule(SPEAKING_NAME, ['opacity: 1;'])
    ].join('\n\n');
  }
};

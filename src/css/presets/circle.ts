import { AVATAR, ITEM, NAME, SPEAKING_AVATAR, SPEAKING_NAME, USER, rule } from '../selectors';
import { fs, shadowOr, type PresetModule } from './types';

/** 円形のアバターを並べ、名前は下に小さく。話している人だけ明るく光る */
export const circlePreset: PresetModule = {
  display: 'flex',

  base(ctx) {
    const lift = ctx.s.shadow ? '0 6px 14px rgba(0, 0, 0, 0.5)' : '0 0 0 transparent';
    return [
      rule(ITEM, [
        'display: flex;',
        'flex-direction: column;',
        'align-items: center;',
        `gap: ${fs(0.6)};`,
        'min-width: var(--pk-avatar-size);'
      ]),
      rule(AVATAR, [
        'filter: grayscale(0.5) brightness(0.55);',
        `box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.22), 0 0 0 10px rgba(255, 255, 255, 0), ${lift};`,
        'transition: filter 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;'
      ]),
      rule(USER, ['max-width: calc(var(--pk-avatar-size) * 1.6);']),
      rule(NAME, [
        'display: block;',
        'overflow: hidden;',
        'text-align: center;',
        'text-overflow: ellipsis;',
        'white-space: nowrap;',
        `padding: ${fs(0.25)} ${fs(0.75)};`,
        'border-radius: 999px;',
        'opacity: 0.7;',
        'transition: opacity 0.18s ease;',
        shadowOr(ctx, '0 1px 4px rgba(0, 0, 0, 0.9)')
      ])
    ].join('\n\n');
  },

  speaking(ctx) {
    const lift = ctx.s.shadow ? '0 6px 14px rgba(0, 0, 0, 0.5)' : '0 0 0 transparent';
    return [
      rule(SPEAKING_AVATAR, [
        'filter: none;',
        'transform: scale(1.06);',
        `box-shadow: 0 0 0 4px var(--pk-color), 0 0 0 10px var(--pk-color-soft), ${lift};`
      ]),
      rule(SPEAKING_NAME, ['opacity: 1;'])
    ].join('\n\n');
  }
};

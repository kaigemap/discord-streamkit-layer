import { AVATAR, ITEM, NAME, SPEAKING_AVATAR, SPEAKING_NAME, USER, rule } from '../selectors';
import { fs, shadowOr, type PresetModule } from './types';

/** 立ち絵: 縦長の透過 PNG を想定。名前の札を足元に重ね、話している人は色つきの光と札になる */
export const portraitPreset: PresetModule = {
  display: 'flex',

  base(ctx) {
    const drop = ctx.s.shadow ? 'drop-shadow(0 6px 8px rgba(0, 0, 0, 0.55))' : 'drop-shadow(0 0 0 transparent)';
    return [
      rule(ITEM, [
        'display: flex;',
        'flex-direction: column;',
        'align-items: center;',
        'width: var(--pk-avatar-size);'
      ]),
      rule(AVATAR, [
        'width: 100%;',
        'height: calc(var(--pk-avatar-size) * 1.5);',
        'object-fit: contain;',
        'object-position: center bottom;',
        'transform-origin: center bottom;',
        `filter: brightness(0.55) saturate(0.6) ${drop} drop-shadow(0 0 0 transparent);`,
        'transition: filter 0.2s ease, transform 0.2s ease;'
      ]),
      rule(USER, [
        'position: relative;',
        'z-index: 1;',
        'max-width: 100%;',
        `margin-top: ${fs(-2)};`
      ]),
      rule(NAME, [
        'display: block;',
        'overflow: hidden;',
        'text-align: center;',
        'text-overflow: ellipsis;',
        'white-space: nowrap;',
        `padding: ${fs(0.3)} ${fs(0.8)};`,
        `border-radius: ${fs(0.5)};`,
        'transition: background-color 0.2s ease;',
        shadowOr(ctx, '0 1px 2px rgba(0, 0, 0, 0.6)')
      ])
    ].join('\n\n');
  },

  speaking(ctx) {
    const drop = ctx.s.shadow ? 'drop-shadow(0 6px 8px rgba(0, 0, 0, 0.55))' : 'drop-shadow(0 0 0 transparent)';
    return [
      rule(SPEAKING_AVATAR, [
        `filter: brightness(1) saturate(1) ${drop} drop-shadow(0 0 14px var(--pk-color));`,
        'transform: translateY(-6px) scale(1.04);'
      ]),
      rule(SPEAKING_NAME, ['background-color: var(--pk-color) !important;'])
    ].join('\n\n');
  }
};

import { LIMITS } from '../state/limits';
import { PRESET_LOOKS } from '../state/defaults';
import type { PresetId } from '../state/types';
import { PRESET_IDS } from '../css/presets';
import { t } from '../i18n';
import type { AppContext } from './context';
import { colorRow, section, segmentRow, sliderColorRow, sliderRow, toggleRow } from './controls';
import { h } from './dom';

const PRESET_LABEL = {
  default: () => t('presetDefault'),
  circle: () => t('presetCircle'),
  actor: () => t('presetActor'),
  portrait: () => t('presetPortrait')
} satisfies Record<PresetId, () => string>;

function presetPicker(ctx: AppContext): HTMLElement {
  const { store } = ctx;
  const buttons = PRESET_IDS.map(id =>
    h('button', {
      type: 'button',
      class: 'preset-btn',
      'aria-pressed': String(store.settings.preset === id),
      onclick: () => {
        if (store.settings.preset === id) return;
        store.change(s => {
          s.preset = id;
          Object.assign(s, PRESET_LOOKS[id]);
        });
      }
    },
    h('span', { class: `glyph glyph-${id}`, 'aria-hidden': 'true' }, h('i', {}), h('b', {})),
    h('span', { class: 'preset-name' }, PRESET_LABEL[id]())
    )
  );
  return h('div', { class: 'preset-grid', role: 'group', 'aria-label': t('secPreset') }, ...buttons);
}

export function renderLookPanel(ctx: AppContext): HTMLElement {
  const { store } = ctx;
  const s = store.settings;

  return h('div', { class: 'panel-body' },
    section(t('secPreset'), presetPicker(ctx)),

    section(t('secAvatar'),
      sliderRow({ label: t('avatarSize'), min: LIMITS.avatarSize[0], max: LIMITS.avatarSize[1], value: s.avatarSize, unit: 'px', onInput: v => store.edit(x => (x.avatarSize = v)) }),
      sliderRow({ label: t('radius'), min: LIMITS.radius[0], max: LIMITS.radius[1], value: s.radius, unit: '%', onInput: v => store.edit(x => (x.radius = v)) }),
      toggleRow(t('shadow'), s.shadow, v => store.edit(x => (x.shadow = v)))
    ),

    section(t('secLayout'),
      segmentRow(t('direction'), [
        { value: 'row', icon: 'east', tip: t('directionRow') },
        { value: 'column', icon: 'south', tip: t('directionColumn') }
      ], s.direction, v => store.edit(x => (x.direction = v))),
      toggleRow(t('wrap'), s.wrap, v => store.edit(x => (x.wrap = v))),
      segmentRow(t('align'), [
        { value: 'start', icon: 'format_align_left', tip: t('alignStart') },
        { value: 'center', icon: 'format_align_center', tip: t('alignCenter') },
        { value: 'end', icon: 'format_align_right', tip: t('alignEnd') }
      ], s.align, v => store.edit(x => (x.align = v))),
      sliderRow({ label: t('gap'), min: LIMITS.gap[0], max: LIMITS.gap[1], value: s.gap, unit: 'px', onInput: v => store.edit(x => (x.gap = v)) })
    ),

    section(t('secName'),
      sliderRow({ label: t('fontSize'), min: LIMITS.fontSize[0], max: LIMITS.fontSize[1], value: s.fontSize, unit: 'px', onInput: v => store.edit(x => (x.fontSize = v)) }),
      colorRow(t('textColor'), s.textColor, v => store.edit(x => (x.textColor = v))),
      sliderColorRow({
        label: t('outline'), min: LIMITS.outline[0], max: LIMITS.outline[1], value: s.outline.size, unit: 'px',
        onInput: v => store.edit(x => (x.outline.size = v)),
        color: s.outline.color, colorLabel: t('outline'), onColor: v => store.edit(x => (x.outline.color = v))
      }),
      sliderColorRow({
        label: t('textShadow'), min: LIMITS.textShadow[0], max: LIMITS.textShadow[1], value: s.textShadow.size, unit: 'px',
        onInput: v => store.edit(x => (x.textShadow.size = v)),
        color: s.textShadow.color, colorLabel: t('textShadow'), onColor: v => store.edit(x => (x.textShadow.color = v))
      }),
      colorRow(t('nameBg'), s.nameBg, v => store.edit(x => (x.nameBg = v))),
      sliderRow({ label: t('nameBgOpacity'), min: LIMITS.nameBgOpacity[0], max: LIMITS.nameBgOpacity[1], value: s.nameBgOpacity, unit: '%', onInput: v => store.edit(x => (x.nameBgOpacity = v)) }),
      sliderColorRow({
        label: t('nameShadow'), min: LIMITS.nameShadow[0], max: LIMITS.nameShadow[1], value: s.nameShadow.size, unit: 'px',
        onInput: v => store.edit(x => (x.nameShadow.size = v)),
        color: s.nameShadow.color, colorLabel: t('nameShadow'), onColor: v => store.edit(x => (x.nameShadow.color = v))
      }),
      toggleRow(t('hideNames'), s.hideNames, v => store.edit(x => (x.hideNames = v)))
    ),

    section(t('secEffect'),
      colorRow(t('accent'), s.accent, v => store.edit(x => (x.accent = v))),
      toggleRow(t('animBounce'), s.anim.bounce, v => store.edit(x => (x.anim.bounce = v))),
      toggleRow(t('animGlow'), s.anim.glow, v => store.edit(x => (x.anim.glow = v))),
      toggleRow(t('animShake'), s.anim.shake, v => store.edit(x => (x.anim.shake = v)))
    ),

    section(t('secSource'),
      toggleRow(t('limitSpeaking'), s.source.limitSpeaking, v => store.edit(x => (x.source.limitSpeaking = v))),
      toggleRow(t('smallAvatars'), s.source.smallAvatars, v => store.edit(x => (x.source.smallAvatars = v))),
      toggleRow(t('streamerFirst'), s.source.streamerFirst, v => store.edit(x => (x.source.streamerFirst = v)))
    )
  );
}

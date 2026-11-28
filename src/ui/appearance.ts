import { LIMITS } from '../state/limits';
import { PRESET_LOOKS } from '../state/defaults';
import type { PresetId } from '../state/types';
import { PRESET_IDS } from '../css/presets';
import { t } from '../i18n';
import type { AppContext } from './context';
import { h } from './dom';
import type { IconName } from './icons.generated';
import { colorField, segmented, slider, switchRow, tiles } from './parts';

const PRESET_LABEL = {
  default: () => t('presetDefault'),
  circle: () => t('presetCircle'),
  actor: () => t('presetActor'),
  portrait: () => t('presetPortrait')
} satisfies Record<PresetId, () => string>;

function section(title: string, ...children: Node[]): HTMLElement {
  return h('section', { class: 'section' }, h('h2', { class: 'section-title' }, title), ...children);
}

/** 名前と、右に置く小さな切り替え（アイコンだけ）の行 */
function segmentRow<T extends string>(label: string, options: Array<{ value: T; icon: IconName; label: string }>, value: T, onChange: (v: T) => void): HTMLElement {
  return h('div', { class: 'row' }, h('span', { class: 'row-label' }, label), segmented({ options, value, onChange, label, iconOnly: true }).el);
}

export function renderLookPanel(ctx: AppContext): HTMLElement {
  const { store } = ctx;
  const s = store.settings;

  const presets = tiles(
    PRESET_IDS.map(id => ({
      value: id,
      label: PRESET_LABEL[id](),
      art: h('span', { class: `glyph glyph-${id}`, 'aria-hidden': 'true' }, h('i', {}), h('b', {}))
    })),
    s.preset,
    id => {
      if (store.settings.preset === id) return;
      store.change(x => {
        x.preset = id;
        Object.assign(x, PRESET_LOOKS[id]);
      });
    },
    t('secPreset')
  );

  return h(
    'div',
    { class: 'panel-body' },
    section(t('secPreset'), presets),

    section(
      t('secAvatar'),
      slider({ label: t('avatarSize'), min: LIMITS.avatarSize[0], max: LIMITS.avatarSize[1], value: s.avatarSize, unit: 'px', onInput: v => store.edit(x => (x.avatarSize = v)) }),
      slider({ label: t('radius'), min: LIMITS.radius[0], max: LIMITS.radius[1], value: s.radius, unit: '%', onInput: v => store.edit(x => (x.radius = v)) }),
      switchRow({ label: t('shadow'), checked: s.shadow, onChange: v => store.edit(x => (x.shadow = v)) })
    ),

    section(
      t('secLayout'),
      segmentRow(
        t('direction'),
        [
          { value: 'row', icon: 'east', label: t('directionRow') },
          { value: 'column', icon: 'south', label: t('directionColumn') }
        ],
        s.direction,
        v => store.edit(x => (x.direction = v))
      ),
      switchRow({ label: t('wrap'), checked: s.wrap, onChange: v => store.edit(x => (x.wrap = v)) }),
      segmentRow(
        t('align'),
        [
          { value: 'start', icon: 'format_align_left', label: t('alignStart') },
          { value: 'center', icon: 'format_align_center', label: t('alignCenter') },
          { value: 'end', icon: 'format_align_right', label: t('alignEnd') }
        ],
        s.align,
        v => store.edit(x => (x.align = v))
      ),
      slider({ label: t('gap'), min: LIMITS.gap[0], max: LIMITS.gap[1], value: s.gap, unit: 'px', onInput: v => store.edit(x => (x.gap = v)) })
    ),

    section(
      t('secName'),
      slider({ label: t('fontSize'), min: LIMITS.fontSize[0], max: LIMITS.fontSize[1], value: s.fontSize, unit: 'px', onInput: v => store.edit(x => (x.fontSize = v)) }),
      colorField({ label: t('textColor'), value: s.textColor, onInput: v => store.edit(x => (x.textColor = v)) }),
      slider({
        label: t('outline'), min: LIMITS.outline[0], max: LIMITS.outline[1], value: s.outline.size, unit: 'px',
        onInput: v => store.edit(x => (x.outline.size = v)),
        color: { value: s.outline.color, label: t('outline'), onInput: v => store.edit(x => (x.outline.color = v)) }
      }),
      slider({
        label: t('textShadow'), min: LIMITS.textShadow[0], max: LIMITS.textShadow[1], value: s.textShadow.size, unit: 'px',
        onInput: v => store.edit(x => (x.textShadow.size = v)),
        color: { value: s.textShadow.color, label: t('textShadow'), onInput: v => store.edit(x => (x.textShadow.color = v)) }
      }),
      colorField({ label: t('nameBg'), value: s.nameBg, onInput: v => store.edit(x => (x.nameBg = v)) }),
      slider({ label: t('nameBgOpacity'), min: LIMITS.nameBgOpacity[0], max: LIMITS.nameBgOpacity[1], value: s.nameBgOpacity, unit: '%', onInput: v => store.edit(x => (x.nameBgOpacity = v)) }),
      slider({
        label: t('nameShadow'), min: LIMITS.nameShadow[0], max: LIMITS.nameShadow[1], value: s.nameShadow.size, unit: 'px',
        onInput: v => store.edit(x => (x.nameShadow.size = v)),
        color: { value: s.nameShadow.color, label: t('nameShadow'), onInput: v => store.edit(x => (x.nameShadow.color = v)) }
      }),
      switchRow({ label: t('hideNames'), checked: s.hideNames, onChange: v => store.edit(x => (x.hideNames = v)) })
    ),

    section(
      t('secEffect'),
      colorField({ label: t('accent'), value: s.accent, onInput: v => store.edit(x => (x.accent = v)) }),
      switchRow({ label: t('animBounce'), checked: s.anim.bounce, onChange: v => store.edit(x => (x.anim.bounce = v)) }),
      switchRow({ label: t('animGlow'), checked: s.anim.glow, onChange: v => store.edit(x => (x.anim.glow = v)) }),
      switchRow({ label: t('animShake'), checked: s.anim.shake, onChange: v => store.edit(x => (x.anim.shake = v)) })
    ),

    section(
      t('secSource'),
      switchRow({ label: t('limitSpeaking'), checked: s.source.limitSpeaking, onChange: v => store.edit(x => (x.source.limitSpeaking = v)) }),
      switchRow({ label: t('smallAvatars'), checked: s.source.smallAvatars, onChange: v => store.edit(x => (x.source.smallAvatars = v)) }),
      switchRow({ label: t('streamerFirst'), checked: s.source.streamerFirst, onChange: v => store.edit(x => (x.source.streamerFirst = v)) })
    )
  );
}

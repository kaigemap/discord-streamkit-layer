import { LIMITS } from '../state/limits';
import type { PreviewBg } from '../state/types';
import { t } from '../i18n';
import { PreviewFrame } from '../preview/frame';
import { buildPreviewModel, previewTargets } from '../preview/model';
import type { AppContext } from './context';
import { h, icon } from './dom';
import { chip, iconButton, segmented, setChipPressed, type SegmentedPart } from './parts';

export class PreviewPane {
  /** プレビュー全体の枠（スマホでは、下の Dock の分を空ける） */
  readonly element: HTMLElement;
  /** Dock のシートが開くと縮める箱（ステージ） */
  readonly fit: HTMLElement;
  private frame: PreviewFrame;
  private stage: HTMLElement;
  private toolbar: HTMLElement;
  private empty: HTMLElement;
  private ctx: AppContext;
  private bg: SegmentedPart<PreviewBg> | null = null;
  /** プレビューの空いたところを押したとき（スマホで Dock のシートを閉じる） */
  onBackgroundTap: (() => void) | null = null;

  constructor(ctx: AppContext) {
    this.ctx = ctx;
    this.frame = new PreviewFrame(
      key => this.toggleSpeaking(key),
      () => this.onBackgroundTap?.()
    );
    this.empty = h('div', { class: 'preview-empty' }, t('previewEmpty'));
    this.stage = h('div', { class: 'stage' }, this.frame.iframe, this.empty);
    this.toolbar = h('div', { class: 'preview-toolbar' });
    this.fit = h('div', { class: 'pane-fit' }, this.stage);
    this.element = h('section', { class: 'visual' }, h('div', { class: 'pane-top' }, this.toolbar), this.fit);
    this.renderToolbar();
  }

  mounted(): void {
    this.frame.mounted();
  }

  private toggleSpeaking(key: string): void {
    this.ctx.store.setUi(u => {
      u.speaking = u.speaking.includes(key) ? u.speaking.filter(k => k !== key) : [...u.speaking, key];
    });
  }

  /** ツールバー（メンバーの増減・言語の変更で作り直す） */
  renderToolbar(): void {
    const { store } = this.ctx;
    const ui = store.ui;

    this.bg = segmented<PreviewBg>({
      options: [
        { value: 'checker', icon: 'grid_on', label: t('bgChecker') },
        { value: 'dark', icon: 'dark_mode', label: t('bgDark') },
        { value: 'light', icon: 'light_mode', label: t('bgLight') }
      ],
      value: ui.bg,
      onChange: v => store.setUi(u => (u.bg = v)),
      label: t('previewBg'),
      iconOnly: true
    });

    const chips = h('div', { class: 'chips', role: 'group', 'aria-label': t('speakingLabel') });
    for (const target of previewTargets(store.settings, ui)) {
      const el = chip(target.label, ui.speaking.includes(target.key), () => this.toggleSpeaking(target.key));
      el.dataset.key = target.key;
      chips.append(el);
    }

    const guests = h(
      'div',
      { class: 'stepper' },
      icon('group'),
      iconButton({
        icon: 'remove',
        label: t('guestsLess'),
        disabled: ui.guests <= LIMITS.guests[0],
        onClick: () => store.setUi(u => (u.guests = Math.max(LIMITS.guests[0], u.guests - 1)), 'structure')
      }),
      h('span', { class: 'stepper-n' }, String(ui.guests)),
      iconButton({
        icon: 'add',
        label: t('guestsMore'),
        disabled: ui.guests >= LIMITS.guests[1],
        onClick: () => store.setUi(u => (u.guests = Math.min(LIMITS.guests[1], u.guests + 1)), 'structure')
      })
    );

    this.toolbar.replaceChildren(this.bg.el, h('div', { class: 'toolbar-gap' }), guests, h('div', { class: 'speaking-group' }, icon('record_voice_over'), chips));
  }

  /** 設定が変わったときに、プレビューの絵とツールバーの状態を更新する */
  update(css: string): void {
    const { store } = this.ctx;
    this.stage.dataset.bg = store.ui.bg;
    const model = buildPreviewModel(store.settings, store.ui, css);
    this.frame.render(model);
    this.empty.hidden = model.members.length > 0;
    this.toolbar.querySelectorAll<HTMLElement>('.chip').forEach(el => setChipPressed(el, store.ui.speaking.includes(el.dataset.key ?? '')));
    this.bg?.set(store.ui.bg);
  }
}

import { LIMITS } from '../state/limits';
import type { PreviewBg } from '../state/types';
import { t } from '../i18n';
import { PreviewFrame } from '../preview/frame';
import { buildPreviewModel, previewTargets } from '../preview/model';
import type { AppContext } from './context';
import { segment } from './controls';
import { h, icon, iconButton } from './dom';

export class PreviewPane {
  readonly element: HTMLElement;
  private frame: PreviewFrame;
  private stage: HTMLElement;
  private toolbar: HTMLElement;
  private empty: HTMLElement;
  private ctx: AppContext;

  constructor(ctx: AppContext) {
    this.ctx = ctx;
    this.frame = new PreviewFrame(key => this.toggleSpeaking(key));
    this.empty = h('div', { class: 'preview-empty' }, t('previewEmpty'));
    this.stage = h('div', { class: 'stage' }, this.frame.iframe, this.empty);
    this.toolbar = h('div', { class: 'preview-toolbar' });
    this.element = h('section', { class: 'preview-pane' }, this.toolbar, this.stage);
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

    const bg = segment<PreviewBg>(
      [
        { value: 'checker', icon: 'grid_on', tip: t('bgChecker') },
        { value: 'dark', icon: 'dark_mode', tip: t('bgDark') },
        { value: 'light', icon: 'light_mode', tip: t('bgLight') }
      ],
      ui.bg,
      v => store.setUi(u => (u.bg = v)),
      t('previewBg')
    );

    const chips = h('div', { class: 'chips', role: 'group', 'aria-label': t('speakingLabel') });
    for (const target of previewTargets(store.settings, ui)) {
      chips.append(
        h('button', {
          type: 'button',
          class: 'chip',
          'data-key': target.key,
          'aria-pressed': String(ui.speaking.includes(target.key)),
          onclick: () => this.toggleSpeaking(target.key)
        }, h('span', { class: 'chip-text' }, target.label))
      );
    }

    const guests = h('div', { class: 'stepper' },
      icon('group'),
      iconButton('remove', {
        tip: t('guestsLess'),
        tipPos: 'end',
        disabled: ui.guests <= LIMITS.guests[0],
        onClick: () => {
          store.setUi(u => (u.guests = Math.max(LIMITS.guests[0], u.guests - 1)), 'structure');
        }
      }),
      h('span', { class: 'stepper-n' }, String(ui.guests)),
      iconButton('add', {
        tip: t('guestsMore'),
        tipPos: 'end',
        disabled: ui.guests >= LIMITS.guests[1],
        onClick: () => {
          store.setUi(u => (u.guests = Math.min(LIMITS.guests[1], u.guests + 1)), 'structure');
        }
      })
    );

    this.toolbar.replaceChildren(
      bg,
      h('div', { class: 'speaking-group' }, icon('record_voice_over'), chips),
      guests
    );
  }

  /** 設定が変わったときに、プレビューの絵とツールバーの状態を更新する */
  update(css: string): void {
    const { store } = this.ctx;
    this.stage.dataset.bg = store.ui.bg;
    const model = buildPreviewModel(store.settings, store.ui, css);
    this.frame.render(model);
    this.empty.hidden = model.members.length > 0;
    this.toolbar.querySelectorAll<HTMLElement>('.chip').forEach(chip => {
      chip.setAttribute('aria-pressed', String(store.ui.speaking.includes(chip.dataset.key ?? '')));
    });
    this.toolbar.querySelectorAll<HTMLElement>('.seg-btn').forEach((btn, i) => {
      btn.setAttribute('aria-pressed', String(['checker', 'dark', 'light'][i] === store.ui.bg));
    });
  }
}

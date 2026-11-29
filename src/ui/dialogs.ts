import { parseStreamKitUrl } from '../state/streamkit-url';
import type { Store } from '../state/store';
import { t, tList } from '../i18n';
import { THEME_CHOICES, loadTheme, saveTheme, type ThemeChoice } from '../theme';
import { h, icon } from './dom';
import { button, field, openSheet, segmented, showToast } from './parts';

export function openHelp(): void {
  openSheet({
    title: t('helpTitle'),
    body: [
      h('ol', { class: 'steps' }, ...tList('helpSteps').map(s => h('li', {}, s))),
      h('ul', { class: 'notes' }, ...tList('helpNotes').map(s => h('li', {}, s)))
    ]
  });
}

/** 明るい表示・暗い表示 */
export function openSettings(): void {
  const themeLabel: Record<ThemeChoice, string> = { system: t('themeSystem'), light: t('themeLight'), dark: t('themeDark') };
  const theme = segmented<ThemeChoice>({
    label: t('theme'),
    value: loadTheme(),
    options: THEME_CHOICES.map(c => ({ value: c, label: themeLabel[c] })),
    onChange: saveTheme
  });
  openSheet({
    title: t('settings'),
    body: [h('div', { class: 'setting' }, h('div', { class: 'setting-name' }, icon('contrast'), h('span', {}, t('theme'))), theme.el)]
  });
}

export function openUrlDialog(store: Store, onDone: () => void): void {
  const input = field({
    label: t('urlTitle'),
    placeholder: t('urlPlaceholder'),
    icon: 'link',
    type: 'url',
    inputMode: 'url',
    name: 'search-streamkit-url',
    onInput: () => input.setError(false),
    onEnter: () => apply()
  });
  const finish = () => {
    store.setUi(u => (u.onboarded = true));
    sheet.close();
    onDone();
  };
  const apply = () => {
    const result = parseStreamKitUrl(input.input.value);
    if (!result.ok) {
      input.setError(true);
      showToast(t(result.reason === 'notStreamKit' ? 'errUrlNotStreamKit' : 'errUrlInvalid'), { tone: 'error' });
      return;
    }
    if (result.found === 0) {
      showToast(t('urlNoParams'), { tone: 'error' });
      return;
    }
    store.change(s => result.apply(s));
    showToast(t('urlApplied', result.found));
    finish();
  };
  const sheet = openSheet({
    title: t('urlTitle'),
    body: [input.el],
    actions: [button({ label: t('urlSkip'), variant: 'text', onClick: finish }), button({ label: t('urlRead'), onClick: apply })],
    focus: () => input.input,
    onClose: () => {
      if (!store.ui.onboarded) store.setUi(u => (u.onboarded = true));
    }
  });
}

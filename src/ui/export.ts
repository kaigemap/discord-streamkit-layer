import { normalizeSettings } from '../state/normalize';
import { t } from '../i18n';
import type { AppContext } from './context';
import { h, icon } from './dom';
import { dateStamp, downloadBlob, readTextFile } from './files';
import { showToast } from './toast';

export interface ExportPanel {
  element: HTMLElement;
  /** 値の変更でコードの表示だけを更新する */
  update(css: string): void;
}

function button(label: string, name: Parameters<typeof icon>[0], onClick: () => void): HTMLButtonElement {
  return h('button', { type: 'button', class: 'btn', onclick: onClick }, icon(name), h('span', {}, label));
}

export function renderExportPanel(ctx: AppContext): ExportPanel {
  const { store } = ctx;
  const code = h('code', {});
  const stats = h('span', { class: 'code-stats' });
  const pre = h('pre', { class: 'code', tabindex: '0' }, code);

  const update = (css: string) => {
    code.textContent = css;
    stats.textContent = t('cssStats', css.split('\n').length - 1, css.length);
  };
  update(ctx.currentCss());

  const fileInput = h('input', { type: 'file', accept: '.json,application/json', class: 'visually-hidden', tabindex: '-1' });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    try {
      const text = await readTextFile(file);
      const data = JSON.parse(text) as { settings?: unknown };
      store.replace(normalizeSettings(data && typeof data === 'object' && 'settings' in data ? data.settings : data));
      showToast(t('loaded'));
    } catch (err) {
      showToast(t((err as Error).message === 'tooBig' ? 'errFileTooBig' : 'errFileInvalid'));
    }
  });

  const actions = h('div', { class: 'action-grid' },
    button(t('downloadCss'), 'download', () => downloadBlob(ctx.currentCss(), `discordpyoko-${dateStamp()}.css`)),
    button(t('saveJson'), 'save', () =>
      downloadBlob(JSON.stringify({ app: 'DiscordPyoko', settings: store.settings }, null, 2), `discordpyoko-${dateStamp()}.json`)
    ),
    button(t('loadJson'), 'folder_open', () => fileInput.click()),
    button(t('importUrl'), 'link', () => ctx.openUrlDialog()),
    button(t('reset'), 'restart_alt', () => ctx.confirmReset()),
    import.meta.env.VITE_OFFLINE
      ? null
      : h('a', { class: 'btn', href: './discordpyoko-offline.zip', download: 'discordpyoko-offline.zip' }, icon('upload_file'), h('span', {}, t('offlineDownload')))
  );

  const element = h('div', { class: 'panel-body' },
    actions,
    h('div', { class: 'code-head' }, h('span', { class: 'section-title' }, t('cssOutput')), stats),
    pre,
    fileInput
  );
  return { element, update };
}

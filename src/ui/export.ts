import { normalizeSettings } from '../state/normalize';
import { t } from '../i18n';
import type { AppContext } from './context';
import { h } from './dom';
import { dateStamp, downloadBlob, readTextFile } from './files';
import { button, buttonLink, filePicker, showToast } from './parts';

export interface ExportPanel {
  element: HTMLElement;
  /** 値の変更でコードの表示だけを更新する */
  update(css: string): void;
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

  const picker = filePicker('.json,application/json', async file => {
    try {
      const text = await readTextFile(file);
      const data = JSON.parse(text) as { settings?: unknown };
      store.replace(normalizeSettings(data && typeof data === 'object' && 'settings' in data ? data.settings : data));
      showToast(t('loaded'));
    } catch (err) {
      showToast(t((err as Error).message === 'tooBig' ? 'errFileTooBig' : 'errFileInvalid'), { tone: 'error' });
    }
  });

  const actions = h(
    'div',
    { class: 'action-grid' },
    button({ label: t('downloadCss'), icon: 'download', variant: 'tonal', onClick: () => downloadBlob(ctx.currentCss(), `discordpyoko-${dateStamp()}.css`) }),
    button({
      label: t('saveJson'),
      icon: 'save',
      variant: 'tonal',
      onClick: () => downloadBlob(JSON.stringify({ app: 'DiscordPyoko', settings: store.settings }, null, 2), `discordpyoko-${dateStamp()}.json`)
    }),
    button({ label: t('loadJson'), icon: 'folder_open', variant: 'tonal', onClick: picker.open }),
    button({ label: t('importUrl'), icon: 'link', variant: 'tonal', onClick: () => ctx.openUrlDialog() }),
    button({ label: t('reset'), icon: 'restart_alt', variant: 'tonal', onClick: () => ctx.reset() }),
    import.meta.env.VITE_OFFLINE
      ? null
      : buttonLink({ label: t('offlineDownload'), icon: 'upload_file', variant: 'tonal', href: './discordpyoko-offline.zip', download: 'discordpyoko-offline.zip' })
  );

  const element = h('div', { class: 'panel-body' }, actions, h('div', { class: 'code-head' }, h('h2', { class: 'section-title' }, t('cssOutput')), stats), pre, picker.el);
  return { element, update };
}

import { generateCss } from '../css/generate';
import { createDefaultSettings } from '../state/defaults';
import { Store } from '../state/store';
import type { TabId } from '../state/types';
import { LANG_NAMES, LANG_SHORT, getLang, setLang, t, type Lang } from '../i18n';
import { renderLookPanel } from './appearance';
import type { AppContext } from './context';
import { segment } from './controls';
import { openConfirm, openHelp, openUrlDialog } from './dialogs';
import { h, icon, iconButton } from './dom';
import { renderExportPanel, type ExportPanel } from './export';
import { renderMembersPanel } from './members';
import { PreviewPane } from './preview-pane';
import { showToast } from './toast';

const TABS: Array<{ id: TabId; icon: Parameters<typeof icon>[0]; label: () => string }> = [
  { id: 'members', icon: 'group', label: () => t('tabMembers') },
  { id: 'look', icon: 'tune', label: () => t('tabLook') },
  { id: 'export', icon: 'code', label: () => t('tabExport') }
];

async function writeClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    /* 権限がない環境（file:// など）では、選択してコピーする方法に切り替える */
  }
  const area = h('textarea', { class: 'visually-hidden', 'aria-hidden': 'true', tabindex: '-1' });
  area.value = text;
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  if (!ok) throw new Error('copy failed');
}

export function startApp(root: HTMLElement): void {
  const store = new Store();
  let css = generateCss(store.settings);
  let exportPanel: ExportPanel | null = null;

  const ctx: AppContext = {
    store,
    currentCss: () => css,
    async copyCss() {
      try {
        await writeClipboard(css);
        showToast(t('copied'));
      } catch {
        showToast(t('copyFailed'));
      }
    },
    openUrlDialog: () => openUrlDialog(store, () => undefined),
    confirmReset: () =>
      openConfirm(t('resetTitle'), t('resetBody'), t('reset'), () => {
        store.replace(createDefaultSettings());
        showToast(t('resetDone'), { label: t('undo'), onClick: () => store.undo() });
      })
  };

  const preview = new PreviewPane(ctx);
  const topbar = h('header', { class: 'topbar' });
  const tabs = h('div', { class: 'tabs', role: 'tablist' });
  const panel = h('div', { class: 'panel', 'data-scroll': '', role: 'tabpanel' });
  const editor = h('section', { class: 'editor' }, tabs, panel);
  const workspace = h('div', { class: 'workspace' }, editor, preview.element);
  root.replaceChildren(topbar, workspace);
  preview.mounted();

  let undoBtn: HTMLButtonElement;
  let redoBtn: HTMLButtonElement;

  function renderTopbar(): void {
    undoBtn = iconButton('undo', { tip: t('undo'), tipPos: 'center', onClick: () => store.undo() });
    redoBtn = iconButton('redo', { tip: t('redo'), tipPos: 'center', onClick: () => store.redo() });
    const lang = segment<Lang>(
      [
        { value: 'ja', label: LANG_NAMES.ja, short: LANG_SHORT.ja },
        { value: 'en', label: LANG_NAMES.en, short: LANG_SHORT.en }
      ],
      getLang(),
      v => {
        setLang(v);
        renderAll();
      },
      t('language')
    );
    lang.classList.add('lang');
    topbar.replaceChildren(
      h('h1', { class: 'brand' }, t('appName')),
      h('div', { class: 'topbar-spacer' }),
      iconButton('link', { tip: t('importUrl'), tipPos: 'center', onClick: () => ctx.openUrlDialog() }),
      undoBtn,
      redoBtn,
      iconButton('help', { tip: t('help'), tipPos: 'center', onClick: () => openHelp() }),
      lang,
      h('button', { type: 'button', class: 'btn btn-primary copy-btn', onclick: () => void ctx.copyCss() }, icon('content_copy'), h('span', {}, t('copyCss')))
    );
    updateHistoryButtons();
  }

  function updateHistoryButtons(): void {
    undoBtn.disabled = !store.canUndo;
    redoBtn.disabled = !store.canRedo;
  }

  function renderTabs(): void {
    tabs.replaceChildren(
      ...TABS.map(tab =>
        h('button', {
          type: 'button',
          class: 'tab',
          role: 'tab',
          'aria-selected': String(store.ui.tab === tab.id),
          onclick: () => store.setUi(u => (u.tab = tab.id), 'structure')
        }, icon(tab.icon), h('span', {}, tab.label()))
      )
    );
  }

  function renderPanel(): void {
    const scrollTop = panel.scrollTop;
    exportPanel = null;
    let content: HTMLElement;
    if (store.ui.tab === 'members') content = renderMembersPanel(ctx);
    else if (store.ui.tab === 'look') content = renderLookPanel(ctx);
    else {
      exportPanel = renderExportPanel(ctx);
      content = exportPanel.element;
    }
    panel.replaceChildren(content);
    panel.scrollTop = scrollTop;
  }

  function renderAll(): void {
    renderTopbar();
    renderTabs();
    renderPanel();
    preview.renderToolbar();
    preview.update(css);
  }

  store.subscribe(kind => {
    css = generateCss(store.settings);
    if (kind === 'structure') {
      renderTabs();
      renderPanel();
      preview.renderToolbar();
    }
    preview.update(css);
    exportPanel?.update(css);
    updateHistoryButtons();
  });

  document.addEventListener('keydown', e => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'TEXTAREA' || (target.tagName === 'INPUT' && ['text', 'url', 'number'].includes((target as HTMLInputElement).type)))) return;
    const key = e.key.toLowerCase();
    if (key === 'z' && !e.shiftKey) {
      e.preventDefault();
      store.undo();
    } else if ((key === 'z' && e.shiftKey) || key === 'y') {
      e.preventDefault();
      store.redo();
    }
  });
  window.addEventListener('pagehide', () => store.saveNow());

  renderAll();
  if (!store.ui.onboarded) ctx.openUrlDialog();
}

import { generateCss } from '../css/generate';
import { createDefaultSettings } from '../state/defaults';
import { Store } from '../state/store';
import type { TabId } from '../state/types';
import { LANG_NAMES, LANG_SHORT, getLang, setLang, t, type Lang } from '../i18n';
import { applyTheme, followSystemTheme } from '../theme';
import { renderLookPanel } from './appearance';
import type { AppContext } from './context';
import { openHelp, openSettings, openUrlDialog } from './dialogs';
import { h } from './dom';
import { renderExportPanel, type ExportPanel } from './export';
import { downloadSettings } from './files';
import type { IconName } from './icons.generated';
import { renderMembersPanel, resetMembersView, takeMembersScroll } from './members';
import { createMoveNotice } from './move-notice';
import { button, dock, iconButton, playSwap, showToast, tabs, type DockPart, type TabsPart } from './parts';
import { PreviewPane } from './preview-pane';

const TABS: Array<{ id: TabId; icon: IconName; label: () => string }> = [
  { id: 'members', icon: 'group', label: () => t('tabMembers') },
  { id: 'look', icon: 'tune', label: () => t('tabLook') },
  { id: 'export', icon: 'code', label: () => t('tabExport') }
];

/** この幅（px）以上は、左に編集パネル・右にプレビュー。それより狭いときは Dock */
const WIDE = 900;

async function writeClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    /* 権限がない環境（file:// など）では、選択してコピーする方法に切り替える */
  }
  const area = h('textarea', { class: 'visually-hidden', 'aria-hidden': 'true', tabindex: '-1' }); // parts-ok: コピー用の画面に出さない領域
  area.value = text;
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  if (!ok) throw new Error('copy failed');
}

export function startApp(root: HTMLElement): void {
  applyTheme();
  followSystemTheme();
  const store = new Store();
  let css = generateCss(store.settings);
  let exportPanel: ExportPanel | null = null;
  const wide = matchMedia(`(min-width: ${WIDE}px)`);

  const ctx: AppContext = {
    store,
    currentCss: () => css,
    async copyCss() {
      try {
        await writeClipboard(css);
        showToast(t('copied'));
      } catch {
        showToast(t('copyFailed'), { tone: 'error' });
      }
    },
    openUrlDialog: () => openUrlDialog(store, () => undefined),
    reset() {
      store.replace(createDefaultSettings());
      showToast(t('resetDone'), { action: { label: t('undo'), run: () => store.undo() } });
    },
    rerender: () => renderAll()
  };

  const preview = new PreviewPane(ctx);
  const appbarActions = h('div', { class: 'appbar-actions' });
  const appbar = h('header', { class: 'appbar' }, h('div', { class: 'appbar-inner' }, h('h1', { class: 'appbar-title brand' }, t('appName')), appbarActions));
  const panel = h('div', { class: 'panel', 'data-scroll': '', role: 'tabpanel' });
  const editor = h('section', { class: 'editor' });
  const workspace = h('div', { class: 'workspace' }, editor, preview.element);

  const dockItems = () => TABS.map(tab => ({ id: tab.id, icon: tab.icon, label: tab.label() }));
  const bottomDock: DockPart<TabId> = dock<TabId>({
    items: dockItems(),
    label: t('dockLabel'),
    active: store.ui.tab,
    onSelect: id => store.setUi(u => (u.tab = id), 'structure'),
    fit: preview.fit,
    visual: preview.element
  });
  preview.onBackgroundTap = () => bottomDock.close();
  const moveNotice = createMoveNotice(() => downloadSettings(store.settings));
  root.replaceChildren(appbar, ...(moveNotice ? [moveNotice.element] : []), workspace, bottomDock.bar, bottomDock.drawer);
  preview.mounted();

  let tabsPart: TabsPart<TabId>;
  let undoBtn: HTMLButtonElement;
  let redoBtn: HTMLButtonElement;
  let langBtn: HTMLButtonElement;
  let shownTab: TabId | null = null;

  /** 広いときは左の編集パネル、狭いときは Dock のシートの中に、同じパネルを置く */
  function place(): void {
    const isWide = wide.matches;
    bottomDock.setEnabled(!isWide);
    preview.element.classList.toggle('no-dock', isWide);
    if (isWide) editor.append(panel);
    else bottomDock.body.append(panel);
  }
  const scroller = (): HTMLElement => (wide.matches ? panel : bottomDock.body);

  function renderTopbar(): void {
    undoBtn = iconButton({ icon: 'undo', label: t('undo'), tipAlign: 'start', onClick: () => store.undo() });
    redoBtn = iconButton({ icon: 'redo', label: t('redo'), tipAlign: 'center', onClick: () => store.redo() });
    const next: Lang = getLang() === 'ja' ? 'en' : 'ja';
    langBtn = iconButton({
      text: LANG_SHORT[getLang()],
      label: `${t('language')}: ${LANG_NAMES[next]}`,
      tipAlign: 'center',
      className: 'lang-btn',
      onClick: () => {
        setLang(next);
        ctx.rerender();
        langBtn.focus({ preventScroll: true });
      }
    });
    appbarActions.replaceChildren(
      undoBtn,
      redoBtn,
      langBtn,
      iconButton({ icon: 'link', label: t('importUrl'), tipAlign: 'center', onClick: () => ctx.openUrlDialog() }),
      iconButton({ icon: 'help', label: t('help'), tipAlign: 'center', onClick: () => openHelp() }),
      iconButton({ icon: 'settings', label: t('settings'), tipAlign: 'center', onClick: () => openSettings() }),
      button({ label: t('copyCss'), icon: 'content_copy', className: 'copy-btn', onClick: () => void ctx.copyCss() })
    );
    updateHistoryButtons();
  }

  function updateHistoryButtons(): void {
    undoBtn.disabled = !store.canUndo;
    redoBtn.disabled = !store.canRedo;
  }

  function renderTabs(): void {
    tabsPart = tabs<TabId>({
      options: TABS.map(tab => ({ value: tab.id, label: tab.label() })),
      value: store.ui.tab,
      onChange: id => store.setUi(u => (u.tab = id), 'structure'),
      label: t('dockLabel')
    });
    editor.replaceChildren(tabsPart.el, panel);
    bottomDock.setItems(dockItems());
    place();
  }

  function renderPanel(): void {
    const box = scroller();
    const scrollTop = box.scrollTop;
    exportPanel = null;
    let content: HTMLElement;
    if (shownTab === 'members' && store.ui.tab !== 'members') resetMembersView(); // 次にメンバーを開いたときは、一覧から
    if (store.ui.tab === 'members') content = renderMembersPanel(ctx);
    else if (store.ui.tab === 'look') content = renderLookPanel(ctx);
    else {
      exportPanel = renderExportPanel(ctx);
      content = exportPanel.element;
    }
    panel.replaceChildren(content);
    panel.setAttribute('aria-label', TABS.find(x => x.id === store.ui.tab)?.label() ?? '');
    if (shownTab !== null && shownTab !== store.ui.tab) {
      // 種類が変わるときは、ふわっと出し、先頭から見せる
      if (wide.matches) playSwap(panel);
      box.scrollTop = 0;
    } else {
      box.scrollTop = scrollTop;
    }
    const membersScroll = store.ui.tab === 'members' ? takeMembersScroll() : null;
    if (membersScroll !== null) box.scrollTop = membersScroll; // 一覧 ⇄ 詳細: 一覧は元の位置、詳細は先頭
    shownTab = store.ui.tab;
    tabsPart.set(store.ui.tab);
    bottomDock.setActive(store.ui.tab);
  }

  function renderAll(): void {
    renderTopbar();
    moveNotice?.render();
    renderTabs();
    renderPanel();
    preview.renderToolbar();
    preview.update(css);
  }

  store.subscribe(kind => {
    css = generateCss(store.settings);
    if (kind === 'structure') {
      renderPanel();
      preview.renderToolbar();
    }
    preview.update(css);
    exportPanel?.update(css);
    updateHistoryButtons();
  });
  wide.addEventListener('change', place);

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

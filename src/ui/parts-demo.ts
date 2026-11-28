// 部品の見本ページ（?parts）。サンプルのデータと、最悪のデータ（長い名前・空・大量）の両方で、明暗・狭い幅の見た目を確かめる。
import { t } from '../i18n';
import { h, icon } from './dom';
import {
  button,
  buttonLink,
  chip,
  colorField,
  field,
  iconButton,
  menu,
  openSheet,
  playSwap,
  segmented,
  showToast,
  slider,
  switchRow,
  tabs,
  tiles
} from './parts';

type Kind = 'sample' | 'worst';

const LONG = 'とても長い名前のメンバーさんとても長い名前のメンバーさんとても長い名前のメンバーさん';
const UNBREAKABLE = 'verylongunbreakablestringverylongunbreakablestringverylongunbreakablestring';
const names: Record<Kind, string[]> = {
  sample: ['ぴょこ', 'Kaige', 'Alice'],
  worst: [LONG, UNBREAKABLE, '', 'あ', '😀😀😀', ...Array.from({ length: 30 }, (_, i) => `member ${i + 1}`)]
};

function section(title: string, ...children: Node[]): HTMLElement {
  return h('section', { class: 'section demo-section' }, h('h2', { class: 'section-title' }, title), ...children);
}

export function startPartsDemo(root: HTMLElement): void {
  let kind: Kind = 'sample';
  const content = h('div', { class: 'demo-body' });
  const kindSwitch = segmented<Kind>({
    label: t('demoData'),
    value: kind,
    options: [
      { value: 'sample', label: t('demoSample') },
      { value: 'worst', label: t('demoWorst') }
    ],
    onChange: v => {
      kind = v;
      render();
      playSwap(content);
    }
  });
  root.replaceChildren(
    h('header', { class: 'appbar' }, h('div', { class: 'appbar-inner' }, h('h1', { class: 'appbar-title' }, t('partsTitle')))),
    h('main', { class: 'demo' }, kindSwitch.el, content)
  );

  function render(): void {
    const list = names[kind];
    const sheetBody = () => [h('p', {}, list[0] || t('membersEmpty')), field({ label: t('namePlaceholder'), value: list[0] }).el, ...(kind === 'worst' ? list.slice(0, 12).map(n => h('p', {}, n || '-')) : [])];

    content.replaceChildren(
      section(
        t('demoSecButtons'),
        h(
          'div',
          { class: 'demo-row' },
          button({ label: list[0] || t('add'), icon: 'add' }),
          button({ label: list[1] || t('add'), variant: 'tonal', icon: 'download' }),
          button({ label: list[0] || t('add'), variant: 'text' }),
          button({ label: t('remove'), variant: 'danger', icon: 'delete' }),
          button({ label: t('add'), disabled: true }),
          button({ label: t('copyCss'), icon: 'content_copy', iconOnly: true }),
          buttonLink({ label: t('offlineDownload'), icon: 'upload_file', variant: 'tonal', href: '#' }),
          iconButton({ icon: 'undo', label: t('undo') }),
          iconButton({ icon: 'delete', label: t('remove'), danger: true }),
          iconButton({ icon: 'redo', label: t('redo'), disabled: true })
        )
      ),
      section(
        t('demoSecFields'),
        h(
          'div',
          { class: 'demo-stack' },
          field({ label: t('namePlaceholder'), value: kind === 'worst' ? LONG : '', icon: 'person_add' }).el,
          (() => {
            const f = field({ label: t('idPlaceholder'), value: '123' });
            f.setError(true);
            return f.el;
          })(),
          switchRow({ label: kind === 'worst' ? LONG : t('shadow'), checked: true, onChange: () => undefined }),
          switchRow({ label: t('wrap'), checked: false, onChange: () => undefined }),
          // parts-ok: 色の入力欄に渡す見本のデータ
          slider({ label: kind === 'worst' ? LONG : t('avatarSize'), min: 0, max: 100, value: 40, unit: 'px', onInput: () => undefined, color: { value: '#5865f2', label: t('outline'), onInput: () => undefined } }),
          // parts-ok: 色の入力欄に渡す見本のデータ
          colorField({ label: kind === 'worst' ? LONG : t('textColor'), value: '#57f287', onInput: () => undefined })
        )
      ),
      section(
        t('demoSecChoice'),
        h(
          'div',
          { class: 'demo-stack' },
          segmented({ label: t('language'), value: 'a', options: list.slice(0, 3).map((n, i) => ({ value: String.fromCharCode(97 + i), label: n || '-' })), onChange: () => undefined }).el,
          tabs({ label: t('dockLabel'), value: 'a', options: list.slice(0, kind === 'worst' ? 6 : 3).map((n, i) => ({ value: String.fromCharCode(97 + i), label: n || '-' })), onChange: () => undefined }).el,
          h('div', { class: 'chips' }, ...list.slice(0, 8).map((n, i) => chip(n || '-', i === 1, () => undefined))),
          tiles(
            (['default', 'circle', 'actor', 'portrait'] as const).map(id => ({
              value: id,
              label: kind === 'worst' ? LONG : id,
              art: h('span', { class: `glyph glyph-${id}`, 'aria-hidden': 'true' }, h('i', {}), h('b', {}))
            })),
            'default',
            () => undefined,
            t('secPreset')
          )
        )
      ),
      section(
        t('demoSecList'),
        h(
          'ul',
          { class: 'members' },
          ...list.map(n => h('li', { class: 'member' }, h('div', { class: 'member-main' }, field({ label: t('namePlaceholder'), value: n }).el)))
        ),
        h('div', { class: 'empty' }, icon('group'), h('p', {}, t('membersEmpty')))
      ),
      section(
        t('demoSecLayers'),
        h(
          'div',
          { class: 'demo-row' },
          button({ label: t('demoOpen'), variant: 'tonal', onClick: () => openSheet({ title: list[0] || t('settings'), body: sheetBody(), actions: [button({ label: t('add') })] }) }),
          menu({ label: t('more'), items: () => [{ label: list[0] || t('add'), icon: 'link', onSelect: () => undefined }, { label: t('remove'), icon: 'delete', danger: true, onSelect: () => undefined }] }),
          button({ label: t('demoNotice'), variant: 'tonal', onClick: () => showToast(list[0] || t('copied')) }),
          button({ label: t('demoUndo'), variant: 'tonal', onClick: () => showToast(list[1] || t('deleted'), { action: { label: t('undo'), run: () => undefined } }) }),
          button({ label: t('demoError'), variant: 'tonal', onClick: () => showToast(list[0] || t('copyFailed'), { tone: 'error' }) })
        )
      )
    );
  }
  render();
}

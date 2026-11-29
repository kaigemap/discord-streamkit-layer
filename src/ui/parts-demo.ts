// 部品の見本ページ（?parts）。サンプルのデータと、最悪のデータ（長い名前・空・大量）の両方で、明暗・狭い幅の見た目を確かめる。
import { t } from '../i18n';
import { h, icon } from './dom';
import { placeholderAvatar } from '../preview/frame';
import {
  backHeader,
  button,
  buttonLink,
  chip,
  colorDot,
  colorField,
  field,
  iconButton,
  listRow,
  menu,
  openSheet,
  playSwap,
  segmented,
  showToast,
  slider,
  sortable,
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

/** メンバーの一覧（行を押すと詳細へ進む形）と並べ替え。名前は、長い・空・ID だけ、を含む */
function memberList(names: string[]): HTMLElement {
  const ul = h('ul', { class: 'members' });
  names.forEach((n, i) => {
    const id = String(111111111111111111 + i);
    ul.append(
      h(
        'li',
        { class: 'member', 'data-key': id },
        iconButton({ icon: 'drag_indicator', label: t('dragHandle'), tipAlign: 'start', className: 'handle' }),
        listRow({
          title: n || id,
          dim: i % 4 === 3,
          leading: h('span', { class: 'row-avatar' }, h('img', { class: 'thumb', alt: '', src: placeholderAvatar(id) })),
          // parts-ok: 色の丸に渡す見本のデータ
          trailing: [colorDot(['#57f287', '#eb459e', '#5865f2', '#fee75c'][i % 4]), i % 4 === 3 ? h('span', { class: 'row-hidden' }, icon('visibility_off'), h('span', { class: 'visually-hidden' }, t('hiddenLabel'))) : null],
          onClick: () => undefined
        })
      )
    );
  });
  sortable({
    list: ul,
    row: '.member',
    handle: '.handle',
    scroller: () => null,
    onMove: (from, to) => {
      const rows = [...ul.children];
      const [row] = rows.splice(from, 1);
      rows.splice(to, 0, row);
      ul.replaceChildren(...rows);
    }
  });
  return ul;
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
        backHeader({ label: t('back'), title: list[0] || '-', onBack: () => undefined }).el,
        memberList(list),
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

import { LIMITS, NAME_MAX } from '../state/limits';
import { createMember } from '../state/defaults';
import { USER_ID, sanitizeAvatar, sanitizeText } from '../state/sanitize';
import type { Member } from '../state/types';
import { t } from '../i18n';
import { placeholderAvatar } from '../preview/frame';
import type { AppContext } from './context';
import { h, icon } from './dom';
import { fileToAvatar } from './files';
import { avatarButton, backHeader, button, colorDot, colorField, field, filePicker, iconButton, listRow, playSlide, showToast, sortable, switchRow } from './parts';

/**
 * メンバーは「一覧 → 詳細」の 2 階層。
 * - 一覧: 1 行 = アバター・表示名（なければ ID）・色の丸・非表示の印。行を押すと詳細へ。並べ替えは一覧で行う
 * - 詳細: 戻るボタン、表示名・色・画像・ID・非表示・複製・削除
 * 編集パネルは構造が変わるたびに作り直されるので、どちらを見ているか・一覧のスクロール位置は、ここ（モジュール）で持つ。
 */
let detailKey: string | null = null;
let listScroll = 0;
let pending: { anim?: 'forward' | 'back'; focus?: string; scroll?: number } = {};

/** 別のタブへ移ったら、次に開いたとき一覧から始める */
export function resetMembersView(): void {
  detailKey = null;
  listScroll = 0;
  pending = {};
}

/** 作り直したあとに戻すスクロール位置（一覧 → 詳細は先頭、詳細 → 一覧は元の位置）。指定がなければ null */
export function takeMembersScroll(): number | null {
  const s = pending.scroll;
  pending.scroll = undefined;
  return s ?? null;
}

/** 実際にスクロールしている祖先（PC は左のパネル、スマホは Dock のシートの本文） */
function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}

const displayName = (m: Member): string => m.name || m.id;

export function renderMembersPanel(ctx: AppContext): HTMLElement {
  const { store } = ctx;
  if (detailKey && !store.settings.members.some(m => m.key === detailKey)) {
    detailKey = null; // 取り消しなどで、見ていたメンバーがいなくなった
    pending = {};
  }
  const detail = detailKey ? store.settings.members.find(m => m.key === detailKey) : undefined;
  const content = detail ? renderDetail(ctx, detail) : renderList(ctx);

  // 一覧 ⇄ 詳細は、短く滑って切り替わる。フォーカスは、切り替えた先の入口（詳細は戻る、一覧は元の行）に置く
  const { anim, focus } = pending;
  pending.anim = undefined;
  pending.focus = undefined;
  if (anim) playSlide(content, anim);
  if (focus) requestAnimationFrame(() => content.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true }));
  return content;
}

function refresh(ctx: AppContext): void {
  ctx.store.setUi(() => undefined, 'structure');
}

function openDetail(ctx: AppContext, key: string, from: HTMLElement): void {
  listScroll = scrollParent(from)?.scrollTop ?? 0;
  detailKey = key;
  pending = { anim: 'forward', focus: '.back-btn', scroll: 0 };
  refresh(ctx);
}

function backToList(ctx: AppContext): void {
  const key = detailKey;
  detailKey = null;
  pending = { anim: 'back', focus: key ? `[data-key="${CSS.escape(key)}"] .list-row` : undefined, scroll: listScroll };
  refresh(ctx);
}

// ---------------------------------------------------------------- 一覧

function renderList(ctx: AppContext): HTMLElement {
  const { store } = ctx;
  const list = h('ul', { class: 'members' });

  const addInput = field({
    label: t('addIdPlaceholder'),
    icon: 'person_add',
    inputMode: 'numeric',
    className: 'add-field',
    onInput: () => addInput.setError(false),
    onEnter: () => addMembers()
  });
  const addMembers = () => {
    const tokens = addInput.input.value.split(/[\s,、]+/).filter(Boolean);
    if (tokens.length === 0) return;
    const existing = new Set(store.settings.members.map(m => m.id));
    const added: string[] = [];
    let error: 'errIdInvalid' | 'errIdDuplicate' | null = null;
    for (const tok of tokens) {
      if (!USER_ID.test(tok)) {
        error = 'errIdInvalid';
        break;
      }
      if (existing.has(tok) || added.includes(tok)) {
        error = 'errIdDuplicate';
        break;
      }
      added.push(tok);
    }
    if (error) {
      showToast(t(error), { tone: 'error' });
      addInput.setError(true);
      return;
    }
    if (store.settings.members.length + added.length > LIMITS.members[1]) {
      showToast(t('errMembersMax', LIMITS.members[1]), { tone: 'error' });
      return;
    }
    // 追加したあとも一覧のまま（詳細へは飛ばない）。再描画後に追加欄へ戻す
    store.change(s => {
      for (const id of added) s.members.push(createMember(id, s.members.length));
    });
    queueMicrotask(() => document.querySelector<HTMLInputElement>('.add-field input')?.focus());
  };
  const addRow = h('div', { class: 'add-row' }, addInput.el, button({ label: t('add'), icon: 'add', onClick: addMembers }));

  const memberRow = (m: Member): HTMLElement => {
    const handle = iconButton({ icon: 'drag_indicator', label: t('dragHandle'), tipAlign: 'start', className: 'handle' });
    const thumb = h('img', { class: 'thumb', alt: '', src: sanitizeAvatar(m.avatar) || placeholderAvatar(m.id || m.key) });
    const open = listRow({
      title: displayName(m),
      dim: m.hidden,
      leading: h('span', { class: 'row-avatar' }, thumb),
      trailing: [colorDot(m.color), m.hidden ? h('span', { class: 'row-hidden' }, icon('visibility_off'), h('span', { class: 'visually-hidden' }, t('hiddenLabel'))) : null],
      onClick: () => openDetail(ctx, m.key, list)
    });
    return h('li', { class: `member${m.hidden ? ' is-hidden' : ''}`, 'data-key': m.key }, handle, open);
  };

  const { members } = store.settings;
  if (members.length === 0) {
    list.append(h('li', { class: 'empty' }, icon('group'), h('p', {}, t('membersEmpty'))));
  } else {
    members.forEach(m => list.append(memberRow(m)));
    sortable({
      list,
      row: '.member',
      handle: '.handle',
      scroller: () => scrollParent(list),
      onMove: (from, to, via) => {
        const key = store.settings.members[from]?.key;
        if (!key) return;
        store.change(s => {
          const [m] = s.members.splice(from, 1);
          s.members.splice(to, 0, m);
        });
        if (via === 'key') queueMicrotask(() => document.querySelector<HTMLElement>(`.member[data-key="${CSS.escape(key)}"] .handle`)?.focus({ preventScroll: true }));
      }
    });
  }

  return h(
    'div',
    { class: 'panel-body members-list' },
    addRow,
    switchRow({ label: t('showUnregistered'), checked: store.settings.showUnregistered, onChange: v => store.edit(s => (s.showUnregistered = v)) }),
    list
  );
}

// ---------------------------------------------------------------- 詳細

function renderDetail(ctx: AppContext, m: Member): HTMLElement {
  const { store } = ctx;
  const key = m.key;
  /** 入力中の値（パネルを作り直さない） */
  const update = (fn: (x: Member) => void) =>
    store.edit(s => {
      const x = s.members.find(y => y.key === key);
      if (x) fn(x);
    });
  /** 履歴に残す変更（パネルを作り直す。focus は作り直したあとにフォーカスを戻す先） */
  const change = (fn: (x: Member) => void, focus: string) => {
    pending = { focus };
    store.change(s => {
      const x = s.members.find(y => y.key === key);
      if (x) fn(x);
    });
  };

  const picker = filePicker('image/png,image/jpeg,image/gif,image/webp', async file => {
    try {
      const data = await fileToAvatar(file);
      change(x => (x.avatar = data), '.avatar-btn');
    } catch (err) {
      showToast(t((err as Error).message === 'tooBig' ? 'errImageTooBig' : 'errImageInvalid'), { tone: 'error' });
    }
  });
  const avatar = avatarButton({
    label: t('avatarPick'),
    src: sanitizeAvatar(m.avatar) || placeholderAvatar(m.id || m.key),
    onClick: () => picker.open()
  });
  const urlInput = field({
    label: t('avatarUrl'),
    placeholder: t('avatarUrlPlaceholder'),
    icon: 'link',
    type: 'url',
    inputMode: 'url',
    className: 'member-url',
    value: m.avatar.startsWith('data:') ? '' : m.avatar,
    onInput: () => urlInput.setError(false),
    onChange: value => {
      const v = sanitizeAvatar(value);
      if (value.trim() && !v) {
        showToast(t('errUrlInvalid'), { tone: 'error' });
        urlInput.setError(true);
        return;
      }
      urlInput.setError(false);
      change(x => (x.avatar = v), '.member-url input');
    }
  });
  const urlRow = h(
    'div',
    { class: 'detail-url' },
    urlInput.el,
    m.avatar ? iconButton({ icon: 'image', label: t('avatarClear'), onClick: () => change(x => (x.avatar = ''), '.avatar-btn') }) : null
  );

  const nameInput = field({
    label: t('namePlaceholder'),
    value: m.name,
    maxLength: NAME_MAX,
    name: 'search-member-name',
    onInput: value => {
      const v = sanitizeText(value, NAME_MAX);
      update(x => (x.name = v));
      header.setTitle(v || idInput.input.value);
    }
  });

  const idInput = field({
    label: t('idPlaceholder'),
    value: m.id,
    inputMode: 'numeric',
    maxLength: 25,
    name: 'search-member-id',
    onInput: (_value, input) => {
      input.value = input.value.replace(/\D/g, '');
      validateId();
      update(x => (x.id = input.value));
      if (!nameInput.input.value) header.setTitle(input.value);
    }
  });
  function validateId(): void {
    const v = idInput.input.value;
    const dup = store.settings.members.some(x => x.key !== key && x.id && x.id === v);
    idInput.setError(dup || v === '');
  }
  validateId();

  const color = colorField({ label: t('memberColor'), value: m.color, onInput: v => update(x => (x.color = v)) });
  const hidden = switchRow({ label: t('hiddenLabel'), checked: m.hidden, onChange: v => change(x => (x.hidden = v), '.member-detail input[role="switch"]') });

  const duplicateBtn = iconButton({
    icon: 'content_copy',
    label: t('duplicate'),
    onClick: () => {
      if (store.settings.members.length >= LIMITS.members[1]) {
        showToast(t('errMembersMax', LIMITS.members[1]), { tone: 'error' });
        return;
      }
      // 複製には ID がないので、複製したメンバーの詳細へ進む
      const copyKey = createMember('', 0).key;
      detailKey = copyKey;
      pending = { anim: 'forward', focus: '.back-btn', scroll: 0 };
      store.change(s => {
        const i = s.members.findIndex(y => y.key === key);
        if (i < 0) return;
        s.members.splice(i + 1, 0, { ...s.members[i], key: copyKey, id: '' });
      });
      showToast(t('duplicated'));
    }
  });
  const removeBtn = iconButton({
    icon: 'delete',
    label: t('remove'),
    danger: true,
    onClick: () => {
      detailKey = null;
      pending = { anim: 'back', scroll: listScroll };
      store.change(s => {
        s.members = s.members.filter(y => y.key !== key);
      });
      showToast(t('deleted'), { action: { label: t('undo'), run: () => store.undo() } });
    }
  });
  const header = backHeader({ label: t('back'), title: displayName(m), onBack: () => backToList(ctx), actions: [duplicateBtn, removeBtn] });

  const el = h('div', { class: 'panel-body member-detail', 'data-key': key }, header.el, h('div', { class: 'detail-avatar' }, avatar.el, nameInput.el), idInput.el, urlRow, color, hidden, picker.el);
  // Esc は、まず一覧へ戻る（シートはそのまま）。一覧で押すと、シートが閉じる
  el.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.isComposing) return;
    e.stopPropagation();
    backToList(ctx);
  });
  return el;
}

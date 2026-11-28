import { LIMITS, NAME_MAX } from '../state/limits';
import { createMember } from '../state/defaults';
import { USER_ID, sanitizeAvatar, sanitizeText } from '../state/sanitize';
import type { Member } from '../state/types';
import { t } from '../i18n';
import { placeholderAvatar } from '../preview/frame';
import type { AppContext } from './context';
import { h, icon } from './dom';
import { fileToAvatar } from './files';
import { avatarButton, button, colorSwatch, field, filePicker, iconButton, showToast, switchRow } from './parts';

const expandedUrl = new Set<string>();

export function renderMembersPanel(ctx: AppContext): HTMLElement {
  const { store } = ctx;
  const list = h('ul', { class: 'members' });

  let pickKey = '';
  const picker = filePicker('image/png,image/jpeg,image/gif,image/webp', async file => {
    if (!pickKey) return;
    const key = pickKey;
    try {
      const data = await fileToAvatar(file);
      store.change(s => {
        const m = s.members.find(x => x.key === key);
        if (m) m.avatar = data;
      });
    } catch (err) {
      showToast(t((err as Error).message === 'tooBig' ? 'errImageTooBig' : 'errImageInvalid'), { tone: 'error' });
    }
  });

  // --- 追加欄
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
    store.change(s => {
      for (const id of added) s.members.push(createMember(id, s.members.length));
    });
    // 再描画後に追加欄へ戻す
    queueMicrotask(() => document.querySelector<HTMLInputElement>('.add-field input')?.focus());
  };
  const addRow = h('div', { class: 'add-row' }, addInput.el, button({ label: t('add'), icon: 'add', onClick: addMembers }));

  // --- 並べ替え
  const move = (key: string, delta: number) => {
    store.change(s => {
      const from = s.members.findIndex(m => m.key === key);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= s.members.length) return;
      const [m] = s.members.splice(from, 1);
      s.members.splice(to, 0, m);
    });
  };
  const moveTo = (key: string, target: number) => {
    store.change(s => {
      const from = s.members.findIndex(m => m.key === key);
      if (from < 0) return;
      const [m] = s.members.splice(from, 1);
      s.members.splice(Math.max(0, Math.min(s.members.length, target > from ? target - 1 : target)), 0, m);
    });
  };

  let dragKey = '';
  const clearDropMarks = () => list.querySelectorAll('.drop-before, .drop-after').forEach(el => el.classList.remove('drop-before', 'drop-after'));

  const memberRow = (m: Member, index: number, total: number): HTMLElement => {
    const row = h('li', { class: `member${m.hidden ? ' is-hidden' : ''}`, 'data-key': m.key });
    const handle = iconButton({ icon: 'drag_indicator', label: t('dragHandle'), tipAlign: 'start', className: 'handle' });
    handle.addEventListener('pointerdown', () => (row.draggable = true));
    handle.addEventListener('pointerup', () => (row.draggable = false));
    handle.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        move(m.key, -1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        move(m.key, 1);
      }
    });
    row.addEventListener('dragstart', e => {
      dragKey = m.key;
      e.dataTransfer?.setData('text/plain', m.key);
      if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      row.classList.add('dragging');
    });
    row.addEventListener('dragend', () => {
      row.draggable = false;
      row.classList.remove('dragging');
      clearDropMarks();
      dragKey = '';
    });
    row.addEventListener('dragover', e => {
      if (!dragKey || dragKey === m.key) return;
      e.preventDefault();
      const rect = row.getBoundingClientRect();
      const after = e.clientY > rect.top + rect.height / 2;
      clearDropMarks();
      row.classList.add(after ? 'drop-after' : 'drop-before');
    });
    row.addEventListener('drop', e => {
      if (!dragKey || dragKey === m.key) return;
      e.preventDefault();
      const rect = row.getBoundingClientRect();
      const after = e.clientY > rect.top + rect.height / 2;
      const key = dragKey;
      dragKey = '';
      clearDropMarks();
      moveTo(key, after ? index + 1 : index);
    });

    const avatar = avatarButton({
      label: t('avatarPick'),
      src: sanitizeAvatar(m.avatar) || placeholderAvatar(m.id || m.key),
      onClick: () => {
        pickKey = m.key;
        picker.open();
      }
    });

    const nameInput = field({
      label: t('namePlaceholder'),
      value: m.name,
      maxLength: NAME_MAX,
      name: 'search-member-name',
      onInput: value => {
        const v = sanitizeText(value, NAME_MAX);
        store.edit(s => {
          const x = s.members.find(y => y.key === m.key);
          if (x) x.name = v;
        });
      }
    });

    const color = colorSwatch({
      label: t('memberColor'),
      value: m.color,
      onInput: v =>
        store.edit(s => {
          const x = s.members.find(y => y.key === m.key);
          if (x) x.color = v;
        })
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
        store.edit(s => {
          const x = s.members.find(y => y.key === m.key);
          if (x) x.id = input.value;
        });
      }
    });
    function validateId(): void {
      const v = idInput.input.value;
      const dup = store.settings.members.some(x => x.key !== m.key && x.id && x.id === v);
      idInput.setError(dup || v === '');
    }
    validateId();

    const urlRow = h('div', { class: 'member-url' });
    if (expandedUrl.has(m.key)) {
      const urlInput = field({
        label: t('avatarUrl'),
        placeholder: t('avatarUrlPlaceholder'),
        icon: 'link',
        type: 'url',
        inputMode: 'url',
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
          store.change(s => {
            const x = s.members.find(y => y.key === m.key);
            if (x) x.avatar = v;
          });
        }
      });
      urlRow.append(urlInput.el);
    }

    const actions = h(
      'div',
      { class: 'member-actions' },
      iconButton({
        icon: 'link',
        label: t('avatarUrl'),
        pressed: expandedUrl.has(m.key),
        onClick: () => {
          if (expandedUrl.has(m.key)) expandedUrl.delete(m.key);
          else expandedUrl.add(m.key);
          store.setUi(() => undefined, 'structure');
        }
      }),
      m.avatar
        ? iconButton({
            icon: 'image',
            label: t('avatarClear'),
            onClick: () =>
              store.change(s => {
                const x = s.members.find(y => y.key === m.key);
                if (x) x.avatar = '';
              })
          })
        : null,
      iconButton({ icon: 'arrow_upward', label: t('moveUp'), disabled: index === 0, onClick: () => move(m.key, -1) }),
      iconButton({ icon: 'arrow_downward', label: t('moveDown'), disabled: index === total - 1, onClick: () => move(m.key, 1) }),
      iconButton({
        icon: m.hidden ? 'visibility_off' : 'visibility',
        label: m.hidden ? t('show') : t('hide'),
        pressed: m.hidden,
        onClick: () =>
          store.change(s => {
            const x = s.members.find(y => y.key === m.key);
            if (x) x.hidden = !x.hidden;
          })
      }),
      iconButton({
        icon: 'content_copy',
        label: t('duplicate'),
        onClick: () => {
          if (store.settings.members.length >= LIMITS.members[1]) {
            showToast(t('errMembersMax', LIMITS.members[1]), { tone: 'error' });
            return;
          }
          store.change(s => {
            const i = s.members.findIndex(y => y.key === m.key);
            if (i < 0) return;
            const copy = { ...s.members[i], key: createMember('', 0).key, id: '' };
            s.members.splice(i + 1, 0, copy);
          });
          showToast(t('duplicated'));
        }
      }),
      iconButton({
        icon: 'delete',
        label: t('remove'),
        danger: true,
        onClick: () => {
          store.change(s => {
            s.members = s.members.filter(y => y.key !== m.key);
          });
          showToast(t('deleted'), { action: { label: t('undo'), run: () => store.undo() } });
        }
      })
    );

    row.append(h('div', { class: 'member-main' }, handle, avatar.el, nameInput.el, color), h('div', { class: 'member-sub' }, idInput.el, actions), urlRow);
    return row;
  };

  const { members } = store.settings;
  if (members.length === 0) {
    list.append(h('li', { class: 'empty' }, icon('group'), h('p', {}, t('membersEmpty'))));
  } else {
    members.forEach((m, i) => list.append(memberRow(m, i, members.length)));
  }

  return h(
    'div',
    { class: 'panel-body' },
    addRow,
    switchRow({ label: t('showUnregistered'), checked: store.settings.showUnregistered, onChange: v => store.edit(s => (s.showUnregistered = v)) }),
    list,
    picker.el
  );
}

import { LIMITS, NAME_MAX } from '../state/limits';
import { createMember } from '../state/defaults';
import { USER_ID, sanitizeAvatar, sanitizeText } from '../state/sanitize';
import type { Member } from '../state/types';
import { t } from '../i18n';
import { placeholderAvatar } from '../preview/frame';
import type { AppContext } from './context';
import { toggleRow } from './controls';
import { h, icon, iconButton } from './dom';
import { fileToAvatar } from './files';
import { showToast } from './toast';

const expandedUrl = new Set<string>();

export function renderMembersPanel(ctx: AppContext): HTMLElement {
  const { store } = ctx;
  const list = h('ul', { class: 'members' });

  const fileInput = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/gif,image/webp', class: 'visually-hidden', tabindex: '-1' });
  let pickKey = '';
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file || !pickKey) return;
    const key = pickKey;
    try {
      const data = await fileToAvatar(file);
      store.change(s => {
        const m = s.members.find(x => x.key === key);
        if (m) m.avatar = data;
      });
    } catch (err) {
      showToast(t((err as Error).message === 'tooBig' ? 'errImageTooBig' : 'errImageInvalid'));
    }
  });

  // --- 追加欄
  const addInput = h('input', {
    type: 'text',
    class: 'add-input',
    inputmode: 'numeric',
    autocomplete: 'off',
    spellcheck: 'false',
    placeholder: t('addIdPlaceholder'),
    'aria-label': t('addIdPlaceholder')
  });
  const addMembers = () => {
    const tokens = addInput.value.split(/[\s,、]+/).filter(Boolean);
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
      showToast(t(error));
      addInput.setAttribute('aria-invalid', 'true');
      return;
    }
    if (store.settings.members.length + added.length > LIMITS.members[1]) {
      showToast(t('errMembersMax', LIMITS.members[1]));
      return;
    }
    store.change(s => {
      for (const id of added) s.members.push(createMember(id, s.members.length));
    });
    // 再描画後に追加欄へ戻す
    queueMicrotask(() => document.querySelector<HTMLInputElement>('.add-input')?.focus());
  };
  addInput.addEventListener('input', () => addInput.removeAttribute('aria-invalid'));
  addInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      addMembers();
    }
  });
  const addRow = h('div', { class: 'add-row' },
    icon('person_add', 'ico add-ico'),
    addInput,
    h('button', { type: 'button', class: 'btn btn-primary', onclick: addMembers }, t('add'))
  );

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
    const handle = h('button', { type: 'button', class: 'handle', 'data-tip': t('dragHandle'), 'data-tip-pos': 'start', 'aria-label': t('dragHandle') }, icon('drag_indicator'));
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

    const thumb = h('img', { class: 'thumb', alt: '', src: sanitizeAvatar(m.avatar) || placeholderAvatar(m.id || m.key) });
    const avatarBtn = h('button', {
      type: 'button',
      class: 'avatar-btn',
      'data-tip': t('avatarPick'),
      'data-tip-pos': 'start',
      'aria-label': t('avatarPick'),
      onclick: () => {
        pickKey = m.key;
        fileInput.click();
      }
    }, thumb);

    const nameInput = h('input', {
      type: 'text',
      class: 'name-input',
      value: m.name,
      maxlength: NAME_MAX,
      placeholder: t('namePlaceholder'),
      'aria-label': t('namePlaceholder'),
      autocomplete: 'off'
    });
    nameInput.addEventListener('input', () => {
      const v = sanitizeText(nameInput.value, NAME_MAX);
      store.edit(s => {
        const x = s.members.find(y => y.key === m.key);
        if (x) x.name = v;
      });
    });

    const color = h('input', { type: 'color', class: 'swatch', value: m.color, 'aria-label': t('memberColor') });
    color.addEventListener('input', () => {
      store.edit(s => {
        const x = s.members.find(y => y.key === m.key);
        if (x) x.color = color.value;
      });
    });

    const idInput = h('input', {
      type: 'text',
      class: 'id-input',
      value: m.id,
      inputmode: 'numeric',
      maxlength: 25,
      placeholder: t('idPlaceholder'),
      'aria-label': t('idPlaceholder'),
      autocomplete: 'off',
      spellcheck: 'false'
    });
    const validateId = () => {
      const dup = store.settings.members.some(x => x.key !== m.key && x.id && x.id === idInput.value);
      idInput.setAttribute('aria-invalid', String(dup || idInput.value === ''));
    };
    idInput.addEventListener('input', () => {
      idInput.value = idInput.value.replace(/\D/g, '');
      validateId();
      store.edit(s => {
        const x = s.members.find(y => y.key === m.key);
        if (x) x.id = idInput.value;
      });
    });
    validateId();

    const urlRow = h('div', { class: 'm-url' });
    if (expandedUrl.has(m.key)) {
      const urlInput = h('input', {
        type: 'url',
        class: 'url-input',
        value: m.avatar.startsWith('data:') ? '' : m.avatar,
        placeholder: t('avatarUrlPlaceholder'),
        'aria-label': t('avatarUrl'),
        autocomplete: 'off',
        spellcheck: 'false'
      });
      urlInput.addEventListener('change', () => {
        const v = sanitizeAvatar(urlInput.value);
        if (urlInput.value.trim() && !v) {
          showToast(t('errUrlInvalid'));
          urlInput.setAttribute('aria-invalid', 'true');
          return;
        }
        urlInput.removeAttribute('aria-invalid');
        store.change(s => {
          const x = s.members.find(y => y.key === m.key);
          if (x) x.avatar = v;
        });
      });
      urlRow.append(urlInput);
    }

    const actions = h('div', { class: 'm-actions' },
      iconButton('link', {
        tip: t('avatarUrl'),
        tipPos: 'up',
        pressed: expandedUrl.has(m.key),
        onClick: () => {
          if (expandedUrl.has(m.key)) expandedUrl.delete(m.key);
          else expandedUrl.add(m.key);
          store.setUi(() => undefined, 'structure');
        }
      }),
      m.avatar
        ? iconButton('image', {
            tip: t('avatarClear'),
            tipPos: 'up',
            onClick: () =>
              store.change(s => {
                const x = s.members.find(y => y.key === m.key);
                if (x) x.avatar = '';
              })
          })
        : null,
      iconButton('arrow_upward', { tip: t('moveUp'), tipPos: 'up', disabled: index === 0, onClick: () => move(m.key, -1) }),
      iconButton('arrow_downward', { tip: t('moveDown'), tipPos: 'up', disabled: index === total - 1, onClick: () => move(m.key, 1) }),
      iconButton(m.hidden ? 'visibility_off' : 'visibility', {
        tip: m.hidden ? t('show') : t('hide'),
        tipPos: 'up',
        pressed: m.hidden,
        onClick: () =>
          store.change(s => {
            const x = s.members.find(y => y.key === m.key);
            if (x) x.hidden = !x.hidden;
          })
      }),
      iconButton('content_copy', {
        tip: t('duplicate'),
        tipPos: 'up',
        onClick: () => {
          if (store.settings.members.length >= LIMITS.members[1]) {
            showToast(t('errMembersMax', LIMITS.members[1]));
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
      iconButton('delete', {
        tip: t('remove'),
        tipPos: 'up-end',
        className: 'danger',
        onClick: () => {
          store.change(s => {
            s.members = s.members.filter(y => y.key !== m.key);
          });
          showToast(t('deleted'), { label: t('undo'), onClick: () => store.undo() });
        }
      })
    );

    row.append(
      h('div', { class: 'm-main' }, handle, avatarBtn, nameInput, color),
      h('div', { class: 'm-sub' }, idInput, actions),
      urlRow
    );
    return row;
  };

  const { members } = store.settings;
  if (members.length === 0) {
    list.append(h('li', { class: 'empty' }, t('membersEmpty')));
  } else {
    members.forEach((m, i) => list.append(memberRow(m, i, members.length)));
  }

  return h('div', { class: 'panel-body' },
    addRow,
    toggleRow(t('showUnregistered'), store.settings.showUnregistered, v => store.edit(s => (s.showUnregistered = v))),
    list,
    fileInput
  );
}

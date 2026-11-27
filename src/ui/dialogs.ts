import { parseStreamKitUrl } from '../state/streamkit-url';
import type { Store } from '../state/store';
import { t, tList } from '../i18n';
import { h, icon } from './dom';
import { showToast } from './toast';

function makeDialog(title: string, body: Node[], footer: Node[]): HTMLDialogElement {
  const heading = h('h2', { class: 'dialog-title', tabindex: '-1' }, title);
  const dialog = h('dialog', { class: 'dialog', 'aria-label': title },
    h('div', { class: 'dialog-head' }, heading,
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('close'), 'data-tip': t('close'), 'data-tip-pos': 'end', onclick: () => dialog.close() }, icon('close'))
    ),
    h('div', { class: 'dialog-body' }, ...body),
    footer.length ? h('div', { class: 'dialog-foot' }, ...footer) : null
  );
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
  });
  document.body.appendChild(dialog);
  dialog.showModal();
  heading.focus();
  return dialog;
}

export function openHelp(): void {
  makeDialog(
    t('helpTitle'),
    [
      h('ol', { class: 'steps' }, ...tList('helpSteps').map(s => h('li', {}, s))),
      h('ul', { class: 'notes' }, ...tList('helpNotes').map(s => h('li', {}, s)))
    ],
    []
  );
}

export function openUrlDialog(store: Store, onDone: () => void): void {
  const input = h('input', {
    type: 'url',
    class: 'url-field',
    placeholder: t('urlPlaceholder'),
    'aria-label': t('urlTitle'),
    autocomplete: 'off',
    spellcheck: 'false'
  });
  const finish = (dialog: HTMLDialogElement) => {
    store.setUi(u => (u.onboarded = true));
    dialog.close();
    onDone();
  };
  const apply = () => {
    const result = parseStreamKitUrl(input.value);
    if (!result.ok) {
      input.setAttribute('aria-invalid', 'true');
      showToast(t(result.reason === 'notStreamKit' ? 'errUrlNotStreamKit' : 'errUrlInvalid'));
      return;
    }
    if (result.found === 0) {
      showToast(t('urlNoParams'));
      return;
    }
    store.change(s => result.apply(s));
    showToast(t('urlApplied', result.found));
    finish(dialog);
  };
  input.addEventListener('input', () => input.removeAttribute('aria-invalid'));
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      apply();
    }
  });
  const dialog = makeDialog(t('urlTitle'), [input], [
    h('button', { type: 'button', class: 'btn', onclick: () => finish(dialog) }, t('urlSkip')),
    h('button', { type: 'button', class: 'btn btn-primary', onclick: apply }, t('urlRead'))
  ]);
  dialog.addEventListener('close', () => {
    if (!store.ui.onboarded) store.setUi(u => (u.onboarded = true));
  });
  input.focus();
}

export function openConfirm(title: string, body: string, confirmLabel: string, onConfirm: () => void): void {
  const dialog = makeDialog(title, [h('p', {}, body)], [
    h('button', { type: 'button', class: 'btn', onclick: () => dialog.close() }, t('cancel')),
    h('button', {
      type: 'button',
      class: 'btn btn-danger',
      onclick: () => {
        dialog.close();
        onConfirm();
      }
    }, confirmLabel)
  ]);
}

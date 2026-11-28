import { h } from '../dom';

export interface SwitchRowOptions {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** すぐ反映される設定のスイッチ。ラベルが左、スイッチが右。行全体が押せる（44px 以上） */
export function switchRow(o: SwitchRowOptions): HTMLLabelElement {
  const input = h('input', { type: 'checkbox', role: 'switch', checked: o.checked, 'aria-checked': String(o.checked) });
  input.addEventListener('change', () => {
    input.setAttribute('aria-checked', String(input.checked));
    o.onChange(input.checked);
  });
  return h(
    'label',
    { class: 'switch' },
    h('span', { class: 'check-label' }, o.label),
    input,
    h('span', { class: 'switch-track', 'aria-hidden': 'true' }, h('span', { class: 'switch-thumb' }))
  );
}

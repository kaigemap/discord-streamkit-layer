import { t } from '../i18n';
import { h } from './dom';
import { button, buttonLink, iconButton } from './parts';

/** 移る前の置き場所（GitHub Pages）。ここで開いたときだけ、引っ越しの案内を出す */
const OLD_HOST = 'kaigemap.github.io';
const NEW_URL = 'https://discordpyoko.pages.dev/';

export interface MoveNotice {
  element: HTMLElement;
  render(): void;
}

/**
 * 引っ越しの案内。設定はブラウザの中に URL ごとに保存されるので、新しい URL には自動では移らない。
 * 閉じても、次に開いたときはまた出す。
 */
export function createMoveNotice(saveSettings: () => void): MoveNotice | null {
  if (location.hostname !== OLD_HOST) return null;
  const element = h('aside', { class: 'move-notice' });
  const render = () => {
    element.setAttribute('aria-label', t('moveLabel'));
    element.replaceChildren(
      h('p', { class: 'move-text' }, t('moveText')),
      h(
        'div',
        { class: 'move-actions' },
        button({ label: t('saveJson'), icon: 'save', variant: 'tonal', onClick: saveSettings }),
        buttonLink({ label: t('moveOpen'), variant: 'primary', href: NEW_URL, newTab: true })
      ),
      iconButton({ icon: 'close', label: t('close'), className: 'move-close', onClick: () => element.remove() })
    );
  };
  return { element, render };
}

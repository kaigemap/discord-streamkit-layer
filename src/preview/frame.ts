import { STOCK_CSS } from './stock-css';

export interface PreviewMember {
  /** 話している状態の切り替えに使う識別子 */
  key: string;
  userId: string;
  name: string;
  avatar: string;
  speaking: boolean;
  owner: boolean;
}

export interface PreviewModel {
  css: string;
  members: PreviewMember[];
  smallAvatars: boolean;
  hideNames: boolean;
  limitSpeaking: boolean;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * プレビューは同じオリジンの iframe（スクリプト実行なし）に StreamKit の実物と同じ DOM を作り、
 * 書き出す CSS をそのまま当てる。文字は textContent / setAttribute だけで入れる。
 */
export class PreviewFrame {
  readonly iframe: HTMLIFrameElement;
  private signature = '';
  private onToggle: (key: string) => void;
  private onBackground: (() => void) | undefined;
  private pending: PreviewModel | null = null;

  constructor(onToggle: (key: string) => void, onBackground?: () => void) {
    this.onToggle = onToggle;
    this.onBackground = onBackground;
    this.iframe = document.createElement('iframe');
    this.iframe.className = 'preview-frame';
    this.iframe.setAttribute('sandbox', 'allow-same-origin');
    this.iframe.setAttribute('tabindex', '-1');
    this.iframe.addEventListener('load', () => this.ready());
  }

  /** iframe を DOM に入れたあとに呼ぶ */
  mounted(): void {
    this.ready();
  }

  private doc(): Document | null {
    return this.iframe.contentDocument;
  }

  private ready(): void {
    const doc = this.doc();
    if (!doc || !doc.body || doc.getElementById('pk-stock')) {
      if (this.pending) this.render(this.pending);
      return;
    }
    const meta = doc.createElement('meta');
    meta.setAttribute('charset', 'utf-8');
    doc.head.appendChild(meta);
    const stock = doc.createElement('style');
    stock.id = 'pk-stock';
    stock.textContent = STOCK_CSS;
    doc.head.appendChild(stock);
    const gen = doc.createElement('style');
    gen.id = 'pk-gen';
    doc.head.appendChild(gen);
    doc.body.addEventListener('click', event => {
      const li = (event.target as Element | null)?.closest?.('li[data-pk-key]');
      const key = li?.getAttribute('data-pk-key');
      if (key) this.onToggle(key);
      else this.onBackground?.();
    });
    this.signature = '';
    if (this.pending) this.render(this.pending);
  }

  render(model: PreviewModel): void {
    this.pending = model;
    const doc = this.doc();
    if (!doc || !doc.getElementById('pk-gen')) return;

    const gen = doc.getElementById('pk-gen') as HTMLStyleElement;
    if (gen.textContent !== model.css) gen.textContent = model.css;

    const visible = model.limitSpeaking ? model.members.filter(m => m.speaking) : model.members;
    const signature = JSON.stringify([
      model.smallAvatars,
      model.hideNames,
      model.limitSpeaking,
      visible.map(m => [m.key, m.userId, m.name, m.avatar, m.owner])
    ]);

    if (signature !== this.signature) {
      this.signature = signature;
      doc.body.replaceChildren(this.buildTree(doc, model, visible));
    }
    // 話している状態だけは、DOM を作り直さずクラスを切り替える（transition が動くように）
    for (const m of visible) {
      const li = doc.querySelector(`li[data-pk-key="${CSS.escape(m.key)}"]`);
      if (!li) continue;
      li.classList.toggle('wrapper_speaking', m.speaking);
      li.querySelector('img')?.classList.toggle('Voice_avatarSpeaking__lE+4m', m.speaking);
    }
  }

  private buildTree(doc: Document, model: PreviewModel, members: PreviewMember[]): HTMLElement {
    const el = (tag: string, className: string): HTMLElement => {
      const node = doc.createElement(tag);
      node.className = className;
      return node;
    };
    const container = el('div', 'Voice_voiceContainer__adk9M voice_container');
    const list = el('ul', 'Voice_voiceStates__a121W voice_states');
    container.appendChild(list);

    for (const m of members) {
      const small = model.smallAvatars;
      const li = el(
        'li',
        ['Voice_voiceState__OCoZh', small ? 'Voice_smallAvatar__tPOas' : '', m.owner ? 'is_widget_owner' : '', 'voice_state']
          .filter(Boolean)
          .join(' ')
      );
      li.setAttribute('data-userid', m.userId);
      li.setAttribute('data-pk-key', m.key);
      const img = el(
        'img',
        ['Voice_avatar__htiqH', small ? 'Voice_smallAvatarAvatar__gX9I5' : '', 'voice_avatar'].filter(Boolean).join(' ')
      ) as HTMLImageElement;
      img.setAttribute('src', m.avatar);
      img.setAttribute('alt', '');
      li.appendChild(img);
      if (!model.hideNames) {
        const user = el('div', ['Voice_user__8fGwX', small ? 'Voice_smallAvatarUser__pIEbt' : '', 'voice_username'].filter(Boolean).join(' '));
        const span = el('span', 'Voice_name__TALd9');
        // StreamKit は URL パラメーターから inline style を付ける。上書きの確認のため同じ形で付ける
        span.setAttribute(
          'style',
          'color: rgb(255, 255, 255); font-size: 14px; -webkit-text-stroke: 0px rgb(0, 0, 0); text-shadow: rgb(0, 0, 0) 0px 0px 0px; box-shadow: rgb(0, 0, 0) 0px 0px 0px; background-color: rgba(30, 33, 36, 0.95);'
        );
        span.textContent = m.name;
        user.appendChild(span);
        li.appendChild(user);
      }
      list.appendChild(li);
    }
    return container;
  }
}

/** メンバーの画像がないときの仮のアバター（data URL の SVG）。cutout は立ち絵用の透過した人型 */
export function placeholderAvatar(seed: string, cutout = false): string {
  const colors = ['#5865f2', '#57f287', '#fee75c', '#eb459e', '#ed4245', '#4f545c', '#3ba5ff', '#f0883e'];
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const fill = colors[hash % colors.length];
  const svg = cutout
    ? `<svg xmlns="${SVG_NS}" viewBox="0 0 80 120"><circle cx="40" cy="26" r="17" fill="${fill}"/>` +
      `<path d="M14 120V70c0-12 10-20 26-20s26 8 26 20v50z" fill="${fill}" opacity=".85"/></svg>`
    : `<svg xmlns="${SVG_NS}" viewBox="0 0 80 80"><rect width="80" height="80" fill="${fill}"/>` +
      '<circle cx="40" cy="31" r="14" fill="#fff" opacity=".9"/><path d="M14 80c3-20 15-30 26-30s23 10 26 30" fill="#fff" opacity=".9"/></svg>';
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

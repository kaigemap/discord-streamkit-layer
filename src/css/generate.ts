import type { Member, Settings } from '../state/types';
import { sanitizeAvatar, sanitizeColor, USER_ID } from '../state/sanitize';
import { cssAttrValue, cssString, rgba } from './escape';
import { PRESETS } from './presets';
import { AVATAR, ITEM, LIST, NAME, SPEAKING, USER, memberItem, nameOf, rule } from './selectors';

/**
 * 設定から StreamKit 用のカスタム CSS を作る。
 * 構成: 変数 → リセット → 土台 → プリセット → レイアウト → メンバー別 → 話している状態
 */
export function generateCss(s: Settings): string {
  const preset = PRESETS[s.preset];
  const ctx = { s, hasTextShadow: s.textShadow.size > 0 };

  return [
    '/* DiscordPyoko: StreamKit custom CSS */',
    variables(s),
    section('Reset', reset()),
    section('Base', base(s)),
    section(`Preset: ${s.preset}`, preset.base(ctx)),
    section('Layout', layout(s)),
    section('Members', members(s, preset.display)),
    section('Speaking', speaking(s, preset.speaking(ctx)))
  ]
    .filter(Boolean)
    .join('\n\n')
    .concat('\n');
}

function section(title: string, body: string): string {
  return body ? `/* ${title} */\n${body}` : '';
}

function variables(s: Settings): string {
  const accent = sanitizeColor(s.accent, '#57f287');
  return `/* Variables: edit these values to tune the look */\n${rule(':root', [
    `--pk-avatar-size: ${s.avatarSize}px;`,
    `--pk-radius: ${s.radius}%;`,
    `--pk-gap: ${s.gap}px;`,
    '--pk-pad: 16px;',
    `--pk-font-size: ${s.fontSize}px;`,
    `--pk-text: ${sanitizeColor(s.textColor, '#ffffff')};`,
    `--pk-name-bg: ${rgba(sanitizeColor(s.nameBg, '#1e2124'), s.nameBgOpacity / 100)};`,
    `--pk-accent: ${accent};`,
    `--pk-accent-soft: ${rgba(accent, 0.45)};`
  ])}`;
}

function reset(): string {
  return [
    rule(['html', 'body'], [
      'margin: 0;',
      'padding: 0;',
      'overflow: hidden;',
      'background: transparent !important;'
    ]),
    rule('.voice_container', ['margin: 0;', 'padding: 0;'])
  ].join('\n\n');
}

function base(s: Settings): string {
  const stroke =
    s.outline.size > 0
      ? `-webkit-text-stroke: ${s.outline.size}px ${sanitizeColor(s.outline.color, '#000000')} !important;`
      : '-webkit-text-stroke: 0 transparent !important;';
  const textShadow =
    s.textShadow.size > 0
      ? `text-shadow: 0 0 ${s.textShadow.size}px ${sanitizeColor(s.textShadow.color, '#000000')} !important;`
      : 'text-shadow: none !important;';
  const boxShadow =
    s.nameShadow.size > 0
      ? `box-shadow: 0 0 ${s.nameShadow.size}px ${sanitizeColor(s.nameShadow.color, '#000000')} !important;`
      : 'box-shadow: none !important;';

  return [
    rule(LIST, [
      'list-style: none;',
      'box-sizing: border-box;',
      'width: auto;',
      'height: auto;',
      'margin: 0;',
      'padding: var(--pk-pad);'
    ]),
    rule(ITEM, [
      '--pk-color: var(--pk-accent);',
      '--pk-color-soft: var(--pk-accent-soft);',
      'box-sizing: border-box;',
      'position: relative;',
      'height: auto;',
      'margin: 0;',
      'padding: 0;',
      'order: 1000;'
    ]),
    rule(AVATAR, [
      'display: block;',
      'box-sizing: border-box;',
      'float: none;',
      'width: var(--pk-avatar-size);',
      'height: var(--pk-avatar-size);',
      'margin: 0;',
      'border: 0;',
      'border-radius: var(--pk-radius);',
      'object-fit: cover;'
    ]),
    rule(USER, ['margin: 0;', 'padding: 0;']),
    // 名前の span は StreamKit が inline style を付けるので !important が必要
    rule(NAME, [
      'color: var(--pk-text) !important;',
      'font-size: var(--pk-font-size) !important;',
      'line-height: 1.3;',
      'background-color: var(--pk-name-bg) !important;',
      stroke,
      textShadow,
      boxShadow
    ])
  ].join('\n\n');
}

function layout(s: Settings): string {
  const flexAlign = { start: 'flex-start', center: 'center', end: 'flex-end' }[s.align];
  const row = s.direction === 'row';
  return rule(LIST, [
    'display: flex;',
    `flex-direction: ${s.direction};`,
    `flex-wrap: ${s.wrap ? 'wrap' : 'nowrap'};`,
    row ? `justify-content: ${flexAlign};` : 'justify-content: flex-start;',
    row ? 'align-items: flex-start;' : `align-items: ${flexAlign};`,
    s.wrap ? 'align-content: flex-start;' : '',
    s.wrap && !row ? 'max-height: 100vh;' : '',
    'gap: var(--pk-gap);'
  ]);
}

function validMembers(s: Settings): Member[] {
  const seen = new Set<string>();
  const out: Member[] = [];
  for (const m of s.members) {
    if (!USER_ID.test(m.id) || seen.has(m.id)) continue;
    seen.add(m.id);
    out.push(m);
  }
  return out;
}

function members(s: Settings, display: string): string {
  const out: string[] = [];
  if (!s.showUnregistered) {
    out.push(`/* Hide members that are not listed here */\n${rule(ITEM, ['display: none;'])}`);
  }

  validMembers(s).forEach((m, index) => {
    const id = cssAttrValue(m.id);
    const item = memberItem(id);
    out.push(`/* Member ${index + 1}: ${m.id} */`);

    if (m.hidden) {
      out.push(rule(item, ['display: none;']));
      return;
    }

    const color = sanitizeColor(m.color, s.accent);
    out.push(
      rule(item, [
        `--pk-color: ${color};`,
        `--pk-color-soft: ${rgba(color, 0.45)};`,
        `order: ${index + 1};`,
        // 非表示から戻すときも、プリセットが決めた display を使う
        s.showUnregistered ? '' : `display: ${display};`
      ])
    );

    const name = m.name.trim();
    if (name) {
      // 元の文字を消して ::after に置き換える。em が 0 にならないよう、プリセットは px / calc で余白を決めている
      out.push(rule(nameOf(item), ['font-size: 0 !important;']));
      out.push(
        rule(
          nameOf(item).map(sel => `${sel}::after`),
          [`content: "${cssString(name)}";`, 'font-size: var(--pk-font-size);', 'line-height: 1.3;']
        )
      );
    }

    const avatar = sanitizeAvatar(m.avatar);
    if (avatar) {
      out.push(rule(`${item} .voice_avatar`, [`content: url("${cssString(avatar)}");`]));
    }
  });

  if (s.hideNames) {
    out.push(`/* Hide names */\n${rule(NAME, ['display: none !important;'])}`);
  }
  return out.join('\n');
}

function speaking(s: Settings, presetBlock: string): string {
  const animations: string[] = [];
  const keyframes: string[] = [];
  if (s.anim.bounce) {
    animations.push('pk-bounce 0.5s ease-in-out infinite');
    keyframes.push('@keyframes pk-bounce {\n  0%, 100% { transform: translateY(0); }\n  50% { transform: translateY(-8px); }\n}');
  }
  if (s.anim.glow) {
    animations.push('pk-glow 1s ease-in-out infinite');
    keyframes.push(
      '@keyframes pk-glow {\n  0%, 100% { filter: brightness(1) drop-shadow(0 0 0 transparent); }\n  50% { filter: brightness(1.15) drop-shadow(0 0 12px var(--pk-color)); }\n}'
    );
  }
  if (s.anim.shake) {
    animations.push('pk-shake 0.3s linear infinite');
    keyframes.push('@keyframes pk-shake {\n  0%, 100% { transform: rotate(0); }\n  25% { transform: rotate(1.5deg); }\n  75% { transform: rotate(-1.5deg); }\n}');
  }
  const anim = animations.length ? rule(SPEAKING, [`animation: ${animations.join(', ')};`]) : '';
  return [presetBlock, anim, ...keyframes].filter(Boolean).join('\n\n');
}

// 生成 CSS の安全性と構造の確認。`npm run test` で実行する。
import { generateCss } from '../src/css/generate';
import { cssString } from '../src/css/escape';
import { createDefaultSettings, createMember, PRESET_LOOKS } from '../src/state/defaults';
import { normalizeSettings } from '../src/state/normalize';
import { parseStreamKitUrl } from '../src/state/streamkit-url';
import { PRESET_IDS } from '../src/css/presets';

let failed = 0;
function ok(cond: unknown, label: string): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL: ${label}`);
  } else {
    console.log(`ok: ${label}`);
  }
}

/** 文字列リテラル・コメントを除いたあと、波括弧が釣り合っていて、危険な並びが残っていないか */
function structure(css: string): { balanced: boolean; stray: string[] } {
  let depth = 0;
  let min = 0;
  let i = 0;
  const stray: string[] = [];
  while (i < css.length) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end < 0) {
        stray.push('unterminated comment');
        break;
      }
      i = end + 2;
      continue;
    }
    if (c === '"') {
      i += 1;
      while (i < css.length && css[i] !== '"') {
        if (css[i] === '\\') i += 1;
        if (css[i] === '\n') {
          stray.push('newline in string');
          break;
        }
        i += 1;
      }
      i += 1;
      continue;
    }
    if (c === '{') depth += 1;
    if (c === '}') {
      depth -= 1;
      min = Math.min(min, depth);
    }
    i += 1;
  }
  return { balanced: depth === 0 && min === 0, stray };
}

const EVIL_NAMES = [
  '"}body{display:none}/*',
  '\\"; } * { color:red } /*',
  '</style><script>alert(1)</script>',
  'a\nb\r\nc\u2028d',
  '*/ .x { y: z } /*',
  "'; } @import url(//evil.test/x.css); .a {",
  '{ } ; ( ) \\ " \''
];

for (const preset of PRESET_IDS) {
  const s = createDefaultSettings();
  s.preset = preset;
  Object.assign(s, PRESET_LOOKS[preset]);
  s.anim = { bounce: true, glow: true, shake: true };
  EVIL_NAMES.forEach((name, i) => {
    const m = createMember(String(100000000000000000n + BigInt(i)), i);
    m.name = name;
    m.avatar = `https://example.test/a.png"); } body { display:none } /*`;
    m.hidden = i === 3;
    s.members.push(m);
  });
  // 取り込み経由（normalize）でも、ID・色・URL の不正な値が CSS に出ない
  const raw = JSON.parse(JSON.stringify(s));
  raw.members.push({ key: 'zzzz9999', id: '1"] { color:red } .x[a="', name: 'x', color: 'red;}', avatar: 'javascript:alert(1)', hidden: false });
  raw.accent = 'red; } body {';
  raw.nameBg = 'url(x)';
  const normalized = normalizeSettings(raw);
  for (const [label, settings] of [['direct', s], ['normalized', normalized]] as const) {
    const css = generateCss(settings);
    const code = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:\\.|[^"\\])*"/g, '""');
    const { balanced, stray } = structure(css);
    ok(balanced && stray.length === 0, `${preset}/${label}: braces balanced, no stray strings`);
    ok(!/<\/?script|<\/style/i.test(css), `${preset}/${label}: no HTML tags`);
    ok(!/@import|javascript:|expression\(/i.test(code), `${preset}/${label}: no @import / javascript:`);
    ok(!code.includes('red;}') && !code.includes('1"] {') && !code.includes('evil'), `${preset}/${label}: invalid id/color dropped`);
    ok(!/\}\s*body\s*\{\s*display\s*:\s*none/.test(code), `${preset}/${label}: injected rule not present`);
    ok(css.includes('.voice_state[data-userid="100000000000000000"]'), `${preset}/${label}: attribute selector for member`);
    ok(!css.includes(':has('), `${preset}/${label}: no :has()`);
  }
}

// エスケープ単体
ok(cssString('a"b') === 'a\\22 b', 'cssString escapes quote');
ok(!/[\n\r]/.test(cssString('a\nb')), 'cssString drops newline');
ok(cssString('<') === '\\3c ', 'cssString escapes <');

// 非表示から戻すとき、プリセットの display を保つ
{
  const s = createDefaultSettings();
  s.showUnregistered = false;
  s.preset = 'circle';
  s.members.push(createMember('123', 0));
  const css = generateCss(s);
  ok(/\[data-userid="123"\] \{[^}]*display: flex;/.test(css), 'registered member restores preset display when unlisted are hidden');
}

// URL の読み取り
{
  const r = parseStreamKitUrl(
    'https://streamkit.discord.com/overlay/voice/1/2?icon=true&online=true&logo=white&text_color=%23ff0000&text_size=20&text_outline_color=%23000000&text_outline_size=2&bg_color=%23112233&bg_opacity=0.5&small_avatars=true&hide_names=false&limit_speaking=true&streamer_avatar_first=true'
  );
  ok(r.ok, 'parses streamkit url');
  if (r.ok) {
    const s = createDefaultSettings();
    r.apply(s);
    ok(s.textColor === '#ff0000' && s.fontSize === 20 && s.outline.size === 2 && s.nameBg === '#112233' && s.nameBgOpacity === 50, 'url values applied');
    ok(s.source.smallAvatars && s.source.limitSpeaking && s.source.streamerFirst && !s.hideNames, 'url flags applied');
  }
  ok(!parseStreamKitUrl('javascript:alert(1)').ok, 'rejects javascript: url');
  ok(!parseStreamKitUrl('https://example.com/').ok, 'rejects non-streamkit url');
}

if (failed > 0) {
  throw new Error(`${failed} test(s) failed`);
}
console.log('all passed');

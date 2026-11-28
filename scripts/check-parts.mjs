// 部品の使い方の検査（npm run check:parts。npm run check に入っている）。
// 画面のコード（src/ui/ のうち src/ui/parts/ 以外の .ts）と src/style.css で、部品を使わずに直書きしていないかを、TypeScript の構文木（AST）で見る。
//   - createElement('button') / h('button') など（button・input・select・textarea・dialog）の直書き → 使うべき部品を出して失敗にする
//   - class に 'btn…'・'icon-btn'・'field'・'segmented'・'tab'・'sheet…'・'menu…'・'toast'・'dock…' などを直接書く
//   - 色（#fff・rgb(…)）を src/ui/ の .ts に書く
//   - 色・フォントサイズ（px）を .css に書く（:root のトークンの定義を除く）
// 部品にない要素が本当に要るときは、直前の行（または同じ行）に `// parts-ok: 理由` を書く。理由が空なら失敗。理由はレビューで見える
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const TAGS = {
  button: '`button`（文字つき）か `iconButton`（アイコンだけ）',
  input: '`field`・`switchRow`・`slider`・`colorField`・`filePicker`',
  select: '`segmented`（選択肢が少ないとき）',
  textarea: '`field`',
  dialog: '`openSheet`',
};
/** class に書くと、部品の見た目を直書きすることになるクラス */
const CLASS = /^(btn(-.*)?|icon-btn|field|segmented|segment|tabs|tab|sheet(-.*)?|menu(-.*)?|toast(-.*)?|dock(-.*)?|chip(-.*)?|switch(-.*)?|tile)$/;
const COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(/;
const PX_SIZE = /font-size:\s*[\d.]+px|font:[^;]*\b[\d.]+px/;

/** ts ソースを調べて、問題の一覧 [{ line, message }] を返す */
export function checkTs(file, text) {
  const out = [];
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const lines = text.split('\n');
  const at = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line; // 0 始まり
  /** 同じ行か直前の行の parts-ok。通すなら true、理由が空なら問題を出して true */
  const allowed = (node) => {
    const l = at(node);
    for (const i of [l, l - 1]) {
      const m = /parts-ok:(.*)$/.exec(lines[i] ?? '');
      if (m) {
        if (!m[1].replace(/\*\//g, '').trim()) out.push({ line: i + 1, message: 'parts-ok に理由がありません（`// parts-ok: 理由`）' });
        return true;
      }
    }
    return false;
  };
  const add = (node, message) => !allowed(node) && out.push({ line: at(node) + 1, message });
  const classCheck = (node, text) => {
    for (const c of text.split(/\s+/).filter(Boolean)) {
      if (CLASS.test(c)) add(node, `class "${c}" の直書き。src/ui/parts/ の部品を使う（不足していれば部品を追加してから使う）`);
    }
  };

  const visit = (node) => {
    if (ts.isCallExpression(node)) {
      const fn = node.expression.getText(sf);
      const first = node.arguments[0];
      if ((fn === 'h' || fn.endsWith('createElement') || fn.endsWith('createElementNS')) && first && ts.isStringLiteralLike(first) && TAGS[first.text]) {
        add(node, `<${first.text}> の直書き。src/ui/parts/ の ${TAGS[first.text]} を使う（不足していれば部品を追加してから使う）`);
      }
      if (fn.endsWith('classList.add') || fn.endsWith('classList.toggle')) {
        for (const a of node.arguments) if (ts.isStringLiteralLike(a)) classCheck(a, a.text);
      }
    }
    // h('div', { class: '…' }) / el.className = '…'
    if (ts.isPropertyAssignment(node) && /^['"]?(class|className)['"]?$/.test(node.name.getText(sf))) {
      const walk = (n) => {
        if (ts.isStringLiteralLike(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) classCheck(node, n.text);
        ts.forEachChild(n, walk);
      };
      walk(node.initializer);
    }
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken && /\.className$/.test(node.left.getText(sf)) && ts.isStringLiteralLike(node.right)) {
      classCheck(node, node.right.text);
    }
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node)) {
      if (COLOR.test(node.text)) add(node, `色の直書き（${node.text.slice(0, 40)}）。--accent などのトークンを使う`);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out.sort((a, b) => a.line - b.line);
}

/** css を調べる。:root の中（トークンの定義）は除く */
export function checkCss(file, text) {
  const out = [];
  const blank = text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const stack = [];
  let start = 0;
  let line = 1;
  let declLine = 1;
  const flush = (end) => {
    const decl = blank.slice(start, end);
    if (decl.trim() && !stack.some((s) => s.startsWith(':root'))) {
      if (COLOR.test(decl)) out.push({ line: declLine, message: `色の直書き（${decl.trim().slice(0, 60)}）。:root のトークンを使う` });
      if (PX_SIZE.test(decl)) out.push({ line: declLine, message: `フォントサイズの px 直書き（${decl.trim().slice(0, 60)}）。--fs-* のトークンを使う` });
    }
  };
  let fresh = true;
  for (let i = 0; i < blank.length; i++) {
    const ch = blank[i];
    if (ch === '\n') line++;
    if (fresh && !/\s/.test(ch)) {
      declLine = line;
      fresh = false;
    }
    if (ch === '{') {
      stack.push(blank.slice(start, i).trim());
      start = i + 1;
      fresh = true;
    } else if (ch === ';') {
      flush(i);
      start = i + 1;
      fresh = true;
    } else if (ch === '}') {
      flush(i);
      stack.pop();
      start = i + 1;
      fresh = true;
    }
  }
  return out;
}

const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  let failed = false;
  for (const file of walk(join(root, 'src'))) {
    const rel = relative(root, file).split(sep).join('/');
    let problems = [];
    if (file.endsWith('.css')) problems = checkCss(rel, readFileSync(file, 'utf8'));
    else if (file.endsWith('.ts') && rel.startsWith('src/ui/') && !rel.startsWith('src/ui/parts/') && !rel.endsWith('icons.generated.ts')) problems = checkTs(rel, readFileSync(file, 'utf8'));
    for (const p of problems) {
      console.error(`${rel}:${p.line}: ${p.message}`);
      failed = true;
    }
  }
  if (failed) process.exit(1);
  console.log('部品の使い方の検査: 問題なし');
}

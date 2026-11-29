// Material Symbols Rounded (weight 400) から、使うアイコンだけを src/ui/icons.generated.ts にまとめる。
// 使うアイコンを増やしたら NAMES に追加して `npm run icons` を実行する。
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkgDir = join(root, 'node_modules', '@material-symbols', 'svg-400');
const version = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')).version;

const NAMES = [
  'person_add', 'add', 'remove', 'drag_indicator', 'arrow_upward', 'arrow_downward', 'visibility',
  'visibility_off', 'content_copy', 'delete', 'image', 'close', 'link', 'undo', 'redo', 'help',
  'download', 'upload_file', 'save', 'folder_open', 'group', 'palette', 'code', 'check', 'restart_alt',
  'south', 'east', 'format_align_left', 'format_align_center', 'format_align_right', 'wrap_text',
  'grid_on', 'dark_mode', 'light_mode', 'language', 'tune', 'record_voice_over', 'mic', 'keyboard_arrow_down', 'upload', 'edit', 'info', 'warning', 'more_vert', 'settings', 'contrast', 'arrow_back', 'chevron_right'
];

const entries = NAMES.map(name => {
  const svg = readFileSync(join(pkgDir, 'rounded', `${name}.svg`), 'utf8');
  const d = svg.match(/<path d="([^"]+)"/)?.[1];
  if (!d) throw new Error(`path not found: ${name}`);
  return `  ${JSON.stringify(name)}: ${JSON.stringify(d)},`;
});

const out = `// 自動生成: scripts/gen-icons.mjs（Material Symbols Rounded, weight 400, @material-symbols/svg-400@${version}, Apache-2.0）
// viewBox は "0 -960 960 960"。編集せず、スクリプトから再生成する。
export const ICON_PATHS = {
${entries.join('\n')}
} as const;

export type IconName = keyof typeof ICON_PATHS;
`;
writeFileSync(join(root, 'src', 'ui', 'icons.generated.ts'), out);
mkdirSync(join(root, 'vendor', 'material-symbols'), { recursive: true });
copyFileSync(join(pkgDir, 'LICENSE'), join(root, 'vendor', 'material-symbols', 'LICENSE'));
console.log(`icons: ${NAMES.length} (${version})`);

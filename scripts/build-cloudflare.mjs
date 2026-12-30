// Cloudflare Pages（https://discordpyoko.pages.dev/）に出すものを dist/ に作る。
// GitHub Pages 用の docs/ とは、置き場所の URL（/ か /discord-streamkit-layer/）だけが違う。オフライン版の zip は docs/ のものを使う。
import { spawnSync } from 'node:child_process';
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const result = spawnSync(process.execPath, [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build'], {
  cwd: root,
  env: { ...process.env, VITE_BASE_PATH: '/', VITE_OUT_DIR: 'dist' },
  stdio: 'inherit'
});
if (result.status !== 0) process.exit(result.status || 1);
copyFileSync(join(root, 'docs', 'discordpyoko-offline.zip'), join(root, 'dist', 'discordpyoko-offline.zip'));

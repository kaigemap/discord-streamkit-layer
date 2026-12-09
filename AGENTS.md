# AGENTS.md

This file records project-specific guidance for AI coding agents working on DiscordPyoko.

## Product Context

DiscordPyoko is a practical web tool for generating custom CSS for Discord StreamKit voice overlays. It is not a marketing site. Keep the first screen focused on the actual workflow: presets, member-specific overrides, live preview, and CSS export.

The generated CSS is intended for OBS/StreamKit use. Stability across OBS Browser Source environments matters more than clever CSS.

## UI Direction

The app UI follows `DESIGN.md`, which is based on the `new-app-template` DESIGN.md (commit 7c8f85f). Read `DESIGN.md` before changing any screen.

- Filled pill buttons for the main action, outlined for secondary, link-colored text buttons; underline-and-faint-fill inputs with no corner radius; ruled lists; underline tabs that slide; segmented buttons for small option sets; icon buttons with tooltips.
- Navy-leaning neutrals (never pure black), light and dark themes via tokens in `src/style.css` `:root`. App-only values (the preview stage background) live in a separate `:root` block and do not change with the theme.
- Overlapping surfaces (header, dock, sheet, menu, toast) are slightly translucent with a faint shadow. No gradients, decorative blobs, emoji icons, or marketing copy.
- Phone width: preview on top, a floating dock (members / look / export) opens a bottom sheet. Wide: editor on the left, preview on the right, no dock.
- Keep visible text short. Explanations go in the "How to use" sheet, not on screen. Follow the `ui-wording-ja` skill for Japanese wording.
- All screen parts come from `src/ui/parts/` (`button`, `iconButton`, `field`, `switchRow`, `slider`, `colorField`, `segmented`, `tabs`, `tiles`, `chip`, `openSheet`, `showToast`, `menu`, `dock`). `npm run check` runs `scripts/check-parts.mjs`, which rejects raw `<button>`/`<input>`, hard-coded part classes, and hard-coded colors or font sizes. Escape hatch: `// parts-ok: reason`. Add missing parts to `src/ui/parts/` first.
- The `?parts` page shows every part with sample data and worst-case data (long names, empty, many items). Check it in both themes at 390px.
- Motion uses `--ease` and `--dur-*`, only `transform` and `opacity`, and stops under `prefers-reduced-motion`.
- Preserve responsive usability. On narrow screens, controls should stack without horizontal overflow, clipped labels, or clipped button text.

## CSS And Implementation

- Plain CSS is preferred. Keep app styling in `src/style.css` unless there is a clear reason to split files.
- Do not add UI libraries (or React) unless explicitly requested. Plain TypeScript and DOM only; never use `innerHTML` (Trusted Types and CSP stay on).
- The theme (`system` / light / dark) is applied by `public/theme.js` before paint and by `src/theme.ts` afterwards. The offline build inlines `theme.js` and adds its hash to the CSP.
- The app is TypeScript (Vite) under `src/`: `state/`, `css/` (generation, one file per preset), `preview/`, `ui/`, `i18n/`. Keep UI changes separate from CSS generation logic, and run `npm run check` and `npm run test` after changes.
- Visible text lives only in `src/i18n/` (ja/en). Do not use `innerHTML` (Trusted Types CSP); build DOM with `createElement`/`textContent`.
- Avoid inline styles in generated app DOM where a CSS class would be clearer. Generated overlay simulation markup may mirror StreamKit inline defaults when useful.
- Escape user-provided values before inserting them into HTML or generated CSS. User IDs, display names, and avatar URLs can contain characters that break selectors or strings.
- Prefer `data-userid` selectors for generated CSS when targeting users. `:has()` may be used only as a progressive fallback inside `@supports selector(:has(*))`, because OBS Browser Source/CEF versions can vary.
- Do not let visibility logic override theme-specific layout. For example, when restoring a hidden voice state, preserve the theme's intended `display` value instead of forcing `display: flex`.

## Reference Files

- `reference/legacy-css/` contains old hand-authored/generated CSS kept for behavior reference.
- These reference files are not used by the current app, Vite build, or GitHub Pages output.
- Do not delete or rewrite reference files as part of normal cleanup unless explicitly asked.

## Local Scratch Files

- Put throwaway, user-specific, or non-committable local files under `local/`.
- `local/` is ignored by Git and may contain test configs, temporary exports, or private examples.
- Do not commit files from `local/` unless the user explicitly asks to promote a specific file into the repository.

## Build And Pages

- Treat `index.html` and `src/` as the editable source of truth.
- Vite builds to `docs/` via `vite.config.js`.
- GitHub Pages should serve `docs/`, not `dist/`.
- `dist/` is not used in this repository.
- Do not edit `docs/` directly. Change source files, then run `npm run build` so `docs/` is regenerated.
- Run `npm run build` after changes that affect app code, CSS, HTML, or generated Pages output.

## Release Notes For Agents

- Do not deploy, push, or publish without explicit permission.
- This project has a history of accidental AI-driven deploys; treat deployment as a separate user-approved action.
- Communicate in Japanese unless the user requests otherwise.

## Working from the cloud (phone)

- Publishing with `npm run deploy` / `wrangler` does not work in a cloud session: the proxy overwrites the saved API token in `Authorization`, which breaks the upload auth (`Authorization failed [8000013]`).
- Preview builds are made by the Cloudflare Pages Git integration (every branch push is built and published at `https://<branch>.<project>.pages.dev`). If Git integration is not set up for this repository yet, tell the user and attach local screenshots (390px, 1440px, dark theme) to the PR instead.
- The user does the pre-merge check. Claude may squash-merge a PR only after the user has said it may be merged (for example in a pasted decision-board answer); never otherwise. Production publishing happens only after the user confirms.
- Background: the README of new-app-template, "PC が使えないとき（スマホだけで開発する）".

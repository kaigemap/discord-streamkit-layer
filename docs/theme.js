// 明るい表示・暗い表示を、画面を描く前に決める（設定で選んだもの。選んでいなければ端末に合わせる）。
// 決めたものは <html data-theme> に入れ、色は style.css がそれを見て変える。選び直したときは src/theme.ts が入れ直す。
// 保存のキー（discordpyoko:theme）は src/state/storage.ts と同じにする
try {
  var choice = localStorage.getItem('discordpyoko:theme');
  document.documentElement.dataset.theme = choice === 'light' || choice === 'dark' ? choice : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
} catch (e) {
  document.documentElement.dataset.theme = 'light';
}

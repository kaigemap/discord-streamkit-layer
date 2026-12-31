import { defineConfig } from 'vite'
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

function serveOfflineZip() {
  return {
    name: 'serve-offline-zip',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0]
        if (url !== '/discord-streamkit-layer/discordpyoko-offline.zip' && url !== '/discordpyoko-offline.zip') {
          next()
          return
        }

        const zipPath = resolve('docs/discordpyoko-offline.zip')
        if (!existsSync(zipPath)) {
          res.statusCode = 404
          res.end('Run npm run build first to generate discordpyoko-offline.zip')
          return
        }

        const size = statSync(zipPath).size
        res.setHeader('Content-Type', 'application/zip')
        res.setHeader('Content-Disposition', 'attachment; filename="discordpyoko-offline.zip"')
        res.setHeader('Content-Length', size)
        createReadStream(zipPath).pipe(res)
      })
    }
  }
}

// Cloudflare Pages（ルートの URL で公開）にも、docs/ にコミットしてあるオフライン版の zip を入れる。
// 出力先が docs/ だとビルドの始めに空になるので、先に読んでおく
function copyOfflineZip() {
  let zip, outDir
  return {
    name: 'copy-offline-zip',
    apply: 'build',
    configResolved(config) {
      if (config.base !== '/') return
      outDir = resolve(config.root, config.build.outDir)
      zip = readFileSync(resolve(config.root, 'docs/discordpyoko-offline.zip'))
    },
    closeBundle() {
      if (zip) writeFileSync(resolve(outDir, 'discordpyoko-offline.zip'), zip)
    }
  }
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/discord-streamkit-layer/',
  plugins: [serveOfflineZip(), copyOfflineZip()],
  build: {
    outDir: process.env.VITE_OUT_DIR || 'docs',
    rollupOptions: {
      output: {
        entryFileNames: 'assets/index.js',
        chunkFileNames: 'assets/index.js',
        assetFileNames: 'assets/index.[ext]'
      }
    }
  }
})

import { createReadStream } from 'node:fs'
import { cpSync, existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

const here = path.dirname(fileURLToPath(import.meta.url))

const MIME: Record<string, string> = {
  '.gif': 'image/gif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
}

/**
 * Делает исходную папку `images/` (загрузки пользователя) доступной игре:
 *  - в dev-сервере отдаёт файлы напрямую по /images/...
 *  - при сборке копирует их в dist/images, чтобы ни одна ссылка не билась.
 * Оптимизированные веб-версии лежат в public/media и уезжают в сборку сами.
 */
function rawImages(): Plugin {
  const root = path.resolve(here, 'images')
  return {
    name: 'serve-raw-images',
    configureServer(server) {
      server.middlewares.use('/images', (req, res, next) => {
        const rel = decodeURIComponent((req.url || '').split('?')[0])
        const file = path.join(root, rel)
        if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return next()
        res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream')
        res.setHeader('Cache-Control', 'public, max-age=3600')
        createReadStream(file).pipe(res)
      })
    },
    closeBundle() {
      if (existsSync(root)) cpSync(root, path.resolve(here, 'dist/images'), { recursive: true })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), rawImages()],
  resolve: { alias: { '@': path.resolve(here, 'src') } },
  server: { host: true, port: 5173, allowedHosts: true },
  preview: { host: true },
  build: { chunkSizeWarningLimit: 6000 },
})

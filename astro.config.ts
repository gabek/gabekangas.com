import { copyFile, mkdir } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import AstroPure from 'astro-pure'
import { defineConfig } from 'astro/config'
import config from './src/site.config'

export default defineConfig({
  site: 'https://gabekangas.com',
  publicDir: './static',
  // Astro Pure links to Search and Pagefind results without trailing slashes.
  trailingSlash: 'ignore',
  integrations: [
    AstroPure(config),
    {
      name: 'github-pages-legacy-paths',
      hooks: {
        'astro:build:done': async ({ dir, pages }) => {
          const root = fileURLToPath(dir)
          for (const { pathname } of pages) {
            if (!pathname.includes('%23')) continue
            // Astro emits %23 in directory names. GitHub Pages looks up the decoded path.
            const encoded = join(root, pathname, 'index.html')
            const decoded = join(root, pathname.replaceAll('%23', '#'), 'index.html')
            await mkdir(dirname(decoded), { recursive: true })
            await copyFile(encoded, decoded)
          }
        }
      }
    }
  ],
  markdown: { shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } } }
})

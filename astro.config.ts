import { copyFile, mkdir } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import AstroPure from 'astro-pure'
import react from '@astrojs/react'
import { defineConfig } from 'astro/config'
import config from './src/site.config'

export default defineConfig({
  site: 'https://gabekangas.com',
  publicDir: './static',
  // Keep Vite's publicDir slash-free; Astro's trailing slash breaks public-file lookup.
  vite: {
    publicDir: fileURLToPath(new URL('./static', import.meta.url)),
    resolve: {
      // Normalize Astro's malformed SSR content-map ID to the project-generated map.
      alias: [{
        find: /^.*node_modules\/astro\/dist\/content\/\.astro\/content-assets\.mjs$/,
        replacement: fileURLToPath(new URL('./.astro/content-assets.mjs', import.meta.url))
      }]
    }
  },
  // Astro Pure links to Search and Pagefind results without trailing slashes.
  trailingSlash: 'ignore',
  integrations: [
    AstroPure(config),
    react(),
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

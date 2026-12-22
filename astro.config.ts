import { copyFile, mkdir, readdir, rm } from 'node:fs/promises'
import { dirname, join, parse } from 'node:path'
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
  trailingSlash: 'ignore',
  integrations: [
    AstroPure(config),
    // Astro Pure adds its own sitemap unless one is present. src/pages/sitemap.xml.ts is the only one we want.
    { name: '@astrojs/sitemap', hooks: {} },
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
    },
    {
      name: 'unpublish-original-photos',
      hooks: {
        // Astro publishes the originals beside the resized copies that pages use. Those can carry
        // where a photo was taken, so only the copies, which have that stripped, go online.
        'astro:build:done': async ({ dir }) => {
          const assets = fileURLToPath(new URL('./_astro/', dir))
          const originals = (await readdir(new URL('./src/photos/', import.meta.url))).map(parse)
          for (const file of await readdir(assets)) {
            // An original is "name.hash.ext"; a copy is "name.hash_settings.webp".
            const isOriginal = originals.some(({ name, ext }) =>
              file.startsWith(`${name}.`) && file.endsWith(ext) && file.length === name.length + ext.length + 9)
            if (isOriginal) await rm(join(assets, file))
          }
        }
      }
    }
  ],
  markdown: { shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } } }
})

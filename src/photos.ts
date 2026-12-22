import type { ImageMetadata } from 'astro'

// Every image in src/photos is in the home page's slideshow. The ones listed here have a tile of their own;
// the rest take turns in those tiles, and are described by their file names, so name them like a caption.
const tiles: Record<string, string> = {
  'gabe-portrait.webp': 'Gabe smiling in glasses and a black shirt',
  'gabe-kitchen.webp': 'Gabe in a black cap and leather jacket, whisking a bowl of drink mix in his kitchen while reading a paperback',
  'gabe-drums.webp': 'Gabe playing a red drum kit in front of a wall of vintage record sleeves',
  'gabe-next.webp': 'Gabe standing beside a poster for the October 12th, 1988 NeXT Computer launch',
  'gabe-dj.webp': 'Gabe DJing in a red-lit booth, reaching for a Pioneer DJ player beside a Korg sampler'
}

const files = Object.entries(import.meta.glob<{ default: ImageMetadata }>(
  './photos/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}', { eager: true }
)).map(([path, { default: image }]) => ({ file: path.split('/').pop()!, image }))

export interface Photo { file: string; image: ImageMetadata; alt: string; hasTile: boolean }

export const photos: Photo[] = [
  ...Object.entries(tiles).map(([file, alt]) => {
    const found = files.find((each) => each.file === file)
    if (!found) throw new Error(`src/photos/${file} is missing`)
    return { ...found, alt, hasTile: true }
  }),
  ...files.filter(({ file }) => !(file in tiles))
    .map(({ file, image }) => ({ file, image, alt: file.replace(/\.\w+$/, ''), hasTile: false }))
]

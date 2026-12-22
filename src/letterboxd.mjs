import { getRssItems } from './rss.mjs'

const letterboxdProfile = 'https://letterboxd.com/gabekangas/'

export async function getRecentMovies() {
  try {
    const items = await getRssItems(`${letterboxdProfile}rss/`)
    const movies = []
    for (const item of items) {
      const title = item['letterboxd:filmTitle']
      const date = item['letterboxd:watchedDate']
      const url = item.link
      if (typeof title !== 'string' || !title || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          typeof url !== 'string' || !url.startsWith(`${letterboxdProfile}film/`)) continue
      const rating = Number(item['letterboxd:memberRating'])
      const poster = typeof item.description === 'string'
        ? item.description.match(/<img\s+src=["'](https:\/\/a\.ltrbxd\.com\/[^"'\s<>]+)["']/i)?.[1]
        : undefined
      movies.push({ title, date, url, poster, rating: rating >= 0.5 && rating <= 5 ? rating : undefined })
    }
    return movies.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6)
  } catch (error) {
    console.warn('Could not load the Letterboxd RSS feed:', error)
    return []
  }
}

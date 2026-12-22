import type { IntegrationUserConfig, ThemeUserConfig } from 'astro-pure/types'

export const integ: IntegrationUserConfig = {
  links: { logbook: [], applyTip: [] },
  pagefind: false,
  quote: { server: '', target: '' },
  typography: { class: 'prose text-base', blockquoteStyle: 'normal' },
  mediumZoom: { enable: false },
  waline: { enable: false }
}

export const profileLinks: { name: string; handle: string; url: string; icon?: string }[] = [
  { name: 'Email', handle: 'gabek@real-ity.com', url: 'mailto:gabek@real-ity.com', icon: 'email' },
  { name: 'Fediverse', handle: '@gabek@social.gabekangas.com', url: 'https://social.gabekangas.com/gabek', icon: 'activitypub' },
  { name: 'GitHub', handle: 'gabek', url: 'https://github.com/gabek', icon: 'github' },
  { name: 'LinkedIn', handle: 'Gabe Kangas', url: 'https://www.linkedin.com/in/gabek/', icon: 'linkedin' },
  { name: 'SoundCloud', handle: 'gabekangas', url: 'https://soundcloud.com/gabekangas', icon: 'soundcloud' },
  { name: 'Last.fm', handle: 'Gabek', url: 'https://www.last.fm/user/Gabek', icon: 'lastdotfm' },
  { name: 'Letterboxd', handle: 'gabekangas', url: 'https://letterboxd.com/gabekangas/', icon: 'letterboxd' }
]

const theme: ThemeUserConfig = {
  title: 'Gabe Kangas',
  author: 'Gabe Kangas',
  description: 'Building products you should use and listening to music you should probably hear.',
  favicon: '/favicon/favicon.ico',
  socialCard: '/images/social-card.png',
  logo: { src: '/images/8bitgabe.png', alt: 'Pixel portrait of Gabe' },
  locale: { lang: 'en-US', attrs: 'en_US', dateLocale: 'en-US', dateOptions: { timeZone: 'UTC' } },
  header: {
    menu: [
      { title: 'Blog', link: '/blog/' },
      { title: 'Projects', link: '/project/' },
      { title: 'Music', link: '/music/' },
      { title: 'Listening', link: '/listening/' },
      { title: 'Media', link: '/appearances/' },
      { title: 'About', link: '/about/' }
    ]
  },
  footer: {
    credits: false,
    year: `© ${new Date().getFullYear()}`,
    social: [
      { icon: 'github', label: 'GitHub', href: 'https://github.com/gabek' },
      { icon: 'rss', label: 'RSS', href: '/index.xml' }
    ]
  },
  content: { externalLinks: { content: '' }, blogPageSize: 10, share: [] }
}

export default { ...theme, integ }

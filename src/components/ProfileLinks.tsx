import { profileLinks } from '../site.config'

export default function ProfileLinks() {
  return (
    <section aria-labelledby="elsewhere" className="border-t pt-7">
      <h2 id="elsewhere" className="mb-3 text-xl font-medium">Find me elsewhere</h2>
      <ul className="divide-y divide-border">
        {profileLinks.map(({ name, handle, url, icon }) => (
          <li key={url} className="min-w-0">
            <a href={url} rel="me" className="profile-link flex items-center gap-3 rounded-md px-1 py-1.5 hover:outline-2 focus-visible:outline-2 outline-offset-[-2px]">
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-md font-semibold" style={{ backgroundColor: '#efd58a', color: '#2c2415' }}>
                {icon ? <svg width="18" height="18" fill="currentColor"><use href={`/images/profile-icons.svg#${icon}`} /></svg> : name.slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{name}</span>
                <span className="profile-handle block text-sm text-muted-foreground" style={{ overflowWrap: 'anywhere' }}>{handle}</span>
              </span>
              <span aria-hidden="true" className="shrink-0">↗&#xFE0E;</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getShows } from '../src/ashbury.mjs'

const show = (title, date, time = '20:00:00') => ({
  title,
  content_text: 'Venue, City',
  _ashbury: { event_date: date, event_time: time }
})

const mockFeeds = (t, upcoming, history) => {
  t.mock.method(globalThis, 'fetch', async (url) => Response.json({
    items: url.endsWith('/upcoming.json') ? upcoming : history
  }))
}

test('selects the next plan and three most recent shows in local show order', async (t) => {
  mockFeeds(t, [show('Later that night', '2027-03-21'), show('Next show', '2027-03-21', '19:30:00')], [
    show('Too old', '2026-10-01'), show('Third', '2026-11-10'), {},
    show('Most recent', '2026-11-30'), show('Second', '2026-11-23')
  ])
  const { next, recent } = await getShows()
  assert.equal(next.title, 'Next show')
  assert.deepEqual(recent.map(({ title }) => title), ['Most recent', 'Second', 'Third'])
})

test('no upcoming plans still leaves history visible', async (t) => {
  mockFeeds(t, [], [show('Past show', '2026-11-30')])
  const { next, recent } = await getShows()
  assert.equal(next, undefined)
  assert.equal(recent[0].title, 'Past show')
})

test('one unavailable feed does not discard the other', async (t) => {
  t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async (url) => url.endsWith('/history.json')
    ? new Response(null, { status: 503 })
    : Response.json({ items: [show('Next show', '2027-03-21')] }))
  const { next, recent } = await getShows()
  assert.equal(next.title, 'Next show')
  assert.deepEqual(recent, [])
})

test('uses a verified venue listing when the next show has no Ashbury link', async (t) => {
  const upcoming = {
    ...show('VNV Nation', '2027-03-21'),
    id: '6c89ec29-2756-4c94-9bd3-5392b2e64e01'
  }
  mockFeeds(t, [upcoming], [])
  assert.equal((await getShows()).next.url, 'https://www.augusthallsf.com/tm-event/vnv-nation-an-evening-with/')
  upcoming.url = `https://ashbury.app/go/events/${upcoming.id}/`
  assert.equal((await getShows()).next.url, upcoming.url)
})

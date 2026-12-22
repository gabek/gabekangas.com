import assert from 'node:assert/strict'
import test from 'node:test'
import { toRecords } from '../src/discogs.mjs'

const item = (id, date_added, basic_information) => ({ id, date_added, basic_information })

test('toRecords keeps the newest valid releases and cleans artist names', () => {
  const records = toRecords([
    item(1, '2026-01-01T00:00:00-08:00', { title: 'Old', year: 0, cover_image: 'https://st.discogs.com/images/spacer.gif', artists: [{ name: 'Ministry (2)' }] }),
    { id: 'broken' },
    item(2, '2026-03-01T00:00:00-08:00', { title: 'New', year: 1997, cover_image: 'https://i.discogs.com/a.jpg', thumb: 'https://i.discogs.com/a-small.jpg', artists: [{ name: 'A' }, { name: 'B' }] })
  ], 2)
  assert.deepEqual(records, [
    { title: 'New', artist: 'A, B', year: 1997, cover: 'https://i.discogs.com/a.jpg', thumb: 'https://i.discogs.com/a-small.jpg', url: 'https://www.discogs.com/release/2' },
    { title: 'Old', artist: 'Ministry', year: undefined, cover: undefined, thumb: undefined, url: 'https://www.discogs.com/release/1' }
  ])
})

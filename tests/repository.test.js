import assert from 'node:assert/strict'
import { after, beforeEach, describe, it } from 'node:test'

import { createMemoryRepository } from '../src/repositories/memory.js'
import { createSqliteRepository } from '../src/repositories/sqlite.js'
import { SAMPLE_CONTACTS, seedIfEmpty } from '../src/seed.js'

const implementations = {
  memory: () => createMemoryRepository(),
  sqlite: () => createSqliteRepository(':memory:'),
}

const page = { limit: 20, offset: 0 }
const defaults = { email: null, phone: null, company: null, notes: null, favorite: false }

for (const [name, create] of Object.entries(implementations)) {
  describe(`${name} repository`, () => {
    let repo
    beforeEach(() => {
      repo?.close?.()
      repo = create()
      seedIfEmpty(repo)
    })
    after(() => repo?.close?.())

    it('creates contacts with ids and timestamps', () => {
      const contact = repo.create({ ...defaults, name: 'Ato', phone: '600 000 000' })
      assert.match(contact.id, /^[0-9a-f-]{36}$/)
      assert.equal(contact.createdAt, contact.updatedAt)
      assert.deepEqual(repo.get(contact.id), contact)
    })

    it('lists sorted by name with pagination', () => {
      const { items, total } = repo.list({ limit: 2, offset: 1 })
      assert.equal(total, SAMPLE_CONTACTS.length)
      assert.deepEqual(items.map((c) => c.name), ['Alan Turing', 'Grace Hopper'])
    })

    it('sorts descending and by other fields', async () => {
      assert.equal(repo.list({ ...page, order: 'desc' }).items[0].name, 'Margaret Hamilton')
      await new Promise((resolve) => setTimeout(resolve, 5))
      const created = repo.create({ ...defaults, name: 'Zed', email: 'z@example.com' })
      assert.equal(repo.list({ ...page, sort: 'createdAt', order: 'desc' }).items[0].id, created.id)
    })

    it('searches name, email, phone and company case-insensitively', () => {
      assert.deepEqual(repo.list({ ...page, q: 'HOPPER' }).items.map((c) => c.name), ['Grace Hopper'])
      assert.deepEqual(repo.list({ ...page, q: 'bletchley' }).items.map((c) => c.name), ['Alan Turing'])
      assert.deepEqual(repo.list({ ...page, q: '555 0106' }).items.map((c) => c.name), ['Hedy Lamarr'])
    })

    it('treats LIKE wildcards literally', () => {
      repo.create({ ...defaults, name: '100% Real', email: 'real@example.com' })
      assert.deepEqual(repo.list({ ...page, q: '%' }).items.map((c) => c.name), ['100% Real'])
      assert.equal(repo.list({ ...page, q: '_' }).total, 0)
    })

    it('filters favourites', () => {
      assert.deepEqual(repo.list({ ...page, favorite: true }).items.map((c) => c.name), ['Ada Lovelace', 'Grace Hopper'])
      assert.equal(repo.list({ ...page, favorite: false }).total, 4)
    })

    it('replaces fields and keeps createdAt', async () => {
      const [ada] = repo.list({ ...page, q: 'ada' }).items
      await new Promise((resolve) => setTimeout(resolve, 5))
      const updated = repo.replace(ada.id, { company: null, favorite: false })
      assert.equal(updated.company, null)
      assert.equal(updated.name, 'Ada Lovelace')
      assert.equal(updated.createdAt, ada.createdAt)
      assert.ok(updated.updatedAt > ada.updatedAt)
      assert.deepEqual(repo.get(ada.id), updated)
      assert.equal(repo.replace('00000000-0000-4000-8000-000000000000', { name: 'x' }), null)
    })

    it('removes contacts', () => {
      const [first] = repo.list({ ...page, limit: 1 }).items
      assert.equal(repo.remove(first.id), true)
      assert.equal(repo.get(first.id), null)
      assert.equal(repo.remove(first.id), false)
    })

    it('seeds only an empty store', () => {
      assert.equal(seedIfEmpty(repo), 0)
    })
  })
}

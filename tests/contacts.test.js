import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'

import { createMemoryRepository } from '../src/repositories/memory.js'
import { seedIfEmpty } from '../src/seed.js'
import { GRACE, startServer } from './helpers.js'

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000'

describe('contacts API', () => {
  let api
  before(async () => {
    api = await startServer()
  })
  beforeEach(() => {
    for (const c of api.repository.list({ limit: 1000, offset: 0 }).items) api.repository.remove(c.id)
    seedIfEmpty(api.repository)
  })
  after(() => api.close())

  const problem = async (response, status, title) => {
    assert.equal(response.status, status)
    assert.match(response.headers.get('content-type'), /application\/problem\+json/)
    const body = await response.json()
    assert.equal(body.status, status)
    assert.equal(body.title, title)
    return body
  }

  describe('POST /api/contacts', () => {
    it('creates a contact and returns its location', async () => {
      const response = await api.request('/api/contacts', { method: 'POST', body: GRACE })
      assert.equal(response.status, 201)
      const { data } = await response.json()
      assert.equal(response.headers.get('location'), `/api/contacts/${data.id}`)
      assert.deepEqual(
        { name: data.name, email: data.email, notes: data.notes, favorite: data.favorite },
        { name: 'Grace Hopper', email: 'grace@example.com', notes: null, favorite: false },
      )
    })

    it('trims text and stores empty strings as null', async () => {
      const response = await api.request('/api/contacts', {
        method: 'POST',
        body: { name: '  Ato  ', phone: ' 600 000 000 ', email: '', company: '' },
      })
      const { data } = await response.json()
      assert.equal(data.name, 'Ato')
      assert.equal(data.phone, '600 000 000')
      assert.equal(data.email, null)
      assert.equal(data.company, null)
    })

    it('reports every invalid field', async () => {
      const response = await api.request('/api/contacts', { method: 'POST', body: { name: '', email: 'nope', phone: 'abc', extra: 1 } })
      const body = await problem(response, 400, 'Validation failed')
      assert.deepEqual(
        body.errors.map((e) => e.field),
        ['name', 'email', 'phone', null],
      )
    })

    it('needs a phone or an email', async () => {
      const response = await api.request('/api/contacts', { method: 'POST', body: { name: 'Nobody' } })
      const body = await problem(response, 400, 'Validation failed')
      assert.deepEqual(body.errors, [{ field: 'phone', message: 'Provide a phone or an email' }])
    })

    it('rejects malformed JSON and oversized bodies', async () => {
      await problem(await api.request('/api/contacts', { method: 'POST', body: '{"name":' }), 400, 'Malformed JSON')
      const big = { name: 'Big', email: 'big@example.com', notes: 'x'.repeat(11_000) }
      await problem(await api.request('/api/contacts', { method: 'POST', body: big }), 413, 'Payload Too Large')
    })
  })

  describe('GET /api/contacts', () => {
    it('paginates', async () => {
      const response = await api.request('/api/contacts?limit=4&page=2')
      const { data, meta } = await response.json()
      assert.deepEqual(meta, { page: 2, limit: 4, total: 6, pages: 2 })
      assert.equal(data.length, 2)
    })

    it('searches, filters and sorts', async () => {
      const search = await (await api.request('/api/contacts?q=mit')).json()
      assert.deepEqual(search.data.map((c) => c.name), ['Margaret Hamilton'])
      const favorites = await (await api.request('/api/contacts?favorite=true&order=desc')).json()
      assert.deepEqual(favorites.data.map((c) => c.name), ['Grace Hopper', 'Ada Lovelace'])
    })

    it('validates the query', async () => {
      const body = await problem(await api.request('/api/contacts?limit=500&sort=age'), 400, 'Validation failed')
      assert.deepEqual(body.errors.map((e) => e.field), ['limit', 'sort'])
    })
  })

  describe('GET /api/contacts/:id', () => {
    it('returns one contact', async () => {
      const { data: created } = await (await api.request('/api/contacts', { method: 'POST', body: GRACE })).json()
      const { data } = await (await api.request(`/api/contacts/${created.id}`)).json()
      assert.deepEqual(data, created)
    })

    it('answers 404 for unknown ids and 400 for invalid ones', async () => {
      await problem(await api.request(`/api/contacts/${UNKNOWN_ID}`), 404, 'Not Found')
      const body = await problem(await api.request('/api/contacts/123'), 400, 'Validation failed')
      assert.deepEqual(body.errors, [{ field: 'id', message: 'Invalid contact id' }])
    })
  })

  describe('updates', () => {
    let id
    beforeEach(async () => {
      id = (await (await api.request('/api/contacts', { method: 'POST', body: { ...GRACE, notes: 'COBOL', favorite: true } })).json()).data.id
    })

    it('PATCH changes only the fields sent', async () => {
      const { data } = await (await api.request(`/api/contacts/${id}`, { method: 'PATCH', body: { favorite: false } })).json()
      assert.equal(data.favorite, false)
      assert.equal(data.notes, 'COBOL')
    })

    it('PATCH cannot leave a contact without phone and email', async () => {
      await api.request(`/api/contacts/${id}`, { method: 'PATCH', body: { phone: null } })
      const response = await api.request(`/api/contacts/${id}`, { method: 'PATCH', body: { email: null } })
      await problem(response, 400, 'Validation failed')
    })

    it('PUT replaces the whole contact', async () => {
      const { data } = await (await api.request(`/api/contacts/${id}`, { method: 'PUT', body: { name: 'Grace', email: 'g@example.com' } })).json()
      assert.deepEqual(
        { name: data.name, phone: data.phone, notes: data.notes, favorite: data.favorite },
        { name: 'Grace', phone: null, notes: null, favorite: false },
      )
    })

    it('answer 404 for unknown contacts', async () => {
      await problem(await api.request(`/api/contacts/${UNKNOWN_ID}`, { method: 'PATCH', body: { favorite: true } }), 404, 'Not Found')
      await problem(await api.request(`/api/contacts/${UNKNOWN_ID}`, { method: 'PUT', body: GRACE }), 404, 'Not Found')
    })
  })

  describe('DELETE /api/contacts/:id', () => {
    it('deletes once, then answers 404', async () => {
      const { data } = await (await api.request('/api/contacts', { method: 'POST', body: GRACE })).json()
      const deleted = await api.request(`/api/contacts/${data.id}`, { method: 'DELETE' })
      assert.equal(deleted.status, 204)
      assert.equal(await deleted.text(), '')
      await problem(await api.request(`/api/contacts/${data.id}`, { method: 'DELETE' }), 404, 'Not Found')
    })
  })

  describe('platform', () => {
    it('answers unknown routes with a problem', async () => {
      await problem(await api.request('/nope'), 404, 'Not Found')
    })

    it('reports health', async () => {
      const body = await (await api.request('/health')).json()
      assert.equal(body.status, 'ok')
    })

    it('sends security and CORS headers', async () => {
      const response = await api.request('/api/contacts', { headers: { Origin: 'https://example.com' } })
      assert.equal(response.headers.get('x-powered-by'), null)
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
      assert.match(response.headers.get('content-security-policy'), /default-src 'self'/)
      assert.equal(response.headers.get('access-control-allow-origin'), '*')
    })
  })
})

describe('CORS allow list', () => {
  it('only reflects allowed origins', async () => {
    const api = await startServer({ corsOrigins: ['https://atoperez.dev'] })
    try {
      const allowed = await api.request('/health', { headers: { Origin: 'https://atoperez.dev' } })
      assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://atoperez.dev')
      const blocked = await api.request('/health', { headers: { Origin: 'https://evil.example' } })
      assert.equal(blocked.headers.get('access-control-allow-origin'), null)
    } finally {
      await api.close()
    }
  })
})

describe('rate limiting', () => {
  it('answers 429 with RateLimit headers once the quota is spent', async () => {
    const api = await startServer({ repository: createMemoryRepository(), rateLimit: 2 })
    try {
      const first = await api.request('/api/contacts')
      assert.match(first.headers.get('ratelimit'), /r=1/)
      await api.request('/api/contacts')
      const limited = await api.request('/api/contacts')
      assert.equal(limited.status, 429)
      assert.equal((await limited.json()).title, 'Too Many Requests')
      assert.equal((await api.request('/health')).status, 200, '/health is not rate limited')
    } finally {
      await api.close()
    }
  })
})

import { newContact } from './contact.js'

/** In-memory repository, used by tests and as a zero-setup fallback. */
export function createMemoryRepository(seed = []) {
  /** @type {Map<string, import('./contact.js').Contact>} */
  const contacts = new Map(seed.map((c) => [c.id, structuredClone(c)]))

  const matches = (contact, q) =>
    [contact.name, contact.email, contact.phone, contact.company].some((field) => field?.toLowerCase().includes(q))

  return {
    list({ q, favorite, sort = 'name', order = 'asc', limit, offset }) {
      const needle = q?.trim().toLowerCase()
      let items = [...contacts.values()]
      if (needle) items = items.filter((c) => matches(c, needle))
      if (favorite !== undefined) items = items.filter((c) => c.favorite === favorite)
      const direction = order === 'desc' ? -1 : 1
      items.sort((a, b) => direction * String(a[sort]).localeCompare(String(b[sort]), 'es', { sensitivity: 'base' }))
      return { items: items.slice(offset, offset + limit).map((c) => structuredClone(c)), total: items.length }
    },
    get: (id) => structuredClone(contacts.get(id) ?? null),
    create(input) {
      const contact = newContact(input)
      contacts.set(contact.id, contact)
      return structuredClone(contact)
    },
    replace(id, input) {
      const existing = contacts.get(id)
      if (!existing) return null
      const updated = { ...existing, ...input, id, createdAt: existing.createdAt, updatedAt: new Date().toISOString() }
      contacts.set(id, updated)
      return structuredClone(updated)
    },
    remove: (id) => contacts.delete(id),
  }
}

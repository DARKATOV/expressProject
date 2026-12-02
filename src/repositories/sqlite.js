import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

import { newContact } from './contact.js'

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS contacts (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    email      TEXT,
    phone      TEXT,
    company    TEXT,
    notes      TEXT,
    favorite   INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS contacts_name ON contacts (name COLLATE NOCASE);
`

const SORT_COLUMNS = { name: 'name COLLATE NOCASE', createdAt: 'created_at', updatedAt: 'updated_at' }

const toContact = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  phone: row.phone,
  company: row.company,
  notes: row.notes,
  favorite: row.favorite === 1,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const escapeLike = (text) => text.replace(/[\\%_]/g, (char) => `\\${char}`)

/**
 * SQLite repository on Node's built-in driver (no native modules).
 * @param {string} path file path or ':memory:'
 */
export function createSqliteRepository(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec('PRAGMA journal_mode = WAL;')
  db.exec(SCHEMA)

  const statements = {
    get: db.prepare('SELECT * FROM contacts WHERE id = ?'),
    insert: db.prepare(`
      INSERT INTO contacts (id, name, email, phone, company, notes, favorite, created_at, updated_at)
      VALUES (:id, :name, :email, :phone, :company, :notes, :favorite, :createdAt, :updatedAt)`),
    replace: db.prepare(`
      UPDATE contacts
      SET name = :name, email = :email, phone = :phone, company = :company, notes = :notes,
          favorite = :favorite, updated_at = :updatedAt
      WHERE id = :id`),
    remove: db.prepare('DELETE FROM contacts WHERE id = ?'),
  }

  const params = (contact) => ({ ...contact, favorite: contact.favorite ? 1 : 0 })

  return {
    list({ q, favorite, sort = 'name', order = 'asc', limit, offset }) {
      const where = []
      const values = {}
      if (q?.trim()) {
        where.push(`(name LIKE :q ESCAPE '\\' OR email LIKE :q ESCAPE '\\' OR phone LIKE :q ESCAPE '\\' OR company LIKE :q ESCAPE '\\')`)
        values.q = `%${escapeLike(q.trim())}%`
      }
      if (favorite !== undefined) {
        where.push('favorite = :favorite')
        values.favorite = favorite ? 1 : 0
      }
      const filter = where.length ? `WHERE ${where.join(' AND ')}` : ''
      const column = SORT_COLUMNS[sort] ?? SORT_COLUMNS.name
      const direction = order === 'desc' ? 'DESC' : 'ASC'
      const rows = db
        .prepare(`SELECT * FROM contacts ${filter} ORDER BY ${column} ${direction}, id LIMIT :limit OFFSET :offset`)
        .all({ ...values, limit, offset })
      const { total } = db.prepare(`SELECT COUNT(*) AS total FROM contacts ${filter}`).get(values)
      return { items: rows.map(toContact), total }
    },
    get(id) {
      const row = statements.get.get(id)
      return row ? toContact(row) : null
    },
    create(input) {
      const contact = newContact(input)
      statements.insert.run(params(contact))
      return contact
    },
    replace(id, input) {
      const existing = this.get(id)
      if (!existing) return null
      const updated = { ...existing, ...input, id, updatedAt: new Date().toISOString() }
      const { createdAt: _createdAt, ...changes } = params(updated)
      statements.replace.run(changes)
      return updated
    },
    remove: (id) => statements.remove.run(id).changes > 0,
    close: () => db.close(),
  }
}

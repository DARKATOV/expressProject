import { createMemoryRepository } from './memory.js'

/**
 * Picks the storage from DATABASE_PATH: a SQLite file (default
 * data/contacts.db), ':memory:' for an ephemeral SQLite database, or
 * 'memory' for the plain in-memory repository.
 */
export async function createRepository(path = process.env.DATABASE_PATH ?? 'data/contacts.db') {
  if (path === 'memory') return createMemoryRepository()
  const { createSqliteRepository } = await import('./sqlite.js')
  return createSqliteRepository(path)
}

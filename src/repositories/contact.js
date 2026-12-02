import { randomUUID } from 'node:crypto'

/**
 * @typedef {object} Contact
 * @property {string} id
 * @property {string} name
 * @property {string | null} email
 * @property {string | null} phone
 * @property {string | null} company
 * @property {string | null} notes
 * @property {boolean} favorite
 * @property {string} createdAt ISO 8601
 * @property {string} updatedAt ISO 8601
 *
 * @typedef {Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>} ContactInput
 *
 * @typedef {object} ListQuery
 * @property {string} [q] text searched in name, email, phone and company
 * @property {boolean} [favorite]
 * @property {'name' | 'createdAt' | 'updatedAt'} [sort]
 * @property {'asc' | 'desc'} [order]
 * @property {number} limit
 * @property {number} offset
 *
 * @typedef {object} ContactRepository
 * @property {(query: ListQuery) => { items: Contact[], total: number }} list
 * @property {(id: string) => Contact | null} get
 * @property {(input: ContactInput) => Contact} create
 * @property {(id: string, input: ContactInput) => Contact | null} replace
 * @property {(id: string) => boolean} remove
 * @property {() => void} [close]
 */

export const EMPTY_CONTACT = { email: null, phone: null, company: null, notes: null, favorite: false }

/** @param {ContactInput} input @returns {Contact} */
export function newContact(input, now = new Date().toISOString()) {
  return { id: randomUUID(), ...EMPTY_CONTACT, ...input, createdAt: now, updatedAt: now }
}

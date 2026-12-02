import { Router } from 'express'

import { notFound } from '../errors.js'
import { assertReachable, contactInput, contactParams, contactPatch, listQuery } from '../schemas.js'

/** @param {import('../repositories/contact.js').ContactRepository} repository */
export function contactsRouter(repository) {
  const router = Router()

  const find = (id) => {
    const contact = repository.get(contactParams.parse({ id }).id)
    if (!contact) throw notFound('Contact')
    return contact
  }

  router.get('/', (req, res) => {
    const { page, limit, ...filters } = listQuery.parse(req.query)
    const { items, total } = repository.list({ ...filters, limit, offset: (page - 1) * limit })
    res.json({ data: items, meta: { page, limit, total, pages: Math.ceil(total / limit) } })
  })

  router.get('/:id', (req, res) => {
    res.json({ data: find(req.params.id) })
  })

  router.post('/', (req, res) => {
    const contact = repository.create(contactInput.parse(req.body ?? {}))
    res.status(201).location(`${req.baseUrl}/${contact.id}`).json({ data: contact })
  })

  router.put('/:id', (req, res) => {
    const { id } = find(req.params.id)
    res.json({ data: repository.replace(id, contactInput.parse(req.body ?? {})) })
  })

  router.patch('/:id', (req, res) => {
    const existing = find(req.params.id)
    const changes = contactPatch.parse(req.body ?? {})
    const { id, createdAt, updatedAt, ...current } = existing
    assertReachable({ ...current, ...changes })
    res.json({ data: repository.replace(id, changes) })
  })

  router.delete('/:id', (req, res) => {
    const { id } = find(req.params.id)
    repository.remove(id)
    res.status(204).end()
  })

  return router
}

import { Router } from 'express'

const FIELDS = ['name', 'email', 'phone', 'company', 'notes', 'favorite']

const pick = (body) => Object.fromEntries(FIELDS.filter((f) => body?.[f] !== undefined).map((f) => [f, body[f]]))

/** @param {import('../repositories/contact.js').ContactRepository} repository */
export function contactsRouter(repository) {
  const router = Router()

  router.get('/', (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100)
    const page = Math.max(Number(req.query.page) || 1, 1)
    const favorite = req.query.favorite === undefined ? undefined : req.query.favorite === 'true'
    const { items, total } = repository.list({
      q: req.query.q,
      favorite,
      sort: req.query.sort,
      order: req.query.order,
      limit,
      offset: (page - 1) * limit,
    })
    res.json({ data: items, meta: { page, limit, total, pages: Math.ceil(total / limit) } })
  })

  router.get('/:id', (req, res) => {
    const contact = repository.get(req.params.id)
    if (!contact) return res.status(404).json({ message: 'Contact not found' })
    res.json({ data: contact })
  })

  router.post('/', (req, res) => {
    const input = pick(req.body)
    if (!input.name || (!input.phone && !input.email)) {
      return res.status(400).json({ message: 'name and a phone or email are required' })
    }
    const contact = repository.create(input)
    res.status(201).location(`${req.baseUrl}/${contact.id}`).json({ data: contact })
  })

  router.patch('/:id', (req, res) => {
    const contact = repository.replace(req.params.id, pick(req.body))
    if (!contact) return res.status(404).json({ message: 'Contact not found' })
    res.json({ data: contact })
  })

  router.put('/:id', (req, res) => {
    const input = pick(req.body)
    if (!input.name || (!input.phone && !input.email)) {
      return res.status(400).json({ message: 'name and a phone or email are required' })
    }
    const contact = repository.replace(req.params.id, { email: null, phone: null, company: null, notes: null, favorite: false, ...input })
    if (!contact) return res.status(404).json({ message: 'Contact not found' })
    res.json({ data: contact })
  })

  router.delete('/:id', (req, res) => {
    if (!repository.remove(req.params.id)) return res.status(404).json({ message: 'Contact not found' })
    res.status(204).end()
  })

  return router
}

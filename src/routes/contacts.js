import { Router } from 'express'

export function contactsRouter() {
  const router = Router()

  router.get('/', (req, res) => res.json({ message: 'Get all contacts' }))
  router.get('/:id', (req, res) => res.json({ message: `Get contact for ${req.params.id}` }))
  router.post('/', (req, res) => {
    const { name, phone } = req.body ?? {}
    if (!name || !phone) return res.status(400).json({ message: 'Name and phone are required' })
    res.status(201).json({ message: 'Add a new contact' })
  })
  router.put('/:id', (req, res) => res.json({ message: `Update contact for ${req.params.id}` }))
  router.delete('/:id', (req, res) => res.json({ message: `Delete contact for ${req.params.id}` }))

  return router
}

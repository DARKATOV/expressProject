import express from 'express'

import { contactsRouter } from './routes/contacts.js'

/** Builds the Express app without listening, so tests can use it directly. */
export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json())
  app.use('/api/contacts', contactsRouter())
  return app
}

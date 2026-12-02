import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'

import { docsRouter } from './docs.js'
import { errorHandler, notFound, sendProblem } from './errors.js'
import { contactsRouter } from './routes/contacts.js'

/**
 * @typedef {object} AppOptions
 * @property {import('./repositories/contact.js').ContactRepository} repository
 * @property {string[] | '*'} [corsOrigins] allowed origins (default: any)
 * @property {number} [rateLimit] requests per minute and client (0 disables it)
 * @property {boolean | number | string} [trustProxy] Express "trust proxy" setting
 */

/**
 * Builds the Express app without listening, so tests can use it directly.
 * @param {AppOptions} options
 */
export function createApp({ repository, corsOrigins = '*', rateLimit: perMinute = 120, trustProxy = false }) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', trustProxy)

  app.use(helmet())
  app.use(cors({ origin: corsOrigins === '*' ? '*' : corsOrigins, exposedHeaders: ['Location', 'RateLimit', 'RateLimit-Policy'] }))
  app.use(express.json({ limit: '10kb' }))

  app.get('/health', (req, res) => res.json({ status: 'ok', uptime: Math.round(process.uptime()) }))
  app.get('/', (req, res) => res.redirect('/docs/'))
  app.use(docsRouter())

  if (perMinute > 0) {
    app.use(
      '/api',
      rateLimit({
        windowMs: 60_000,
        limit: perMinute,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        handler: (req, res) =>
          sendProblem(res, 429, { title: 'Too Many Requests', detail: `Limit of ${perMinute} requests per minute exceeded.` }),
      }),
    )
  }

  app.use('/api/contacts', contactsRouter(repository))

  app.use((req, res, next) => next(notFound('Route')))
  app.use(errorHandler)
  return app
}

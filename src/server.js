import { createApp } from './app.js'
import { createRepository } from './repositories/index.js'
import { seedIfEmpty } from './seed.js'

const port = Number(process.env.PORT ?? 5000)
const repository = await createRepository()
if (process.env.SEED === 'true') {
  const added = seedIfEmpty(repository)
  if (added) console.log(`Seeded ${added} sample contacts`)
}

const corsOrigins = process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim()) : '*'
const trustProxy = process.env.TRUST_PROXY === undefined ? false : Number.isNaN(Number(process.env.TRUST_PROXY)) ? process.env.TRUST_PROXY : Number(process.env.TRUST_PROXY)
const app = createApp({
  repository,
  corsOrigins,
  rateLimit: Number(process.env.RATE_LIMIT ?? 120),
  trustProxy,
})

const server = app.listen(port, () => {
  console.log(`Contacts API listening on http://localhost:${port}`)
})

// Finish in-flight requests and close the database before exiting (Docker sends SIGTERM).
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () =>
    server.close(() => {
      repository.close?.()
      process.exit(0)
    }),
  )
}

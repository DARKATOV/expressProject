import { createApp } from './app.js'
import { createRepository } from './repositories/index.js'
import { seedIfEmpty } from './seed.js'

const port = Number(process.env.PORT ?? 5000)
const repository = await createRepository()
if (process.env.SEED === 'true') {
  const added = seedIfEmpty(repository)
  if (added) console.log(`Seeded ${added} sample contacts`)
}

const server = createApp({ repository }).listen(port, () => {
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

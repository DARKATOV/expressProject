import { createApp } from './app.js'

const port = Number(process.env.PORT ?? 5000)

const server = createApp().listen(port, () => {
  console.log(`Contacts API listening on http://localhost:${port}`)
})

// Finish in-flight requests before exiting (Docker sends SIGTERM).
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => server.close(() => process.exit(0)))
}

import { createApp } from '../src/app.js'
import { createMemoryRepository } from '../src/repositories/memory.js'

/**
 * Starts the app on a random port.
 * @param {Partial<import('../src/app.js').AppOptions>} [options]
 */
export async function startServer(options = {}) {
  const repository = options.repository ?? createMemoryRepository()
  const app = createApp({ rateLimit: 0, ...options, repository })
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s))
  })
  const url = `http://127.0.0.1:${server.address().port}`
  return {
    url,
    repository,
    /** fetch() relative to the server, sending JSON bodies. */
    request(path, { body, headers, ...init } = {}) {
      return fetch(url + path, {
        ...init,
        headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
      })
    },
    close: () => new Promise((resolve) => server.close(resolve)),
  }
}

export const GRACE = { name: 'Grace Hopper', email: 'grace@example.com', phone: '+1 202 555 0103', company: 'US Navy' }

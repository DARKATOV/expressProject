import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import express, { Router } from 'express'
import helmet from 'helmet'
import { parse } from 'yaml'

const specPath = fileURLToPath(new URL('../openapi.yaml', import.meta.url))
const docsDir = fileURLToPath(new URL('../docs/', import.meta.url))

/** The OpenAPI contract, parsed once. */
export const openApiYaml = readFileSync(specPath, 'utf8')
export const openApi = parse(openApiYaml)

const SCALAR_CDN = 'https://cdn.jsdelivr.net'

/** Serves the contract (/openapi.json, /openapi.yaml) and its reference (/docs). */
export function docsRouter() {
  const router = Router()
  const sendYaml = (req, res) => res.type('application/yaml').send(openApiYaml)

  router.get('/openapi.json', (req, res) => res.json(openApi))
  router.get('/openapi.yaml', sendYaml)
  router.get('/docs/openapi.yaml', sendYaml)
  router.use(
    '/docs',
    helmet.contentSecurityPolicy({
      directives: {
        'script-src': ["'self'", SCALAR_CDN],
        'connect-src': ["'self'", SCALAR_CDN],
        'img-src': ["'self'", 'data:', 'https:'],
        'worker-src': ["'self'", 'blob:'],
      },
    }),
    express.static(docsDir),
  )
  return router
}

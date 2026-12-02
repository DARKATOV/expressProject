import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'

import { openApi } from '../src/docs.js'
import { GRACE, startServer } from './helpers.js'

const METHODS = ['get', 'post', 'put', 'patch', 'delete']

describe('OpenAPI contract', () => {
  let api
  let contactId
  before(async () => {
    api = await startServer()
    contactId = (await (await api.request('/api/contacts', { method: 'POST', body: GRACE })).json()).data.id
  })
  after(() => api.close())

  it('is OpenAPI 3.1 and served as JSON and YAML', async () => {
    assert.match(openApi.openapi, /^3\.1\./)
    assert.deepEqual(await (await api.request('/openapi.json')).json(), openApi)
    const yaml = await api.request('/openapi.yaml')
    assert.match(yaml.headers.get('content-type'), /yaml/)
  })

  const operations = Object.entries(openApi.paths).flatMap(([path, item]) =>
    METHODS.filter((method) => item[method]).map((method) => ({ path, method, operation: item[method] })),
  )

  for (const { path, method, operation } of operations) {
    it(`${method.toUpperCase()} ${path} is implemented with a documented status`, async () => {
      const url = path.replace('{id}', contactId)
      const example = operation.requestBody?.content['application/json']?.example ?? GRACE
      const response = await api.request(url, { method: method.toUpperCase(), body: operation.requestBody ? example : undefined })
      assert.ok(String(response.status) in operation.responses, `${response.status} not documented for ${method} ${path}`)
      assert.ok(response.status < 400, `${method} ${path} answered ${response.status}`)
    })
  }

  it('documents every contact field the API returns', async () => {
    const { data } = await (await api.request('/api/contacts', { method: 'POST', body: GRACE })).json()
    const documented = openApi.components.schemas.Contact.allOf[1].required
    assert.deepEqual(Object.keys(data).sort(), [...documented].sort())
  })

  it('serves the reference under a CSP that only allows the Scalar CDN', async () => {
    const response = await api.request('/docs/')
    assert.equal(response.status, 200)
    assert.match(await response.text(), /@scalar\/api-reference@1\.79\.0/)
    const csp = response.headers.get('content-security-policy')
    assert.match(csp, /script-src 'self' https:\/\/cdn\.jsdelivr\.net/)
    assert.doesNotMatch(csp, /unsafe-inline[^;]*script|script-src[^;]*unsafe-inline/)
    assert.equal((await api.request('/docs/openapi.yaml')).status, 200)
  })
})

<h1 align="center">Contacts API</h1>

<p align="center">
  A production-ready REST API for contacts built with <strong>Express 5</strong>, <strong>Zod 4</strong> and SQLite on Node's built-in <code>node:sqlite</code>.<br>
  <a href="https://darkatov.github.io/expressProject/"><strong>API reference »</strong></a>
</p>

<p align="center">
  <a href="https://github.com/DARKATOV/expressProject/actions/workflows/ci.yml"><img src="https://github.com/DARKATOV/expressProject/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/Node.js-22%20%7C%2024-5FA04E?logo=nodedotjs&logoColor=fff" alt="Node.js 22 and 24">
  <img src="https://img.shields.io/badge/Express-5-000?logo=express" alt="Express 5">
  <img src="https://img.shields.io/badge/OpenAPI-3.1-6BA539?logo=openapiinitiative&logoColor=fff" alt="OpenAPI 3.1">
  <img src="https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=fff" alt="Docker">
</p>

<p align="center">
  <img src="screenshots/create-contact.webp" width="820" alt="Interactive API reference showing the create contact operation">
</p>

## Features

- **Full CRUD** for contacts with the right status codes (`201` + `Location`, `204`, `404`) and `PATCH` vs `PUT` semantics.
- **Search, filters, sorting and pagination**: `?q=hopper&favorite=true&sort=name&order=desc&page=2&limit=10`.
- **Validation with Zod 4**: strict bodies, trimmed text, empty strings stored as `null`, and a name plus a phone or an email.
- **Errors as [RFC 9457 Problem Details](https://www.rfc-editor.org/rfc/rfc9457)** (`application/problem+json`) with one entry per invalid field.
- **Security**: helmet headers, configurable CORS, 10 kB body limit and per-client rate limiting with IETF `RateLimit` headers.
- **SQLite with zero native modules** through `node:sqlite`, or an in-memory store for tests and demos.
- **OpenAPI 3.1 contract** served at `/openapi.json` and as an interactive reference at `/docs`, checked by the tests.
- **Docker image**: multi-stage, non-root, persistent volume and healthcheck.

## Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/contacts` | List with `q`, `favorite`, `sort`, `order`, `page`, `limit` |
| `POST` | `/api/contacts` | Create |
| `GET` | `/api/contacts/{id}` | Read one |
| `PUT` | `/api/contacts/{id}` | Replace |
| `PATCH` | `/api/contacts/{id}` | Update some fields |
| `DELETE` | `/api/contacts/{id}` | Delete |
| `GET` | `/health` | Health check |
| `GET` | `/docs`, `/openapi.json`, `/openapi.yaml` | Reference and contract |

```bash
curl -X POST http://localhost:5000/api/contacts \
  -H 'Content-Type: application/json' \
  -d '{"name":"Grace Hopper","email":"grace@example.com","favorite":true}'
```

```json
{
  "type": "about:blank",
  "title": "Validation failed",
  "status": 400,
  "detail": "The request contains invalid fields.",
  "instance": "/api/contacts",
  "errors": [{ "field": "email", "message": "Invalid email" }]
}
```

## Getting started

Requires Node.js 22.13+ (24 LTS recommended).

```bash
npm install
cp .env.example .env    # optional: port, database, CORS, rate limit
npm run dev             # http://localhost:5000/docs
```

Or with Docker, with six fictional sample contacts:

```bash
docker compose up --build
```

## Architecture

```text
src/
├── server.js              Reads the environment, seeds, listens, shuts down gracefully
├── app.js                 createApp(): middleware, routes and error handler (no listen, easy to test)
├── routes/contacts.js     HTTP layer
├── schemas.js             Zod schemas for bodies, params and queries
├── errors.js              HttpError and RFC 9457 error handler
├── docs.js                OpenAPI contract and /docs reference
├── repositories/
│   ├── contact.js         Repository contract (JSDoc types)
│   ├── sqlite.js          node:sqlite implementation
│   └── memory.js          In-memory implementation
└── seed.js                Sample data
openapi.yaml               The contract
docs/                      Reference page (also published to GitHub Pages)
```

## Tests

```bash
npm run lint
npm test     # 48 tests with node:test
```

The suite runs the app on a random port and covers both repositories with the same contract tests, every endpoint and error, CORS, rate limiting, security headers and the OpenAPI contract. CI repeats it on Node 22 and 24, builds the Docker image, waits for it to be healthy and calls it with real requests.

## History

Started in 2023 as an Express 4 tutorial whose routes only answered placeholder messages. Rebuilt in 2026 into a complete, documented and tested API.

---

Made by **Ato Pérez** · [atoperez.dev](https://atoperez.dev) · [Ato Labs](https://atolabsofficial.com) · MIT License

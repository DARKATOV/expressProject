import { ZodError } from 'zod'

/** An error that maps to an HTTP status and a Problem Details body. */
export class HttpError extends Error {
  /**
   * @param {number} status
   * @param {string} title
   * @param {string} [detail]
   */
  constructor(status, title, detail) {
    super(detail ?? title)
    this.status = status
    this.title = title
    this.detail = detail
  }
}

export const notFound = (what = 'Resource') => new HttpError(404, 'Not Found', `${what} not found`)

/**
 * Sends an RFC 9457 Problem Details response.
 * @param {import('express').Response} res
 */
export function sendProblem(res, status, { title, detail, ...extra }) {
  res
    .status(status)
    .type('application/problem+json')
    .json({ type: 'about:blank', title, status, ...(detail ? { detail } : {}), instance: res.req.originalUrl, ...extra })
}

/** Final error handler: every failure becomes application/problem+json. */
// Express recognises error handlers by their four parameters.
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  if (error instanceof ZodError) {
    return sendProblem(res, 400, {
      title: 'Validation failed',
      detail: 'The request contains invalid fields.',
      errors: error.issues.map((issue) => ({ field: issue.path.join('.') || null, message: issue.message })),
    })
  }
  if (error?.type === 'entity.parse.failed') {
    return sendProblem(res, 400, { title: 'Malformed JSON', detail: 'The request body is not valid JSON.' })
  }
  if (error?.type === 'entity.too.large') {
    return sendProblem(res, 413, { title: 'Payload Too Large', detail: `The body exceeds ${error.limit} bytes.` })
  }
  if (error instanceof HttpError) {
    return sendProblem(res, error.status, { title: error.title, detail: error.detail })
  }
  console.error(error)
  return sendProblem(res, 500, { title: 'Internal Server Error', detail: 'Something went wrong on our side.' })
}

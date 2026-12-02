import { z } from 'zod'

const nullableText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === '' ? null : value))
    .nullable()

const contactFields = z.strictObject({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z
    .string()
    .trim()
    .transform((value) => (value === '' ? null : value))
    .pipe(z.email('Invalid email').max(254).nullable())
    .nullable(),
  phone: z
    .string()
    .trim()
    .transform((value) => (value === '' ? null : value))
    .pipe(
      z
        .string()
        .regex(/^\+?[0-9][0-9 ()-]{2,19}$/, 'Invalid phone number')
        .nullable(),
    )
    .nullable(),
  company: nullableText(100),
  notes: nullableText(1000),
  favorite: z.boolean(),
})

const reachable = (contact) => Boolean(contact.email || contact.phone)
const reachableIssue = { message: 'Provide a phone or an email', path: ['phone'] }

/** POST and PUT: name plus a phone or an email; the rest is optional. */
export const contactInput = contactFields
  .partial({ email: true, phone: true, company: true, notes: true, favorite: true })
  .transform((contact) => ({ email: null, phone: null, company: null, notes: null, favorite: false, ...contact }))
  .refine(reachable, reachableIssue)

/** PATCH: any subset of fields. */
export const contactPatch = contactFields.partial()

/** Checks a contact after a PATCH is applied. */
export const assertReachable = (contact) => contactInput.parse(contact)

export const contactParams = z.object({ id: z.uuid('Invalid contact id') })

export const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
  favorite: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  sort: z.enum(['name', 'createdAt', 'updatedAt']).default('name'),
  order: z.enum(['asc', 'desc']).default('asc'),
})

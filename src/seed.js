/** Fictional sample contacts for demos (SEED=true). */
export const SAMPLE_CONTACTS = [
  { name: 'Ada Lovelace', email: 'ada@example.com', phone: '+44 20 7946 0001', company: 'Analytical Engines', notes: 'First programmer', favorite: true },
  { name: 'Alan Turing', email: 'alan@example.com', phone: '+44 20 7946 0002', company: 'Bletchley Park', notes: null, favorite: false },
  { name: 'Grace Hopper', email: 'grace@example.com', phone: '+1 202 555 0103', company: 'US Navy', notes: 'COBOL', favorite: true },
  { name: 'Margaret Hamilton', email: 'margaret@example.com', phone: '+1 617 555 0104', company: 'MIT', notes: 'Apollo guidance software', favorite: false },
  { name: 'Linus Torvalds', email: 'linus@example.com', phone: null, company: 'Linux Foundation', notes: null, favorite: false },
  { name: 'Hedy Lamarr', email: null, phone: '+1 310 555 0106', company: null, notes: 'Frequency hopping', favorite: false },
]

/** Inserts the samples when the repository is empty. */
export function seedIfEmpty(repository) {
  if (repository.list({ limit: 1, offset: 0 }).total > 0) return 0
  for (const contact of SAMPLE_CONTACTS) repository.create(contact)
  return SAMPLE_CONTACTS.length
}

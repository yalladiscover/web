import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { flights, isPreview, localDate, type Language } from './catalog'

export function readRequest(form: FormData) {
  return Object.fromEntries(['flight', 'date', 'guests', 'contact', 'website'].map((name) => {
    const value = form.get(name)
    return [name, typeof value === 'string' ? value.trim().slice(0, 121) : '']
  })) as Record<'flight' | 'date' | 'guests' | 'contact' | 'website', string>
}

export function validateRequest(values: ReturnType<typeof readRequest>) {
  const flight = flights.find((item) => item.id === values.flight)
  const date = new Date(`${values.date}T12:00:00.000Z`)
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(values.date) && !isNaN(date.getTime())
    && date.toISOString().startsWith(values.date) && values.date >= localDate()
  const guests = Number(values.guests)
  const contact = values.contact
  const validContact = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)
    || (/^[+\d() .-]+$/.test(contact) && /^\d{7,15}$/.test(contact.replace(/\D/g, '')))
  return Boolean(!values.website && flight && validDate && /^[1-9]\d*$/.test(values.guests)
    && guests <= (flight.maxGuests ?? 12) && contact.length <= 120 && validContact)
}

let db: DatabaseSync | undefined
function getDb() {
  if (db) return db
  const file = resolve(process.env.SKYFLY_DB_FILE || '.skyfly/requests.sqlite')
  mkdirSync(dirname(file), { recursive: true })
  const database = new DatabaseSync(file)
  database.exec(`
    PRAGMA busy_timeout = 4000;
    CREATE TABLE IF NOT EXISTS requests (
      reference TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL,
      fingerprint TEXT NOT NULL,
      language TEXT NOT NULL,
      flight TEXT NOT NULL,
      preferred_date TEXT NOT NULL,
      guests INTEGER NOT NULL,
      contact TEXT NOT NULL,
      preview INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS requests_retry ON requests(fingerprint, created_at);
  `)
  db = database
  return database
}

export function saveRequest(language: Language, values: ReturnType<typeof readRequest>) {
  const database = getDb()
  const fingerprint = createHash('sha256').update(JSON.stringify([
    language, values.flight, values.date, values.guests, values.contact, isPreview,
  ])).digest('hex')
  const now = Date.now()
  database.exec('BEGIN IMMEDIATE')
  try {
    const existing = database.prepare('SELECT reference FROM requests WHERE fingerprint = ? AND created_at >= ?')
      .get(fingerprint, now - 120000)
    const reference = existing ? String(existing.reference) : randomUUID()
    if (!existing) database.prepare('INSERT INTO requests VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(reference, now, fingerprint, language, values.flight, values.date, Number(values.guests), values.contact, Number(isPreview))
    database.exec('COMMIT')
    return reference
  } catch (error) {
    database.exec('ROLLBACK')
    throw error
  }
}

export function hasRequest(language: Language, reference: string) {
  return /^[a-f0-9-]{36}$/.test(reference)
    && Boolean(getDb().prepare('SELECT 1 FROM requests WHERE reference = ? AND language = ?').get(reference, language))
}

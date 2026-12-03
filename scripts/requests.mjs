import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const file = resolve(process.env.SKYFLY_DB_FILE || '.skyfly/requests.sqlite')
if (!existsSync(file)) {
  console.log('No requests have been saved yet.')
  process.exit(0)
}

const db = new DatabaseSync(file, { readOnly: true })
try {
  const requests = db.prepare(`
    SELECT upper(substr(reference, 1, 8)) AS reference, language, flight,
           preferred_date AS date, guests, contact, preview,
           datetime(created_at / 1000, 'unixepoch') AS received_utc
    FROM requests ORDER BY created_at DESC LIMIT 100
  `).all()
  console.table(requests)
} finally {
  db.close()
}

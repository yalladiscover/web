import type { APIRoute } from 'astro'
import { indexingEnabled } from '../lib/indexing'
import { flightPath, flights, languages } from '../lib/catalog'

export const GET: APIRoute = ({ site, url }) => {
  const base = site ?? url.origin
  const escaped = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  const paths = languages.flatMap((language) => [
    `/${language}/`,
    `/${language}/info/`,
    ...flights.map((flight) => flightPath(language, flight.id)),
  ])
  const tags = (indexingEnabled ? paths : []).map((path) => `<url><loc>${escaped(new URL(path, base).href)}</loc></url>`)
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${tags.join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}

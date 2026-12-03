import type { APIRoute } from 'astro'
import { indexingEnabled } from '../lib/indexing'

export const GET: APIRoute = ({ site, url }) => new Response(
  indexingEnabled
    ? `User-agent: *\nAllow: /\nDisallow: /*/request/\n\nSitemap: ${new URL('/sitemap.xml', site ?? url.origin).href}\n`
    : 'User-agent: *\nDisallow: /\n',
  { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
)

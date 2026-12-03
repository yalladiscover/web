import { defineConfig } from 'astro/config'
import node from '@astrojs/node'

export default defineConfig({
  adapter: node({ mode: 'standalone' }),
  site: process.env.SKYFLY_SITE_URL || undefined,
  trailingSlash: 'always',
  server: { host: '127.0.0.1', port: 4321 },
  redirects: { '/': { status: 301, destination: '/en/' } },
  security: { checkOrigin: true },
})

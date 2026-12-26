import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { fleet, services } from './src/data/content.ts'
import react from '@vitejs/plugin-react'

// Pages serves directories directly. Give each shareable route an HTML entry
// so refreshing a nested URL loads the app with a successful HTTP response.
function pagesEntries(): Plugin {
  return {
    name: 'highline-pages',
    apply: 'build',
    writeBundle({ dir }) {
      if (!dir) throw new Error('Missing Pages output directory')
      const routes = [
        'about',
        'account',
        ...['sign-in', 'create', 'forgot', 'bookings', 'booking', 'places', 'profile'].map(
          (page) => 'account/' + page,
        ),
        'contact',
        'rates',
        'service-areas',
        'services',
        ...services.map(({ slug }) => 'services/' + slug),
        'fleet',
        'fleet/compare',
        ...fleet.map(({ id }) => 'fleet/' + id),
        'reservation',
        ...['vehicle', 'extras', 'passenger', 'review', 'payment', 'confirmation'].map(
          (stage) => 'reservation/' + stage,
        ),
      ]
      const index = join(dir, 'index.html')
      for (const route of routes) {
        mkdirSync(join(dir, route), { recursive: true })
        copyFileSync(index, join(dir, route, 'index.html'))
      }
      copyFileSync(index, join(dir, '404.html'))
      writeFileSync(join(dir, '.nojekyll'), '')
    },
  }
}

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/highline-car-service/' : '/',
  plugins: [react(), mode === 'pages' && pagesEntries()],
  server: {
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/reference-assets/**',
        '**/private/**',
        '**/tmp/**',
        '**/INTERVIEW_PREPARATION.md',
      ],
    },
  },
}))

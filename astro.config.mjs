/* eslint-disable no-undef */
// @ts-check
import { defineConfig } from 'astro/config'
import { readFileSync } from 'node:fs'

import preact from '@astrojs/preact'
import tailwindcss from '@tailwindcss/vite'

import vercel from '@astrojs/vercel'
import sitemap from '@astrojs/sitemap'

const isDev = process.env.NODE_ENV === 'development'

export default defineConfig({
  integrations: [preact(), sitemap()],
  site: 'https://zenith-delta-dusky.vercel.app',

  vite: {
    plugins: [tailwindcss()],

    ...(isDev && {
      server: {
        https: {
          cert: readFileSync('.cert/cert.pem'),
          key: readFileSync('.cert/key.pem')
        }
      }
    })
  },

  server: {
    host: true
  },

  output: 'server',
  adapter: isDev ? undefined : vercel()
})

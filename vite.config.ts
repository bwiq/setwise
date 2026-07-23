import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// The app is deployed to GitHub Pages at https://bwiq.github.io/setwise/, so the
// base is that project subpath. An absolute base (rather than the older './') is
// required by vite-plugin-pwa: the service worker computes its scope and its
// precache URLs from it, and a relative base yields a worker scoped to the wrong
// directory with unreachable precache entries.
const BASE = '/setwise/'

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    VitePWA({
      // Ship a new build silently: the worker updates itself on next launch
      // rather than prompting. Fine for a personal tool with no auth to protect.
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'icon.svg'],
      manifest: {
        name: 'Setwise',
        short_name: 'Setwise',
        description:
          'Detect festival set-time conflicts and build an optimized schedule for your whole crew.',
        theme_color: '#0b0b10',
        background_color: '#0b0b10',
        display: 'standalone',
        orientation: 'portrait',
        // Resolved against the manifest URL (/setwise/), so these stay correct
        // on the project subpath without hard-coding it twice.
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache the whole static shell so a cold, offline launch has every
        // asset it needs. The app's data lives in IndexedDB, not here.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
  server: {
    port: 5173,
    open: false,
  },
})

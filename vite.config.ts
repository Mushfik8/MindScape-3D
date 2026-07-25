import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';

// MindScape 3D — Vite configuration
//
// Key decisions for a lightweight, offline-first, mobile-first build:
// - `base: './'` so the built assets work when loaded from Capacitor's
//   file:// / capacitor:// scheme on-device, not just from a web root.
// - Manual chunk splitting keeps the three.js / R3F vendor bundle separate
//   from game code, so it can be cached long-term by the service worker.
// - The PWA plugin precaches the whole app shell for true offline play.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.svg'],
      manifest: {
        name: 'MindScape 3D',
        short_name: 'MindScape',
        description: 'A relaxing 3D brain puzzle game — tap, swipe, and rotate your way through hand-crafted worlds.',
        theme_color: '#7C9CE0',
        background_color: '#F3EFFB',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icons/icon-192.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icons/icon-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icons/icon-maskable.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'maskable' }
        ]
      },
      workbox: {
        // Precache the app shell + all JS/CSS/SVG so the game boots and is
        // fully playable with zero network connection after first load.
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.destination === 'font',
            handler: 'CacheFirst',
            options: {
              cacheName: 'mindscape-fonts',
              expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 365 }
            }
          }
        ]
      },
      devOptions: {
        enabled: false
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  build: {
    target: 'es2019',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-three': ['three'],
          // @react-spring/three and @use-gesture/react are tightly coupled
          // with @react-three/fiber (spring's three-renderer imports r3f
          // internals) — splitting them into separate manual chunks
          // produced a circular chunk dependency, so they're bundled
          // together as one "3D framework" chunk instead.
          'vendor-r3f': ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', '@react-spring/three', '@react-spring/web', '@use-gesture/react'],
          'vendor-react': ['react', 'react-dom']
        }
      }
    }
  },
  server: {
    host: true,
    port: 5173
  },
  preview: {
    host: true,
    port: 4173
  }
});

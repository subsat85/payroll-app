import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// Relative paths: the same build works in any folder of any site.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      disable: mode === 'review',
      registerType: 'prompt',
      includeAssets: ['icons/*.png', 'fonts/*'],
      manifest: {
        id: './',
        start_url: './',
        scope: './',
        name: 'Home Budget',
        short_name: 'Home Budget',
        description: 'ميزانية المنزل على جهازك',
        lang: 'ar',
        dir: 'rtl',
        display: 'standalone',
        background_color: '#ebefed',
        theme_color: '#ebefed',
        categories: ['finance'],
        icons: [
          { src: 'icons/192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        cacheId: 'home-budget',
        // every file the app needs is stored at install time, so all features work offline
        globPatterns: ['**/*.{js,css,html,png,woff2,ttf}'],
        maximumFileSizeToCacheInBytes: 4_000_000,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    outDir: mode === 'review' ? 'dist-review' : 'dist',
    target: ['es2022', 'safari16'],
    chunkSizeWarningLimit: 900,
  },
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 60000 },
}));

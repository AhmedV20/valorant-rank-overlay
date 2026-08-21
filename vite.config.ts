import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// Two independent pages in one build:
//   /            — the overlay builder (React)
//   /overlay.html — the OBS overlay (vanilla TS, zero framework)
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        overlay: resolve(__dirname, 'overlay.html'),
      },
    },
  },
  server: {
    proxy: {
      // Vite dev server has no /api — forward to the local Hono dev server
      '/api': 'http://localhost:3000',
    },
  },
})

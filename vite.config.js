import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'https://localhost:7119',
        changeOrigin: true,
        secure: false,
      },
      '/swagger': {
        target: 'https://localhost:7119',
        changeOrigin: true,
        secure: false,
      }
    }
  },
  // 👇 fallback SPA
  optimizeDeps: {},
  build: {},
  preview: {
    port: 4173
  },
  base: './',
})

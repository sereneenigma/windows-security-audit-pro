import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 5174,
    proxy: {
      '/api': { target: 'http://localhost:8000', changeOrigin: true, timeout: 180000, proxyTimeout: 180000 },
      '/ws': { target: 'ws://localhost:8000', ws: true },
    },
  },
})

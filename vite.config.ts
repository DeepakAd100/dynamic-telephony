import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The config-admin API is served by vb_platform (app:app) on :8000.
// We proxy /telephony so the UI can use same-origin relative URLs (no CORS).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/telephony': {
        // Use 127.0.0.1 (not localhost): uvicorn binds IPv4 only, but "localhost"
        // can resolve to IPv6 ::1, causing ECONNREFUSED ::1:8000.
        target: process.env.VITE_API_TARGET || 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
})

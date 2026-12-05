import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The browser only ever talks to this origin; /api is forwarded to the server.
// That keeps the auth cookies same-origin, exactly as the Vercel rewrite does in production.
const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:4000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true, // reachable from outside the Docker container
    port: 5173,
    proxy: { '/api': apiTarget },
  },
})

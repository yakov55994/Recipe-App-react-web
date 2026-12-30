import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // בפיתוח: npm run dev:api מריץ את השרת המקומי
  server: { proxy: { '/api': 'http://localhost:8788' } },
})

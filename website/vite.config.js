import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: true, // Listen on all local IPs
    port: 5173,
    // 설문 서버 (npm run dev:survey-api)
    proxy: { '/api/': process.env.SURVEY_API || 'http://127.0.0.1:3010' },
  },
})

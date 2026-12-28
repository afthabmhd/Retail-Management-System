import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { APP_NAME } from './src/config'

export default defineConfig({
  plugins: [
    react(),
    { name: 'app-name', transformIndexHtml: html => html.replaceAll('%APP_NAME%', APP_NAME) },
  ],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:5000' },
  },
})

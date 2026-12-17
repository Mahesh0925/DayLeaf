import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export const fileAccess = {
  deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.data/**', '**/server/**'],
}

export default defineConfig({
  plugins: [react()],
  server: { fs: fileAccess, proxy: { '/api': 'http://127.0.0.1:3000' } },
})

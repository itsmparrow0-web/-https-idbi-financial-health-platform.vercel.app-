import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    open: true,
    allowedHosts: ['.lhr.life', '.localhost.run', '.life', '.run', 'localhost', '127.0.0.1'],
    watch: {
      ignored: ['**/scratch/**', '**/dist/**']
    }
  },
  preview: {
    port: 3000,
    allowedHosts: ['.lhr.life', '.localhost.run', '.life', '.run', 'localhost', '127.0.0.1']
  }
})

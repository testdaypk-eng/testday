import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // We must expose this to other Docker containers
    host: '0.0.0.0', 
    port: 5173,

     // 🔥 Add this for ngrok
    allowedHosts: [
      "indented-uriel-mesmerizedly.ngrok-free.dev"
    ],
    // Enable polling for hot-reloading to work inside Docker
    watch: {
      usePolling: true,
    },
    proxy: {
      // Proxy API requests
      '/api': {
        // 'app' is the service name from docker-compose.yml
        target: 'http://app:8000', 
        changeOrigin: true,
      },
    },
  },
})
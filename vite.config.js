import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // 5173 busy ho to doosre port par na jaye (backend CORS sirf 5173 ko allow karta hai)
    strictPort: true,
  },
})
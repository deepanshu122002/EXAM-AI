import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
   server: {
    proxy: {
      "/check-answers": "http://localhost:8000",
      // add your other backend routes here too
      // "/upload": "http://localhost:8000",
      // "/generate": "http://localhost:8000",
    },
  },
})

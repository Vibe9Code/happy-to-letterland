import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base so the site works at https://<user>.github.io/happy-to-letterland/
export default defineConfig({
  base: './',
  plugins: [react()],
})

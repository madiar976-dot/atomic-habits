import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Относительные пути: сайт на GitHub Pages живёт в подпапке /atomic-habits/
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 5190, strictPort: true },
})

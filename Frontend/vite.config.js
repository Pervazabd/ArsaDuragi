import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
      // uploaded photos have relative URLs (/uploads/...), served by the API
      '/uploads': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
      '/sitemap.xml': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
    },
  },
})

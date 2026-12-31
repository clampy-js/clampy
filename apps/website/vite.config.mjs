import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/',
  plugins: [react({ include: /\.jsx?$/ })],
  build: {
    rollupOptions: {
      input: {
        index: resolve(dirname(fileURLToPath(import.meta.url)), 'index.html'),
        generic: resolve(dirname(fileURLToPath(import.meta.url)), 'generic/index.html'),
        notFound: resolve(dirname(fileURLToPath(import.meta.url)), '404.html'),
      },
    },
  },
})

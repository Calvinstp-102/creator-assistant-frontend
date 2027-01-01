import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8010',
    },
  },
  test: {
    environment: 'jsdom',
    // Uji kontras membaca isi berkas token; bawaan Vitest mengosongkan CSS.
    css: { include: [/global\/tema\//] },
  },
})

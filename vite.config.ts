import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    css: false,
    restoreMocks: true,
    coverage: { provider: 'v8', include: ['src/**'] },
  },
  server: {
    // Forward /api calls to the backend (adjust target as needed).
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})

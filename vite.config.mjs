import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  // Picture runs must not reload while somebody edits. STILL=1 turns hot updates off.
  server: process.env.STILL ? { hmr: false } : {},
  build: { target: 'esnext', chunkSizeWarningLimit: 1200, rolldownOptions: { input: ['index.html', 'examples/minimal.html'] } },
  optimizeDeps: { include: ['three', 'three/webgpu', 'three/tsl'] }
})

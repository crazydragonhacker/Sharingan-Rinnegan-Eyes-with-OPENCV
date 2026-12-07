import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the build works on GitHub Pages (served from /repo-name/)
  base: './',
  server: {
    port: 5173,
    strictPort: true,
  },
});

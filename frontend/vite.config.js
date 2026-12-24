import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    // The browser only ever talks to localhost:5173, so the login cookie is
    // first-party and no CORS setup is needed.
    proxy: { '/api': 'http://localhost:5000' },
  },
});

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Every Phosphor icon comes in six weights, but the app only shows three. The
// others would be half of the icon code. A weight that is not in this list
// draws nothing in a build, so add it here before using it.
const WEIGHTS = ['regular', 'bold', 'fill'];
const usedIconWeights = {
  name: 'used-icon-weights',
  apply: 'build',
  transform: {
    filter: { id: /@phosphor-icons[\\/]react[\\/]dist[\\/]defs[\\/]/ },
    handler(code) {
      // Each weight starts with its name on a line of its own: [ "bold", ...
      const parts = code.split(/(?=\n {2}\[\n {4}")/);
      const end = parts.at(-1).indexOf('\n]);');
      if (parts.length !== 7 || end === -1) this.error('The Phosphor icon files look different now. Check used-icon-weights in vite.config.js.');
      const tail = parts[6].slice(end);
      parts[6] = parts[6].slice(0, end);
      const kept = parts.slice(1).filter((part) => WEIGHTS.includes(part.match(/"(\w+)"/)[1]));
      return { code: [parts[0], ...kept, tail].join(''), map: null };
    },
  },
};

// The host may set NODE_ENV to development, so that npm installs the build tools.
// Without this line, the site would then get the slow and large React for developers.
if (process.argv.includes('build')) process.env.NODE_ENV = 'production';

export default defineConfig({
  plugins: [usedIconWeights, react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    // The browser only ever talks to localhost:5173, so the login cookie is
    // first-party and no CORS setup is needed.
    proxy: { '/api': 'http://localhost:5000' },
  },
});

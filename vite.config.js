import { defineConfig } from 'vite';
// Netlify serves /bien/* and /admin through the rewrites in netlify.toml; the dev server needs the same.
const rewrites = { name: 'rewrites', configureServer: (s) => void s.middlewares.use((q, r, next) => { if (/^\/bien\//.test(q.url)) q.url = '/index.html'; else if (/^\/admin(\?|$)/.test(q.url)) q.url = q.url.replace('/admin', '/admin.html'); next(); }) };
export default defineConfig({ plugins: [rewrites], build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { input: ['index.html', 'admin.html'] } } });

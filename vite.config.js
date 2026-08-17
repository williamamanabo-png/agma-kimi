import { defineConfig } from 'vite';

// Fresh build runs on :3001 only. The existing reference build owns :3000 — never touch it.
// host:true binds 0.0.0.0 so the port can be SSH-tunnelled to a laptop.
export default defineConfig({
  server: { port: 3001, host: true, strictPort: true },
  preview: { port: 3001, host: true, strictPort: true },
  build: { target: 'esnext' },
});

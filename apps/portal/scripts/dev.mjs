import { context } from 'esbuild';
import { cp, mkdir } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });
const ctx = await context({
  entryPoints: ['src/main.jsx'],
  outdir: 'dist',
  entryNames: 'app',
  splitting: true,
  bundle: true,
  jsx: 'automatic',
  format: 'esm',
  target: ['es2020'],
  logLevel: 'info',
});
await ctx.watch();
console.log('Watching apps/portal/src -> apps/portal/dist. Run npm start from the repo root to serve with the API.');

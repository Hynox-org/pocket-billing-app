import { build } from 'esbuild';
import { rm, mkdir, cp } from 'node:fs/promises';
await rm('dist',{recursive:true,force:true}); await mkdir('dist',{recursive:true}); await cp('public','dist',{recursive:true});
await build({entryPoints:['src/main.jsx'],outdir:'dist',entryNames:'app',splitting:true,bundle:true,minify:true,jsx:'automatic',format:'esm',define:{'process.env.NODE_ENV':'"production"'},target:['es2020'],logLevel:'info'});

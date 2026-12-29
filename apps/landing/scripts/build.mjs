import { build } from 'esbuild';
import { rm, mkdir, cp } from 'node:fs/promises';
import { resolve } from 'node:path';
const alias = {
  react: resolve('node_modules/react'),
  'react-dom': resolve('node_modules/react-dom'),
  'react/jsx-runtime': resolve('node_modules/react/jsx-runtime.js'),
  'react/jsx-dev-runtime': resolve('node_modules/react/jsx-dev-runtime.js'),
};
await rm('dist',{recursive:true,force:true}); await mkdir('dist',{recursive:true}); await cp('public','dist',{recursive:true});
await build({entryPoints:['src/main.jsx'],outfile:'dist/landing-assets/app.js',alias,nodePaths:['node_modules'],bundle:true,minify:true,jsx:'automatic',format:'esm',define:{'process.env.NODE_ENV':'"production"'},target:['es2020'],logLevel:'info'});

import { context } from 'esbuild';
import { cp, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const alias = {
  react: resolve('node_modules/react'),
  'react-dom': resolve('node_modules/react-dom'),
  'react/jsx-runtime': resolve('node_modules/react/jsx-runtime.js'),
  'react/jsx-dev-runtime': resolve('node_modules/react/jsx-dev-runtime.js'),
};
await mkdir('dist',{recursive:true}); await cp('public','dist',{recursive:true});
const args=process.argv.slice(2); const opt=(name,fallback)=>{const i=args.indexOf(name);return i>=0&&args[i+1]?args[i+1]:fallback};
const ctx=await context({entryPoints:['src/main.jsx'],outfile:'dist/landing-assets/app.js',alias,nodePaths:['node_modules'],bundle:true,jsx:'automatic',format:'esm'}); await ctx.watch();const server=await ctx.serve({servedir:'dist',fallback:'dist/index.html',host:opt('--host','0.0.0.0'),port:Number(opt('--port',process.env.PORT||4173))});console.log(server);

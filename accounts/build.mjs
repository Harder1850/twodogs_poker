import {cp,mkdir} from 'node:fs/promises';
import {build} from 'esbuild';
await mkdir('dist',{recursive:true});
await cp('public','dist',{recursive:true});
await build({entryPoints:['client.mjs'],outfile:'dist/account.js',bundle:true,platform:'browser',format:'iife',minify:true});

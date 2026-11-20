import {build} from 'vite';
import {mkdir,writeFile,unlink} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const directory=path.resolve('node_modules/.cache/hsubastas-visual');
await mkdir(directory,{recursive:true});
const file=path.join(directory,`fixtures-${Date.now()}.mjs`);
try {
  const result=await build({configFile:false,envFile:false,define:{'import.meta.env':'{}'},logLevel:'silent',build:{ssr:'scripts/ui-audit-fixtures.jsx',write:false,minify:false,rollupOptions:{output:{format:'es'}}}});
  await writeFile(file,result.output.find(item=>item.type==='chunk'&&item.isEntry).code);
  const {fixtures}=await import(pathToFileURL(file).href);
  await writeFile(path.join(directory,'ui-fixtures.json'),JSON.stringify(fixtures));
  console.log('Estados de revisión preparados, sin sesiones ni llamadas de pago.');
} finally {await unlink(file).catch(()=>{});}

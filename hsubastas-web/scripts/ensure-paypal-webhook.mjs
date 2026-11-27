// Administra únicamente el webhook Sandbox de esta aplicación. No muestra secretos.
import {readFile,writeFile} from 'node:fs/promises';
const path=new URL('../.env.paypal-server',import.meta.url);
const raw=await readFile(path,'utf8');
const settings=Object.fromEntries(raw.split(/\r?\n/).filter(line=>/^[A-Z][A-Z_0-9]*=/.test(line)).map(line=>{const at=line.indexOf('=');return [line.slice(0,at),line.slice(at+1).trim().replace(/^['"]|['"]$/g,'')];}));
if(settings.PAYPAL_ENVIRONMENT!=='sandbox'||!settings.PAYPAL_CLIENT_ID||!settings.PAYPAL_CLIENT_SECRET)throw new Error('Configura las credenciales Sandbox en .env.paypal-server.');
const base='https://api-m.sandbox.paypal.com';
const clientEnv=await readFile(new URL('../.env',import.meta.url),'utf8');
const projectUrl=clientEnv.split(/\r?\n/).find(line=>line.startsWith('VITE_SUPABASE_URL='))?.split('=',2)[1]?.trim().replace(/^['"]|['"]$/g,'');
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(projectUrl||''))throw new Error('Falta VITE_SUPABASE_URL válida en .env.');
const endpoint=`${projectUrl}/functions/v1/paypal-webhook`;
const auth=await fetch(`${base}/v1/oauth2/token`,{method:'POST',headers:{Authorization:`Basic ${Buffer.from(`${settings.PAYPAL_CLIENT_ID}:${settings.PAYPAL_CLIENT_SECRET}`).toString('base64')}`,'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=client_credentials',signal:AbortSignal.timeout(15000)});
if(!auth.ok)throw new Error(`PayPal rechazó OAuth (${auth.status}); comprueba Client ID y Secret Sandbox.`);
const token=(await auth.json()).access_token;
if(!token)throw new Error('PayPal no devolvió un token de servidor.');
const headers={Authorization:`Bearer ${token}`,'Content-Type':'application/json'};
const listed=await fetch(`${base}/v1/notifications/webhooks?page_size=100`,{headers,signal:AbortSignal.timeout(15000)});
if(!listed.ok)throw new Error(`No se pudo consultar webhooks (${listed.status}).`);
const existing=(await listed.json()).webhooks?.find(item=>item.url===endpoint);
if(!process.argv.includes('--register')){
  console.log(existing?'Webhook Sandbox registrado para HSubastas.':'Webhook Sandbox pendiente de registrar.');
  process.exit(0);
}
let id=existing?.id;
if(!id){
  const created=await fetch(`${base}/v1/notifications/webhooks`,{method:'POST',headers,body:JSON.stringify({url:endpoint,event_types:[
    {name:'PAYMENT.CAPTURE.COMPLETED'},{name:'PAYMENT.CAPTURE.PENDING'},{name:'PAYMENT.CAPTURE.DENIED'}]}),signal:AbortSignal.timeout(20000)});
  if(!created.ok)throw new Error(`PayPal rechazó el registro del webhook (${created.status}).`);
  id=(await created.json()).id;
  if(!id)throw new Error('PayPal no devolvió un Webhook ID.');
}
const line=`PAYPAL_WEBHOOK_ID=${id}`;
const updated=/^PAYPAL_WEBHOOK_ID=.*$/m.test(raw)?raw.replace(/^PAYPAL_WEBHOOK_ID=.*$/m,line):`${raw.trimEnd()}\n${line}\n`;
await writeFile(path,updated,'utf8');
console.log(existing?'Webhook Sandbox existente enlazado al archivo local.':'Webhook Sandbox registrado y enlazado al archivo local.');

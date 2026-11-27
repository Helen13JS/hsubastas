import {readFile} from 'node:fs/promises';

const values=Object.fromEntries((await readFile(new URL('../.env',import.meta.url),'utf8')).split(/\r?\n/)
  .filter(line=>/^[A-Z_][A-Z_0-9]*=/.test(line))
  .map(line=>{const at=line.indexOf('=');return [line.slice(0,at),line.slice(at+1).trim().replace(/^['"]|['"]$/g,'')];}));
const url=values.VITE_SUPABASE_URL;
const key=values.VITE_SUPABASE_ANON_KEY;
if(!url||!key){console.log('Supabase: faltan URL o clave pública local.');process.exitCode=1;}
else {
  const headers={apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'};
  const probes=[
    ['Catálogo público',`${url}/rest/v1/auctions?select=id&limit=1`,{method:'GET'}],
    ['Búsqueda paginada',`${url}/rest/v1/rpc/search_active_auctions`,{method:'POST',body:JSON.stringify({p_search:'',p_limit:1,p_offset:0})}],
    ['Notificaciones privadas sin sesión',`${url}/rest/v1/rpc/list_my_notifications`,{method:'POST',body:JSON.stringify({p_limit:1})}],
    ['Resumen administrativo sin sesión',`${url}/rest/v1/rpc/admin_dashboard_summary`,{method:'POST',body:'{}'}],
    ['Perfiles privados sin sesión',`${url}/rest/v1/business_profiles?select=user_id&limit=1`,{method:'GET'}],
    ['Reseñas privadas sin sesión',`${url}/rest/v1/auction_reviews?select=auction_id&limit=1`,{method:'GET'}],
    ['Posiciones privadas sin sesión',`${url}/rest/v1/rpc/list_detailed_auction_offers`,{method:'POST',body:JSON.stringify({p_auction_id:'00000000-0000-0000-0000-000000000000'})}],
    ['PayPal sin sesión',`${url}/functions/v1/paypal-checkout`,{method:'POST',body:JSON.stringify({action:'quote',auctionId:'00000000-0000-0000-0000-000000000000'})}],
  ];
  for(const [name,endpoint,options] of probes){
    try {
      const response=await fetch(endpoint,{...options,headers,signal:AbortSignal.timeout(12000)});
      let code='';try{code=(await response.json())?.code||'';}catch{}
      console.log(`${name}: HTTP ${response.status}${code?` (${code})`:''}`);
      if(name.includes('sin sesión')&&response.ok) process.exitCode=1;
      if(name==='Búsqueda paginada'&&!response.ok) process.exitCode=1;
    } catch {console.log(`${name}: sin respuesta`);process.exitCode=1;}
  }
}

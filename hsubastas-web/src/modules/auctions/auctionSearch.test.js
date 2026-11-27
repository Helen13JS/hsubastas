import test from 'node:test';
import assert from 'node:assert/strict';
import {createAuctionSearch} from './auctionService.js';

test('búsqueda envía filtros y paginación al servidor',async()=>{
  let payload;
  const search=createAuctionSearch(async()=>({async rpc(name,args){assert.equal(name,'search_active_auctions');payload=args;return {data:[{id:'a1',title:'Equipos',ends_at:'2099-01-01',image_url:null}],error:null};}}));
  const items=await search({search:'  equipos  ',category:'Tecnología',limit:13,offset:12});
  assert.deepEqual(payload,{p_search:'equipos',p_category:'Tecnología',p_limit:13,p_offset:12});
  assert.equal(items[0].description,'');
});
test('búsqueda propaga rechazo remoto y ausencia de sesión/configuración',async()=>{
  await assert.rejects(createAuctionSearch(async()=>null)({}),/AUTH_REQUIRED/);
  await assert.rejects(createAuctionSearch(async()=>({rpc:async()=>({error:new Error('INVALID_SEARCH')})}))({}),/INVALID_SEARCH/);
});
test('si falta la RPC nueva conserva el catálogo público con filtro y página local',async()=>{
  const records=[
    {id:'1',title:'Equipos',description:'Computadoras',city:'Sucre',category:'Tecnología'},
    {id:'2',title:'Servicios',description:'Limpieza',city:'La Paz',category:'Servicios'},
    {id:'3',title:'Más equipos',description:'Pantallas',city:'Sucre',category:'Tecnología'},
  ];
  const search=createAuctionSearch(async()=>({rpc:async()=>({error:{code:'PGRST202'}})}),async()=>records);
  assert.deepEqual((await search({search:'Sucre',category:'Tecnología',limit:1,offset:1})).map(item=>item.id),['3']);
});

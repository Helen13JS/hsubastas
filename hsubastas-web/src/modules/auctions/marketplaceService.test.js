import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, whatsappLink, validateAmount, boliviaDeadline, createMarketplaceService } from './marketplaceService.js';
import { normalizeImageUrl } from './imageUrl.js';
import { normalizeAuction } from './auctionService.js';

test('contacto boliviano opcional: normaliza número local y rechaza enlaces/números inválidos', () => {
  assert.equal(normalizePhone('71234567'),'59171234567');
  assert.equal(normalizePhone('+591 (7) 123-4567'),'59171234567');
  assert.equal(normalizePhone(''),null);
  for (const input of ['12345678','5917123456','https://evil.test','59171234567/other']) assert.throws(() => normalizePhone(input),/INVALID_PHONE/);
  const link = new URL(whatsappLink('71234567','Obra & materiales? #1'));
  assert.equal(link.hostname,'wa.me');
  assert.equal(link.pathname,'/59171234567');
  assert.match(link.searchParams.get('text'),/Obra & materiales\? #1/);
  assert.equal(whatsappLink(null,'Test'),null);
});

test('importes monetarios: rechaza cero, negativos, no finitos y más de dos decimales', () => {
  assert.equal(validateAmount('0.01'),0.01);
  assert.equal(validateAmount('45000.50'),45000.5);
  for (const value of ['0','-1','NaN','Infinity','1.001','1e6','1000000000000']) assert.throws(() => validateAmount(value),/INVALID_AMOUNT/);
});

test('fecha de cierre se interpreta en Bolivia, valida calendario y requiere futuro', () => {
  assert.equal(boliviaDeadline('2099-01-01T10:30'),'2099-01-01T14:30:00.000Z');
  for (const value of ['2000-01-01T10:30','2099-02-30T10:30','2099-01-01','invalid']) assert.throws(() => boliviaDeadline(value),/INVALID_DEADLINE/);
});

test('publicación usa RPC validada y nunca acepta propietario/estado del formulario', async () => {
  let call;
  const service = createMarketplaceService(async () => ({rpc:async (name,args) => { call={name,args}; return {data:'auction-id',error:null}; }}));
  assert.equal(await service.publish({title:' Equipos ',description:' Diez equipos ',category:'Tecnología',city:' La Paz ',max_budget:'45000',ends_at:'2099-01-01T10:30',phone:'71234567',buyer_id:'someone-else',status:'closed'}),'auction-id');
  assert.equal(call.name,'publish_auction');
  assert.equal(call.args.p_title,'Equipos');
  assert.equal(call.args.p_whatsapp_phone,'59171234567');
  assert.ok(!('buyer_id' in call.args));
  assert.ok(!('status' in call.args));
});

test('errores de servidor se propagan; sin sesión/configuración no hay RPC', async () => {
  const failure = {code:'P0001',message:'AUTH_REQUIRED'};
  const service = createMarketplaceService(async () => ({rpc:async () => ({data:null,error:failure})}));
  await assert.rejects(service.getContact('test'),error => error === failure);
  await assert.rejects(createMarketplaceService(async () => null).getAuction('test'),/AUTH_REQUIRED/);
});

test('imagen opcional: normaliza HTTPS y rechaza esquemas, credenciales, espacios y URL excesiva', () => {
  assert.equal(normalizeImageUrl(''), null);
  assert.equal(normalizeImageUrl(null), null);
  assert.equal(normalizeImageUrl(' HTTPS://images.example.com/photo.jpg?size=1200 '), 'https://images.example.com/photo.jpg?size=1200');
  for (const url of ['http://example.com/a.jpg','javascript:alert(1)','data:image/svg+xml,abc','/images/test.jpg','https://user:password@example.com/photo.jpg','https://example.com/my photo.jpg','https://example.com\\photo.jpg','https://example.com/'+ 'x'.repeat(2048)]) assert.throws(() => normalizeImageUrl(url), /INVALID_IMAGE_URL/);
  assert.equal(normalizeAuction({ id:'old', deadline:'2099-01-01' }).image_url, null);
});

test('publicación incluye imagen validada y rechaza una URL insegura antes de invocar Supabase', async () => {
  const calls = [];
  const service = createMarketplaceService(async () => ({ rpc: async (name,args) => { calls.push({name,args}); return {data:'auction'}; } }));
  const values = {title:'Equipos',description:'Equipos para oficina',category:'Tecnología',city:'La Paz',max_budget:'2000',ends_at:'2099-01-01T10:30',image_url:'https://images.example.com/laptop.jpg'};
  await service.publish(values);
  assert.equal(calls[0].args.p_image_url, values.image_url);
  await assert.rejects(service.publish({...values,image_url:'javascript:alert(1)'}), /INVALID_IMAGE_URL/);
  assert.equal(calls.length, 1);
});

test('servidor antiguo: permite publicar sin imagen y no descarta silenciosamente una imagen solicitada', async () => {
  const calls = [];
  const service = createMarketplaceService(async () => ({ rpc: async (name,args) => {
    calls.push(args); return 'p_image_url' in args ? {error:{code:'PGRST202'}} : {data:'old-auction'};
  } }));
  const values = {title:'Insumos',description:'Material para oficina',category:'Insumos',city:'Sucre',max_budget:'500',ends_at:'2099-01-01T10:30'};
  assert.equal(await service.publish(values), 'old-auction');
  assert.equal(calls.length, 2);
  assert.ok(!('p_image_url' in calls[1]));
  await assert.rejects(service.publish({...values,image_url:'https://images.example.com/supplies.png'}), /IMAGE_FEATURE_UNAVAILABLE/);
  assert.equal(calls.length, 3);
});

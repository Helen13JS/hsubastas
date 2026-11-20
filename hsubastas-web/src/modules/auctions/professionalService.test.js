import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfessionalService,draftPayload,requirementPayload,proposalPayload} from './professionalService.js';
import {createBidService} from '../bidding/bidService.js';
const values={title:' Equipos ',description:'Cinco equipos',category:'Tecnología',city:'Sucre',max_budget:'5000',ends_at:'2099-01-01T12:00'};
test('borrador permite datos incompletos sin aceptar propietario ni estado',async()=>{
  let call;const service=createProfessionalService(async()=>({rpc:async(name,args)=>{call={name,args};return{data:'draft'};}}));
  assert.equal(await service.saveDraft({title:' Parcial ',buyer_id:'otro',status:'closed'}),'draft');
  assert.equal(call.name,'save_requirement_draft');assert.equal(call.args.p_id,null);
  assert.equal(call.args.p_data.title,'Parcial');assert.ok(!('buyer_id' in call.args.p_data));assert.ok(!('status' in call.args.p_data));
  assert.equal(draftPayload({}).ends_at,'');
});
test('edición y publicación de borrador requieren datos completos, validan fecha y rechazan imagen insegura',async()=>{
  const calls=[];const service=createProfessionalService(async()=>({rpc:async(name,args)=>{calls.push({name,args});return{data:'auction'};}}));
  await service.edit('a',values);await service.publishDraft(values,'d');
  assert.equal(calls[0].name,'edit_requirement');assert.equal(calls[1].name,'publish_requirement_draft');assert.equal(calls[1].args.p_id,'d');
  assert.equal(calls[0].args.p_data.ends_at,'2099-01-01T16:00:00.000Z');
  assert.throws(()=>requirementPayload({...values,max_budget:'0'}),/INVALID_AMOUNT/);
  assert.throws(()=>requirementPayload({...values,image_url:'javascript:alert(1)'}),/INVALID_IMAGE_URL/);
  assert.throws(()=>requirementPayload({...values,title:''}),/INVALID_AUCTION/);
});
test('cancelación exige motivo y propaga el rechazo de propietario/pujas',async()=>{
  const service=createProfessionalService(async()=>({rpc:async()=>({error:{message:'NOT_AUCTION_OWNER'}})}));
  assert.throws(()=>service.cancel('a','no'),/INVALID_CANCEL_REASON/);
  await assert.rejects(service.cancel('a','Cambio documentado del requerimiento'),e=>e.message==='NOT_AUCTION_OWNER');
  const locked=createProfessionalService(async()=>({rpc:async()=>({error:{message:'EDIT_HAS_BIDS'}})}));
  await assert.rejects(locked.edit('a',values),e=>e.message==='EDIT_HAS_BIDS');
});
test('propuesta detallada valida condiciones y nunca permite elegir identidad ni verificación',async()=>{
  let call;const service=createBidService(async()=>({rpc:async(name,args)=>{call={name,args};return{data:'bid'};}}));
  await service.submit('a','4500',{delivery_days:'15',warranty:' Un año ',technical_notes:' Instalación incluida ',provider_id:'otro',provider_verified:true});
  assert.equal(call.name,'submit_detailed_bid');assert.deepEqual(call.args,{p_auction_id:'a',p_amount:4500,p_delivery_days:15,p_warranty:'Un año',p_technical_notes:'Instalación incluida'});
  assert.deepEqual(proposalPayload({}),{p_delivery_days:null,p_warranty:null,p_technical_notes:null});
  for(const delivery_days of ['0','-1','1.5','3651','1e2'])assert.throws(()=>proposalPayload({delivery_days}),/INVALID_PROPOSAL/);
  assert.throws(()=>proposalPayload({warranty:'x'.repeat(2001)}),/INVALID_PROPOSAL/);
  assert.throws(()=>proposalPayload({technical_notes:'x'.repeat(3001)}),/INVALID_PROPOSAL/);
});
test('listado anterior solo se usa si falta la nueva RPC, nunca ante rechazo de autorización',async()=>{
  const names=[];const service=createBidService(async()=>({rpc:async name=>{names.push(name);return name==='list_detailed_auction_offers'?{error:{code:'PGRST202'}}:{data:[]};}}));
  assert.deepEqual(await service.list('a'),[]);assert.deepEqual(names,['list_detailed_auction_offers','list_auction_offers']);
  const denied=createBidService(async()=>({rpc:async()=>({error:{message:'AUTH_REQUIRED'}})}));
  await assert.rejects(denied.list('a'),e=>e.message==='AUTH_REQUIRED');
});
test('verificación queda en RPC de administración, con rechazos de permisos conservados',async()=>{
  const service=createProfessionalService(async()=>({rpc:async(name,args)=>{
    assert.equal(name,'review_provider_verification');assert.deepEqual(args,{p_user_id:'p',p_approved:true,p_evidence:'Expediente revisado'});
    return {error:{message:'ADMIN_REQUIRED'}};
  }}));
  await assert.rejects(service.verify('p',true,'Expediente revisado'),e=>e.message==='ADMIN_REQUIRED');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {captureEvent,verifyWebhook} from './webhookCore.js';

const event={id:'WH-12345',event_type:'PAYMENT.CAPTURE.COMPLETED',resource:{id:'CAP-12345',status:'COMPLETED',amount:{value:'3.00',currency_code:'USD'},supplementary_data:{related_ids:{order_id:'ORDER-12345'}}}};
const headers=new Headers({'paypal-transmission-id':'transmission-1','paypal-transmission-time':'2026-11-27T12:00:00Z','paypal-cert-url':'https://api-m.sandbox.paypal.com/cert','paypal-auth-algo':'SHA256withRSA','paypal-transmission-sig':'signature'});

test('extrae solo una captura completa con orden e importe válidos',()=>{
  assert.deepEqual(captureEvent(event),{eventId:'WH-12345',orderId:'ORDER-12345',captureId:'CAP-12345',status:'COMPLETED',amount:3,currency:'USD'});
  assert.equal(captureEvent({...event,event_type:'CHECKOUT.ORDER.APPROVED'}),null);
  assert.throws(()=>captureEvent({...event,resource:{...event.resource,amount:{value:'3.00',currency_code:'BOB'}}}),/INVALID_CAPTURE_EVENT/);
  assert.throws(()=>captureEvent({...event,resource:{...event.resource,status:'PENDING'}}),/INVALID_CAPTURE_EVENT/);
});

test('verifica con PayPal y conserva el JSON original del evento',async()=>{
  const raw=' { "id" : "WH-12345", "event_type": "CHECKOUT.ORDER.APPROVED" } ';
  const calls=[];
  const fetcher=async(url,options)=>{calls.push({url,options});return url.endsWith('/token')?
    {ok:true,json:async()=>({access_token:'test-token'})}:
    {ok:true,json:async()=>({verification_status:'SUCCESS'})};};
  const result=await verifyWebhook({raw,headers,webhookId:'WEBHOOK-123',clientId:'client',secret:'server-secret',environment:'sandbox',fetcher});
  assert.equal(result.id,'WH-12345');
  assert.equal(calls.length,2);
  assert.ok(calls[1].options.body.includes(`"webhook_event":${raw}`));
  assert.ok(!calls[1].options.body.includes('"webhook_event":{"id":"WH-12345"'));
  assert.equal(calls[1].options.headers.Authorization,'Bearer test-token');
});

test('firma rechazada o certificado ajeno no llega a persistencia',async()=>{
  const fetcher=async(url)=>url.endsWith('/token')?{ok:true,json:async()=>({access_token:'token'})}:{ok:true,json:async()=>({verification_status:'FAILURE'})};
  await assert.rejects(verifyWebhook({raw:JSON.stringify(event),headers,webhookId:'WEBHOOK-123',clientId:'client',secret:'secret',environment:'sandbox',fetcher}),/INVALID_SIGNATURE/);
  const unsafe=new Headers(headers);unsafe.set('paypal-cert-url','https://example.com/cert');
  await assert.rejects(verifyWebhook({raw:JSON.stringify(event),headers:unsafe,webhookId:'WEBHOOK-123',clientId:'client',secret:'secret',environment:'sandbox',fetcher:()=>{throw Error('MUST_NOT_CALL');}}),/INVALID_SIGNATURE/);
});

import {createClient} from 'npm:@supabase/supabase-js@2';
import {captureEvent,verifyWebhook} from './webhookCore.js';

Deno.serve(async(request:Request)=>{
  const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
  if(request.method!=='POST')return reply({error:'METHOD_NOT_ALLOWED'},405);
  if(Number(request.headers.get('content-length')||0)>262144)return reply({error:'PAYLOAD_TOO_LARGE'},413);
  try{
    const raw=await request.text();
    if(raw.length>262144)return reply({error:'PAYLOAD_TOO_LARGE'},413);
    // Un cuerpo inválido no se envía a PayPal ni llega a la base de datos.
    JSON.parse(raw);
    const environment=Deno.env.get('PAYPAL_ENVIRONMENT')||'sandbox';
    const event=await verifyWebhook({raw,headers:request.headers,webhookId:Deno.env.get('PAYPAL_WEBHOOK_ID'),
      clientId:Deno.env.get('PAYPAL_CLIENT_ID'),secret:Deno.env.get('PAYPAL_CLIENT_SECRET'),environment});
    const capture=captureEvent(event);
    if(!capture)return reply({result:'ignored'});
    const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
    const {data,error}=await admin.rpc('apply_verified_paypal_capture',{
      p_event_id:capture.eventId,p_order_id:capture.orderId,p_capture_id:capture.captureId,
      p_status:capture.status,p_amount:capture.amount,p_currency:capture.currency,p_environment:environment,
    });
    if(error)throw new Error('WEBHOOK_STORAGE_ERROR');
    return reply({result:data});
  }catch(error){
    const code=error instanceof Error?error.message:'WEBHOOK_UNAVAILABLE';
    if(code==='INVALID_SIGNATURE')return reply({error:code},401);
    if(code==='INVALID_CAPTURE_EVENT'||error instanceof SyntaxError)return reply({error:'INVALID_EVENT'},400);
    return reply({error:'WEBHOOK_UNAVAILABLE'},503);
  }
});

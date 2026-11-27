const supported = new Map([
  ['PAYMENT.CAPTURE.COMPLETED','COMPLETED'],
  ['PAYMENT.CAPTURE.PENDING','PENDING'],
  ['PAYMENT.CAPTURE.DENIED','DENIED'],
]);

export function captureEvent(event) {
  const status=supported.get(event?.event_type);
  if(!status)return null;
  const resource=event.resource||{};
  const amount=Number(resource.amount?.value);
  if(typeof event.id!=='string'||typeof resource.id!=='string'
    ||typeof resource.supplementary_data?.related_ids?.order_id!=='string'
    ||resource.status!==status || resource.amount?.currency_code!=='USD'
    ||!Number.isFinite(amount)||amount<=0||amount>9999999999.99
    ||Math.round(amount*100)!==amount*100)throw new Error('INVALID_CAPTURE_EVENT');
  return {eventId:event.id,orderId:resource.supplementary_data.related_ids.order_id,
    captureId:resource.id,status,amount,currency:'USD'};
}

export async function verifyWebhook({raw,headers,webhookId,clientId,secret,environment,fetcher=fetch}) {
  if(!webhookId||!clientId||!secret||!['sandbox','live'].includes(environment))throw new Error('WEBHOOK_NOT_CONFIGURED');
  const names=['paypal-transmission-id','paypal-transmission-time','paypal-cert-url','paypal-auth-algo','paypal-transmission-sig'];
  const values=names.map(name=>headers.get(name));
  if(values.some(value=>!value))throw new Error('INVALID_SIGNATURE');
  let cert;
  try{cert=new URL(values[2]);}catch{throw new Error('INVALID_SIGNATURE');}
  if(cert.protocol!=='https:'||!['api-m.paypal.com','api-m.sandbox.paypal.com','api.paypal.com','api.sandbox.paypal.com'].includes(cert.hostname)
    ||values[3]!=='SHA256withRSA')throw new Error('INVALID_SIGNATURE');
  const base=environment==='live'?'https://api-m.paypal.com':'https://api-m.sandbox.paypal.com';
  const auth=await fetcher(`${base}/v1/oauth2/token`,{method:'POST',headers:{Authorization:`Basic ${btoa(`${clientId}:${secret}`)}`,'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=client_credentials',signal:AbortSignal.timeout(15000)});
  if(!auth.ok)throw new Error('PAYPAL_UNAVAILABLE');
  const token=(await auth.json()).access_token;
  if(!token)throw new Error('PAYPAL_UNAVAILABLE');
  // Inserta el JSON original del evento sin serializarlo de nuevo.
  const envelope=JSON.stringify({transmission_id:values[0],transmission_time:values[1],cert_url:values[2],auth_algo:values[3],transmission_sig:values[4],webhook_id:webhookId});
  const body=envelope.slice(0,-1)+`,"webhook_event":${raw}}`;
  const response=await fetcher(`${base}/v1/notifications/verify-webhook-signature`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error('PAYPAL_UNAVAILABLE');
  if((await response.json()).verification_status!=='SUCCESS')throw new Error('INVALID_SIGNATURE');
  return JSON.parse(raw);
}

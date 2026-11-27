import React,{useEffect,useState} from 'react';
import {getSupabaseClient} from '../js/supabaseClient.js';

const names={awaiting_provider:'Pendiente de aceptación',accepted:'Aceptada por el proveedor',shipped:'Entrega en curso',received:'Entrega recibida',completed:'Operación completada'};
const actions={awaiting_provider:['winner','accepted','Aceptar adjudicación'],accepted:['winner','shipped','Marcar entrega en curso'],shipped:['buyer','received','Confirmar recepción'],received:['buyer','completed','Confirmar conformidad']};
export default function FulfillmentPanel({auctionId,role,onChange=()=>{}}){
  const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[revision,setRevision]=useState(0),[showDispute,setShowDispute]=useState(false);
  useEffect(()=>{let active=true;setError('');getSupabaseClient().then(client=>client.rpc('get_fulfillment',{p_auction_id:auctionId})).then(({data,error})=>{if(error)throw error;if(active)setData(data);}).catch(()=>{if(active)setError('El seguimiento no está disponible. Comprueba que fulfillment.sql esté aplicado.');});return()=>{active=false;};},[auctionId,revision]);
  async function act(name,params){setBusy(true);setError('');try{const client=await getSupabaseClient();const result=await client.rpc(name,params);if(result.error)throw result.error;setRevision(v=>v+1);setShowDispute(false);onChange();}catch(failure){setError(failure?.message==='DISPUTE_OPEN'?'Hay un reclamo abierto. Espera su resolución.':'No se pudo guardar el cambio. Revisa el estado y vuelve a intentar.');}finally{setBusy(false);}}
  const next=actions[data?.status];
  return <section className="portal-panel fulfillment-panel" aria-labelledby="fulfillment-title"><h4 id="fulfillment-title">Entrega y conformidad</h4><p className="market-help">El comprador y el ganador registran los pasos de entrega. Estos estados no transfieren fondos al proveedor.</p>
    {error&&<p role="alert" className="market-status" data-error="true">{error}</p>}
    {!data&&<p role="status">Cargando seguimiento…</p>}
    {data&&<><p><strong>Estado: {names[data.status]||data.status}</strong></p>{data.dispute&&<div className="market-status" role="status"><strong>Reclamo {data.dispute.status==='open'?'abierto':'resuelto'}</strong><p>{data.dispute.reason}</p>{data.dispute.resolution&&<p>Resolución: {data.dispute.resolution}</p>}</div>}
      {next?.[0]===role&&data.dispute?.status!=='open'&&<button type="button" className="button button-dark" disabled={busy} onClick={()=>act('advance_fulfillment',{p_auction_id:auctionId,p_action:next[1]})}>{next[2]}</button>}
      {!data.dispute&&data.status!=='completed'&&<div className="fulfillment-dispute"><button type="button" className="text-link" onClick={()=>setShowDispute(v=>!v)} disabled={busy}>Tengo un problema con esta operación</button>{showDispute&&<form className="market-form" onSubmit={e=>{e.preventDefault();const reason=new FormData(e.currentTarget).get('reason');void act('open_auction_dispute',{p_auction_id:auctionId,p_reason:reason});}}><label>Explica el problema<textarea name="reason" required minLength={20} maxLength={2000} rows={4}/></label><button type="submit" className="button button-outline" disabled={busy}>Abrir reclamo</button></form>}</div>}
      {!!data.events?.length&&<details><summary>Historial de seguimiento ({data.events.length})</summary><ol>{data.events.map((event,index)=><li key={index}>{new Date(event.created_at).toLocaleString('es-BO',{timeZone:'America/La_Paz'})} · {event.type}{event.note?` · ${event.note}`:''}</li>)}</ol></details>}</>}
  </section>;
}

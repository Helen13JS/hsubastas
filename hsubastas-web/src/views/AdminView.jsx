import React,{useEffect,useState} from 'react';
import {useAuth} from '../context/AuthContext.jsx';
import {createChatService} from '../modules/chat/chatService.js';
import {getSupabaseClient} from '../js/supabaseClient.js';
import PaymentAdminPanel from '../components/PaymentAdminPanel.jsx';
import ProviderVerification from '../components/ProviderVerification.jsx';
import AdminDisputes from '../components/AdminDisputes.jsx';
import AdminAuctions from '../components/AdminAuctions.jsx';

const access=createChatService();
const labels={users:'Usuarios registrados',active_auctions:'Subastas activas',expired_auctions:'Plazos finalizados sin adjudicar',awarded_auctions:'Subastas adjudicadas',cancelled_auctions:'Subastas canceladas',bids:'Ofertas registradas',support_threads:'Conversaciones de soporte',qr_pending_review:'Pagos QR por revisar'};
export default function AdminView({openAuth}) {
  const {user}=useAuth();
  const [state,setState]=useState({loading:true}),[revision,setRevision]=useState(0);
  useEffect(()=>{
    if(!user)return;
    let active=true,permitted=false;
    setState({loading:true});
    (async()=>{try{
      const allowed=await access.isAdmin();
      if(!allowed){if(active)setState({denied:true});return;}
      permitted=true;
      const client=await getSupabaseClient();
      const {data,error}=await client.rpc('admin_dashboard_summary');
      if(error)throw error;
      if(active)setState({data});
    }catch{if(active)setState({allowed:permitted,error:permitted?'No se pudieron cargar las cifras. Comprueba que admin-dashboard.sql esté aplicado. Las demás herramientas administrativas siguen disponibles.':'No se pudo comprobar el acceso administrativo. Vuelve a intentar.'});}})();
    return ()=>{active=false;};
  },[user?.id,revision]);
  if(!user)return <section className="container section access-gate"><h1>Administración</h1><p>Inicia sesión con una cuenta administrativa.</p><button className="button button-dark" onClick={()=>openAuth('login')}>Iniciar sesión</button></section>;
  if(state.denied)return <section className="container section access-gate"><h1>Acceso restringido</h1><p>Tu cuenta no tiene permisos administrativos.</p><a href="#/panel" className="button button-outline">Ir a mi panel</a></section>;
  return <section className="container section dashboard-view"><div className="view-heading"><div><p className="eyebrow">OPERACIÓN HSUBASTAS</p><h1>Panel administrativo</h1><p>Estado general y tareas de revisión autorizadas.</p></div><button type="button" className="button button-outline" onClick={()=>setRevision(v=>v+1)}>Actualizar ↻</button></div>{state.loading&&<p role="status">Comprobando acceso y cargando cifras…</p>}{state.error&&<p role="alert" className="market-status" data-error="true">{state.error}</p>}{state.data&&<><div className="dashboard-metrics">{Object.entries(labels).map(([key,label])=><article className="portal-panel" key={key}><small>{label}</small><strong>{state.data[key]??'—'}</strong></article>)}</div><p className="market-help">Cifras generadas por el servidor. Las subastas vencidas conservan su historial para adjudicar ofertas recibidas a tiempo.</p></>}{(state.data||state.allowed)&&<><div className="dashboard-actions"><a className="button button-outline" href="#/subastas">Revisar catálogo</a><a className="button button-outline" href="#/perfil">Mi cuenta</a></div><AdminAuctions/><ProviderVerification/><PaymentAdminPanel/><AdminDisputes/><div className="portal-panel"><h2>Atención al cliente</h2><p>La bandeja de conversaciones está en el botón Soporte de la esquina inferior.</p></div></>}</section>;
}

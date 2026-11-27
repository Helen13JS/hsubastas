import React, {useEffect, useState} from 'react';
import {useAuth} from '../context/AuthContext.jsx';
import {listMyAuctions} from '../modules/auctions/auctionService.js';
import {createProfessionalService} from '../modules/auctions/professionalService.js';
import {createChatService} from '../modules/chat/chatService.js';

const professional = createProfessionalService();
const chat = createChatService();
export default function DashboardView({openAuth}) {
  const {user, profile} = useAuth();
  const [data,setData]=useState(null),[error,setError]=useState(''),[revision,setRevision]=useState(0);
  const [admin,setAdmin]=useState(false);
  useEffect(()=>{if(!user)return;let active=true;chat.isAdmin().then(value=>{if(active)setAdmin(value===true);}).catch(()=>{if(active)setAdmin(false);});return ()=>{active=false;};},[user?.id]);
  useEffect(()=>{
    if(!user)return;
    let active=true;
    setData(null); setError('');
    Promise.all([listMyAuctions(),professional.drafts()]).then(([auctions,drafts])=>{
      if(active)setData({auctions,drafts});
    }).catch(()=>{if(active)setError('No pudimos cargar tu actividad. Intenta actualizar el panel.');});
    return ()=>{active=false;};
  },[user?.id,revision]);
  if(!user)return <section className="container section access-gate"><h1>Tu panel personal</h1><p>Inicia sesión para consultar tus publicaciones, resultados y borradores.</p><button className="button button-dark" onClick={()=>openAuth('login')}>Iniciar sesión</button></section>;
  const auctions=data?.auctions||[], drafts=data?.drafts||[];
  const awarded=auctions.filter(item=>item.awarded_bid_id).length;
  const active=auctions.filter(item=>item.status==='active'&&new Date(item.ends_at)>new Date()).length;
  return <section className="container section dashboard-view"><div className="view-heading"><div><p className="eyebrow">ESPACIO PERSONAL</p><h1>Hola, {profile?.name||'usuario'}</h1><p>Gestiona tus adquisiciones y propuestas desde un solo lugar.</p></div><button type="button" className="button button-outline" onClick={()=>setRevision(value=>value+1)}>Actualizar ↻</button></div>
    {error&&<p role="alert" className="market-status" data-error="true">{error}</p>}
    {!data&&!error&&<p role="status">Cargando tu actividad…</p>}
    {data&&<><div className="dashboard-metrics"><article className="portal-panel"><small>Requerimientos activos</small><strong>{active}</strong></article><article className="portal-panel"><small>Adjudicaciones relacionadas</small><strong>{awarded}</strong></article><article className="portal-panel"><small>Borradores</small><strong>{drafts.length}</strong></article></div><div className="dashboard-actions"><a className="button button-dark" href="#/publicar">Publicar requerimiento</a><a className="button button-outline" href="#/subastas?mine=1">Ver toda mi actividad</a><a className="button button-outline" href="#/subastas">Explorar oportunidades</a><a className="button button-outline" href="#/perfil">Editar mi perfil</a>{admin&&<a className="button button-outline" href="#/administracion">Administración</a>}</div><div className="portal-panel"><h2>Actividad reciente</h2>{auctions.length?<ul className="dashboard-list">{auctions.slice(0,6).map(item=><li key={item.id}><a href={`#/subastas?mine=1&auction=${encodeURIComponent(item.id)}`}><strong>{item.title}</strong><span>{item.awarded_bid_id?'Adjudicada':item.status==='cancelled'?'Cancelada':new Date(item.ends_at)<=new Date()?'Plazo finalizado':'Activa'} · {item.city||'Bolivia'}</span></a></li>)}</ul>:<p>Tu actividad aparecerá aquí después de publicar o presentar una oferta.</p>}</div></>}
  </section>;
}

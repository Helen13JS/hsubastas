import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { createChatService, chatError } from '../modules/chat/chatService.js';
import SelectMenu from './SelectMenu.jsx';
import ChatPanel from './ChatPanel.jsx';
import {resolveSupportAccess} from '../modules/chat/supportAccess.js';
const service = createChatService();
function Inbox({chatService=service}) {
  const [threads, setThreads] = useState([]), [selected, setSelected] = useState(''), [error, setError] = useState('');
  const [loading,setLoading]=useState(true),[attempt,setAttempt]=useState(0);
  useEffect(() => {
    let active = true;
    async function load() { try { const data = await chatService.inbox(); if (active) { setThreads(data); setError(''); } } catch (failure) { if (active) setError(chatError(failure)); } finally {if(active)setLoading(false);} }
    void load(); const timer = setInterval(load, 10000);
    return () => { active = false; clearInterval(timer); };
  }, [chatService,attempt]);
  return <><SelectMenu className="chat-inbox" label="Bandeja de soporte" value={selected} onChange={setSelected} placeholder="Selecciona una conversación" disabled={!threads.length} options={threads.map(thread=>({value:thread.id,label:thread.customer_name || 'Usuario de HSubastas',description:`Conversación · ${thread.id.slice(0,8)}`}))}/>{loading&&<p role="status">Recuperando conversaciones…</p>}{!loading&&!error&&!threads.length && <p>Aún no hay consultas.</p>}{error && <p role="alert">{error} <button type="button" className="text-link" onClick={()=>setAttempt(value=>value+1)}>Reintentar bandeja</button></p>}{selected && <ChatPanel key={selected} threadId={selected} title="Atención al cliente"/>}</>;
}
export default function SupportWidget({ openAuth, chatService=service }) {
  const { user,session } = useAuth();
  const [open, setOpen] = useState(false), [access,setAccess]=useState(null),[attempt,setAttempt]=useState(0);
  const state=access && access.userId===user?.id?access.status:'checking',admin=state==='admin';
  const toggle = useRef(null), close = useRef(null);
  useEffect(() => {
    let active = true;
    if(!open||!user)return;
    const userId=user.id;
    setAccess({userId,status:'checking'});
    void resolveSupportAccess(chatService).then(status=>{if(active)setAccess({userId,status});}).catch(()=>{if(active)setAccess({userId,status:'error'});});
    return () => { active = false; };
  }, [user?.id,session?.access_token,open,attempt,chatService]);
  useEffect(() => { if (open) close.current?.focus(); }, [open]);
  function hide() { setOpen(false); toggle.current?.focus(); }
  return <aside className="support-widget" aria-label="Soporte HSubastas">
    {open && <section className="support-window rounded-2xl shadow-xl" role="dialog" aria-labelledby="support-title" onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); hide(); } }}>
      <header className="support-heading"><div><strong id="support-title">{admin ? 'Administración de soporte' : 'Soporte HSubastas'}</strong><small>Atención del equipo · respuestas según disponibilidad</small></div><button type="button" ref={close} onClick={hide} aria-label="Cerrar chat de soporte">×</button></header>
      <div className="support-content">{!user ? <><p>Inicia sesión para conversar con nuestro equipo y conservar tus mensajes.</p><button className="button button-dark" onClick={() => { hide(); openAuth('login'); }}>Iniciar sesión</button></> : state==='checking' ? <p role="status">Comprobando tu acceso a soporte…</p> : state==='error' ? <div role="alert"><p>No se pudo comprobar tu acceso. Tus conversaciones guardadas no se han eliminado.</p><button type="button" className="button button-outline" onClick={()=>setAttempt(value=>value+1)}>Reintentar acceso</button></div> : admin ? <Inbox chatService={chatService}/> : <ChatPanel title="Conversación con soporte"/>}</div>
    </section>}
    <button type="button" ref={toggle} className="support-toggle" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-label={open ? 'Cerrar soporte en línea' : 'Abrir soporte en línea'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-3 2V11.5a10 10 0 0 1 20 0Z"/><path d="M6 11h10M6 15h7"/></svg><span>Soporte</span></button>
  </aside>;
}

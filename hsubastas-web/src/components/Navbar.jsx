import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import BrandLogo from './BrandLogo.jsx';
function Navbar({ route, openAuth, notifications, notificationError, onReadNotifications }) {
  const { user, profile, loading } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 48);
    update(); window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  const links = [["/inicio", "Inicio"], ["/subastas", "Explorar Subastas"], ["/como-funciona", "C\xF3mo Funciona"], ["/publicar", "Publicar Requerimiento"], ...(user ? [["/panel", "Mi panel"]] : [])];
  return <header className={`portal-header${route === '/inicio' && !scrolled ? ' portal-header--over-hero' : ''}`}>
    <div className="portal-topbar"><div className="container"><span>Bolivia <span aria-hidden="true">/</span> Adquisiciones B2B · C2B</span><a href="https://wa.me/59168647272" target="_blank" rel="noopener noreferrer">Coordinación comercial <span>+591 68647272 ↗</span></a></div></div>
    <div className="portal-nav container">
    <BrandLogo/>
    <nav className="portal-menu" aria-label="Navegación principal">{links.map(([path, label]) => <a key={path} href={`#${path}`} aria-current={route === path ? "page" : void 0}>{label}</a>)}</nav>
    <div className="portal-user">{user ? <>
      <details className="notifications"><summary aria-label="Notificaciones"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>{notifications.some(item=>!item.read_at) && <span className="notification-count">{notifications.filter(item=>!item.read_at).length}</span>}</summary><div className="notification-panel"><strong>Notificaciones</strong>{notificationError && <p role="status">No se pudieron consultar los avisos. Comprueba notifications.sql.</p>}{notifications.length ? notifications.map((item) => <a key={item.id} href={`#/subastas?auction=${encodeURIComponent(item.auction_id)}&mine=1`}>{item.message}<small>{new Date(item.created_at).toLocaleString('es-BO',{timeZone:'America/La_Paz'})}{!item.read_at?' · Nuevo':''}</small></a>) : !notificationError&&<p>Sin notificaciones recientes.</p>}{notifications.some(item=>!item.read_at)&&<button type="button" className="text-link" onClick={onReadNotifications}>Marcar como leídas</button>}<a href="#/subastas?mine=1">Ver mi actividad →</a></div></details>
      <a className="profile-link" href="#/perfil" aria-current={route === "/perfil" ? "page" : void 0}><span className="profile-avatar" aria-hidden="true">{(profile?.name || "U").slice(0, 1).toUpperCase()}</span><span><strong>{profile?.name || "Mi cuenta"}</strong><small>Cuenta registrada</small></span></a>
    </> : <><button type="button" className="text-link" disabled={loading} onClick={() => openAuth("login")}>{loading ? "Conectando\u2026" : "Iniciar sesi\xF3n"}</button><button type="button" className="button button-dark" disabled={loading} onClick={() => openAuth("register")}>Registrarse</button></>}</div>
  </div></header>;
}
export {
  Navbar as default
};

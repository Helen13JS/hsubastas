import React, { useEffect, useState } from "react";
import { useAuth } from "./context/AuthContext.jsx";
import { listNotifications, markNotificationsRead } from './modules/notifications/notificationService.js';
import { resolveRoute, navigate } from "./routing.js";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import AuthDialog from "./components/AuthDialog.jsx";
import HomeView from "./views/HomeView.jsx";
import AuctionsView from "./views/AuctionsView.jsx";
import CreateView from "./views/CreateView.jsx";
import ProfileView from "./views/ProfileView.jsx";
import SupportWidget from './components/SupportWidget.jsx';
import TechnologyView from './views/TechnologyView.jsx';
import DashboardView from './views/DashboardView.jsx';
import AdminView from './views/AdminView.jsx';
function App() {
  const [hash, setHash] = useState(() => typeof window === "undefined" ? "" : window.location.hash), [authMode, setAuthMode] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('recovery') === '1' ? 'reset' : null), [notifications, setNotifications] = useState([]), [notificationError, setNotificationError] = useState(false);
  const { user } = useAuth();
  const [notificationUser,setNotificationUser] = useState(null);
  const { path, query } = resolveRoute(hash);
  useEffect(() => {
    const changed = () => setHash(window.location.hash);
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  useEffect(() => {
    const section = path.slice(1), target = document.getElementById(section);
    if (target) target.scrollIntoView({ behavior: "auto", block: "start" });
    else window.scrollTo({ top: 0, behavior: "auto" });
    document.getElementById("portal-main")?.focus({ preventScroll: true });
  }, [path]);
  useEffect(() => {
    let alive = true;
    setNotifications([]);
    setNotificationUser(user?.id);
    setNotificationError(false);
    async function load() {
      if (!user) return;
      try {
        const items = await listNotifications();
        if (alive) {
          setNotifications(items);
          setNotificationError(false);
        }
      } catch {
        if (alive) {
          setNotifications([]);
          setNotificationError(true);
        }
      }
    }
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 3e4);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [user?.id]);
  async function readNotifications(){
    try { await markNotificationsRead(); setNotifications(items=>items.map(item=>({...item,read_at:item.read_at||new Date().toISOString()}))); }
    catch { setNotificationError(true); }
  }
  let content;
  if (path === "/subastas") content = <AuctionsView key={user?.id||'guest'} openAuth={setAuthMode} navigate={navigate} query={query} />;
  else if (path === "/publicar") content = <CreateView key={`${user?.id||'guest'}-${query.toString()}`} openAuth={setAuthMode} navigate={navigate} query={query} />;
  else if (path === "/perfil") content = <ProfileView key={user?.id||'guest'} openAuth={setAuthMode} />;
  else if (path === "/panel") content = <DashboardView key={user?.id||'guest'} openAuth={setAuthMode} />;
  else if (path === "/administracion") content = <AdminView key={user?.id||'guest'} openAuth={setAuthMode} />;
  else if (path === '/tecnologia') content = <TechnologyView/>;
  else if (path === "/no-encontrado") content = <section className="container section access-gate"><h1>No encontramos esta sección</h1><a href="#/inicio" className="button button-dark">Volver al inicio</a></section>;
  else content = <HomeView navigate={navigate} />;
  function closeAuth(){setAuthMode(null);if(typeof window!=='undefined'&&new URLSearchParams(window.location.search).has('recovery')){const url=new URL(window.location.href);url.searchParams.delete('recovery');window.history.replaceState({},'',url.pathname+url.search+url.hash);}}
  return <><a href="#portal-main" className="skip-link" onClick={(event) => {
    event.preventDefault();
    document.getElementById("portal-main").focus();
  }}>Saltar al contenido</a><Navbar route={path} openAuth={setAuthMode} notifications={notificationUser===user?.id?notifications:[]} notificationError={notificationUser===user?.id&&notificationError} onReadNotifications={readNotifications} /><main id="portal-main" tabIndex={-1} className={`portal-main${path === '/inicio' ? ' portal-main--home' : ''}`}>{content}</main><Footer /><SupportWidget key={user?.id || 'guest'} openAuth={setAuthMode}/>{authMode && <AuthDialog key={authMode} initialMode={authMode} onClose={closeAuth} />}</>;
}
export {
  App as default
};

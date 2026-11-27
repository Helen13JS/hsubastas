import React, { useCallback, useDeferredValue, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { hasSupabaseConfig } from "../js/supabaseClient.js";
import { searchActiveAuctions, listMyAuctions, watchAuctions, getAuctionErrorMessage } from "../modules/auctions/auctionService.js";
import { createMarketplaceService, categories, marketplaceError } from "../modules/auctions/marketplaceService.js";
import { demoAuctions } from "../modules/auctions/demoAuctions.js";
import SelectMenu from '../components/SelectMenu.jsx';
import RequirementDrafts from '../components/RequirementDrafts.jsx';
import AuctionCard from '../components/AuctionCard.jsx';
import AuctionDetail from "../components/AuctionDetail.jsx";
const service = createMarketplaceService(), demo = !hasSupabaseConfig();
function AuctionsView({ openAuth, navigate, query }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]), [mine, setMine] = useState(query.get("mine") === "1"), [search, setSearch] = useState(""), [category, setCategory] = useState(categories.includes(query.get('category')) ? query.get('category') : ''), [message, setMessage] = useState(""), [loading, setLoading] = useState(true), [live, setLive] = useState(false), [selected, setSelected] = useState(null), [now, setNow] = useState(Date.now());
  const [hasMore,setHasMore]=useState(false),[loadingMore,setLoadingMore]=useState(false);
  const deferredSearch=useDeferredValue(search);
  const pageSize=12;
  const revision = useRef(0), requestedId = query.get("auction");
  useEffect(() => setMine(query.get("mine") === "1"), [query.toString()]);
  useEffect(() => setCategory(categories.includes(query.get('category')) ? query.get('category') : ''), [query.toString()]);
  const reload = useCallback(async () => {
    const version = ++revision.current;
    setLoading(true);
    try {
      const page = demo || mine ? null : await searchActiveAuctions({search:deferredSearch,category,limit:pageSize+1,offset:0});
      const data = demo ? mine ? [] : demoAuctions : mine ? await listMyAuctions() : page.slice(0,pageSize);
      if (version === revision.current) {
        setItems(data);
        setHasMore(Boolean(page&&page.length>pageSize));
        setMessage("");
      }
    } catch (error) {
      if (version === revision.current) {
        setItems([]);
        setMessage(getAuctionErrorMessage(error));
      }
    } finally {
      if (version === revision.current) setLoading(false);
    }
  }, [mine, user?.id,deferredSearch,category]);
  async function loadMore(){
    if(loadingMore||loading||!hasMore||mine||demo)return;
    const version=revision.current,offset=items.length;
    setLoadingMore(true);
    try{
      const page=await searchActiveAuctions({search:deferredSearch,category,limit:pageSize+1,offset});
      if(version!==revision.current)return;
      setItems(current=>current.length===offset?[...current,...page.slice(0,pageSize)]:current);
      setHasMore(page.length>pageSize);
    }catch(error){if(version===revision.current)setMessage(getAuctionErrorMessage(error));}
    finally{setLoadingMore(false);}
  }
  useEffect(() => {
    setItems([]);
    setSelected(null);
    void reload();
    let alive = true, stop = () => {
    };
    if (!demo) void watchAuctions(() => {
      if (alive) void reload();
    }, (status) => {
      if (alive) setLive(status === "SUBSCRIBED");
    }).then((cleanup) => {
      if (alive) stop = cleanup;
      else cleanup();
    }).catch(() => {
    });
    const poll = setInterval(() => {
      if (!document.hidden) void reload();
    }, 3e4), clock = setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, 1e3);
    const visible = () => {
      if (!document.hidden) {
        setNow(Date.now());
        void reload();
      }
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      alive = false;
      revision.current++;
      stop();
      clearInterval(poll);
      clearInterval(clock);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [reload]);
  useEffect(() => {
    if (!requestedId) return;
    let active = true;
    if (demo) {
      setSelected(demoAuctions.find((item) => item.id === requestedId) || null);
      return;
    }
    void service.getAuction(requestedId).then((data) => {
      if (active) setSelected(data);
    }).catch((error) => {
      if (active) setMessage(marketplaceError(error));
    });
    return () => {
      active = false;
    };
  }, [requestedId, user?.id]);
  const filtered = mine || demo ? items.filter((item) => (mine || new Date(item.ends_at).getTime() > now) && (!category || item.category === category) && `${item.title} ${item.city} ${item.description}`.toLocaleLowerCase("es").includes(search.toLocaleLowerCase("es"))) : items.filter(item=>new Date(item.ends_at).getTime()>now);
  return <section className="container section"><div className="view-heading"><div><p className="eyebrow">PORTAL DE OPORTUNIDADES</p><h1>Explorar subastas inversas</h1><p>Requerimientos corporativos. Presupuestos claros. Ofertas a la baja.</p></div><a className="button button-dark" href="#/publicar">Publicar requerimiento +</a></div>
    <div className="catalog-toolbar"><div className="search-box"><label className="sr-only" htmlFor="portal-search">Buscar requerimientos</label><input id="portal-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por requerimiento, descripción o ciudad" /></div><SelectMenu className="category-label" label="Categoría" value={category} onChange={setCategory} options={[{value:"",label:"Todas las categorías"},...categories.map(item=>({value:item,label:item}))]}/></div>
    <div className="catalog-tabs" role="group" aria-label="Tipo de catálogo"><button className="text-link" aria-pressed={!mine} onClick={() => navigate("/subastas")}>Subastas activas</button><button className="text-link" aria-pressed={mine} onClick={() => navigate("/subastas?mine=1")}>Mi actividad</button><span className="connection">{demo ? "Vista de demostraci\xF3n" : live ? "\u25CF Actualizaciones en vivo" : "Actualizaci\xF3n peri\xF3dica"}</span></div>
    {mine && !user && !demo ? <div className="access-gate portal-panel"><p>Inicia sesión para ver tus requerimientos y ofertas.</p><button className="button button-dark" onClick={() => openAuth("login")}>Iniciar sesión</button></div> : <><div className="catalog-meta"><p role="status">{message || `${filtered.length} requerimientos ${demo ? "de ejemplo" : "disponibles"} · BOB`}</p><button className="text-link" disabled={loading} onClick={reload}>Actualizar ↻</button></div><div className="auction-grid" aria-busy={loading}>{filtered.map(item => <AuctionCard key={item.id} auction={item} demo={demo} now={now} onSelect={setSelected}/>)}</div>{!filtered.length && <p className="empty-state">{loading ? "Cargando requerimientos…" : message ? "No se pudo consultar el catálogo." : mine ? "Todavía no tienes requerimientos ni ofertas." : "No hay subastas que coincidan con tu búsqueda."}</p>}</>}
    {!mine&&!demo&&hasMore&&<div className="catalog-load-more"><button type="button" className="button button-outline" onClick={loadMore} disabled={loadingMore||loading}>{loadingMore?'Cargando…':'Cargar más subastas'}</button></div>}
    {mine && user && !demo && <RequirementDrafts key={user.id}/>}
    {selected && <AuctionDetail key={`${selected.id}-${user?.id || "public"}`} initial={selected} demo={demo} openAuth={openAuth} onUpdated={reload} onClose={() => {
    setSelected(null);
    if (requestedId) navigate(mine ? "/subastas?mine=1" : "/subastas");
  }} />}
  </section>;
}
export {
  AuctionsView as default
};

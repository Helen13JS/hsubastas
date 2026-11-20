import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { categories, createMarketplaceService, marketplaceError } from "../modules/auctions/marketplaceService.js";
import { attachSpecifications } from "../modules/auctions/specifications.js";
import { createProfessionalService } from '../modules/auctions/professionalService.js';
import SelectMenu from '../components/SelectMenu.jsx';
import {createImageUploadService} from '../modules/auctions/imageUploadService.js';
import AuctionImageField from '../components/AuctionImageField.jsx';
const service = createMarketplaceService(), professional = createProfessionalService(), images = createImageUploadService();
function CreateView({ openAuth, navigate, query = new URLSearchParams() }) {
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const editId = query.get('edit'), draftId = query.get('draft');
  const [savedDraft, setSavedDraft] = useState(draftId), [initial, setInitial] = useState({}), [preparing, setPreparing] = useState(Boolean(editId || draftId)), [loadFailed, setLoadFailed] = useState(false);
  const formRef = useRef(null);
  const [imageCategory, setImageCategory] = useState('');
  const imageFile=useRef(null), uploaded=useRef(null);
  function selectedFile(file){imageFile.current=file;uploaded.current=null;}
  async function prepareImage(values,id){
    const file=imageFile.current;
    if(file){
      if(uploaded.current?.file!==file){setMessage('Subiendo imagen…');const url=await images.upload(file);if(current.current!==id)throw new Error('AUTH_REQUIRED');uploaded.current={file,url};}
      values.image_url=uploaded.current.url;
    }
    return values;
  }
  const current = useRef(user?.id);
  current.current = user?.id;
  useEffect(() => () => {
    current.current = null;
  }, []);
  useEffect(() => {
    let active = true;
    if (!user || (!editId && !draftId)) return;
    async function load() {
      try {
        let data;
        if (draftId) {
          const rows = await professional.drafts(); data = rows.find(row => row.id === draftId)?.data;
          if (!data) throw new Error('AUCTION_UNAVAILABLE');
        } else {
          const auction = await service.getAuction(editId);
          if (auction.buyer_id !== user.id) throw new Error('NOT_AUCTION_OWNER');
          data = {...auction, phone: await service.getContact(editId), ends_at: new Date(new Date(auction.ends_at).getTime()-14400000).toISOString().slice(0,16)};
        }
        if (active) { setInitial(data); setImageCategory(data.category || ''); }
      } catch (error) { if (active) { setMessage(marketplaceError(error)); setLoadFailed(true); } }
      finally { if (active) setPreparing(false); }
    }
    void load(); return () => { active = false; };
  }, [user?.id, editId, draftId]);
  if (loading || preparing && user) return <p className="container section" role="status">Restaurando tu sesión…</p>;
  if (!user) return <section className="container section access-gate"><p className="eyebrow">PUBLICAR REQUERIMIENTO</p><h1>Tu próxima adquisición empieza aquí.</h1><p>Inicia sesión para publicar y recibir ofertas a la baja.</p><button className="button button-dark" onClick={() => openAuth("login")}>Iniciar sesión para publicar</button></section>;
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget)), id = user.id;
    setBusy(true);
    setMessage("");
    try {
      await prepareImage(values,id);
      const auctionId = editId ? await professional.edit(editId, values) : savedDraft ? await professional.publishDraft(values,savedDraft) : await service.publish(values);
      if (current.current === id) navigate(`/subastas?auction=${encodeURIComponent(auctionId)}&mine=1`);
    } catch (error) {
      if (current.current === id) setMessage(marketplaceError(error));
    } finally {
      setBusy(false);
    }
  }
  async function saveDraft() {
    if (busy || loadFailed) return;
    const values = Object.fromEntries(new FormData(formRef.current)), id = user.id;
    setBusy(true); setMessage('');
    try {
      await prepareImage(values,id);
      const result = await professional.saveDraft(values,savedDraft);
      if (current.current === id) { setSavedDraft(result); setMessage('Borrador guardado. Puedes retomarlo desde Mi actividad.'); }
    } catch (error) { if (current.current === id) setMessage(marketplaceError(error)); }
    finally { if (current.current === id) setBusy(false); }
  }
  function preview(event) {
    const form = event.currentTarget.form;
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    try {
      const date = /* @__PURE__ */ new Date(`${values.ends_at}:00-04:00`);
      if (!Number.isFinite(date.getTime())) throw new Error("INVALID_DEADLINE");
      const link = document.createElement("a");
      attachSpecifications(link, { ...values, id: "Borrador sin publicar", ends_at: date.toISOString() });
      link.click();
    } catch (error) {
      setMessage(marketplaceError(error));
    }
  }
  return <section className="container section"><div className="view-heading"><div><p className="eyebrow">NUEVA OPORTUNIDAD COMERCIAL</p><h1>{editId ? 'Editar requerimiento' : savedDraft ? 'Retomar borrador' : 'Publicar requerimiento'}</h1><p>Define las condiciones. Los proveedores compiten por ofrecerte una mejor opción.</p></div><a href="#/subastas" className="text-link">Explorar subastas →</a></div><div className="create-grid"><form ref={formRef} key={preparing ? "loading" : "ready"} className="market-form portal-panel" onSubmit={submit} aria-busy={busy}><fieldset disabled={busy || loadFailed}>
    <label>Título del lote<input name="title" defaultValue={initial.title || ""} maxLength={160} placeholder="Lote de 50 escritorios metálicos y sillas ejecutivas" required /></label><label>Descripción y especificaciones<textarea name="description" defaultValue={initial.description || ""} rows={5} maxLength={5e3} required /></label><div className="market-form-row"><SelectMenu className="form-category" label="Categoría" name="category" required value={imageCategory} disabled={busy||loadFailed} onChange={setImageCategory} placeholder="Selecciona una categoría" options={categories.map(item=>({value:item,label:item}))}/><label>Ciudad<input name="city" defaultValue={initial.city || ""} maxLength={100} required /></label></div><AuctionImageField category={imageCategory} initialUrl={initial.image_url || ""} onFileChange={selectedFile}/><div className="market-form-row"><label>Presupuesto máximo (BOB)<input name="max_budget" defaultValue={initial.max_budget || ""} type="number" min="0.01" step="0.01" max="999999999999.99" required /></label><label>Cierre (hora de Bolivia, UTC−4)<input name="ends_at" defaultValue={initial.ends_at || ""} type="datetime-local" required /></label></div><label>WhatsApp del comprador (opcional)<input name="phone" defaultValue={initial.phone || ""} type="tel" autoComplete="tel" placeholder="+591 71234567" maxLength={24} /></label><small>Al incluirlo, aceptas compartirlo con los usuarios identificados que consulten este requerimiento.</small><div className="form-actions"><button className="button button-dark" type="submit">{busy ? "Guardando…" : editId ? "Guardar cambios" : "Publicar requerimiento"}</button>{!editId && <button className="button button-outline" type="button" onClick={saveDraft}>Guardar borrador</button>}<button className="button button-outline" type="button" onClick={preview}>Vista previa del PDF ↓</button></div></fieldset>{message && <p className="market-status" data-error="true" role="status">{message}</p>}</form><aside className="portal-panel create-guide"><span className="eyebrow">UNA BUENA COMPRA EMPIEZA POR UN BUEN REQUERIMIENTO</span><h2>Ayuda a los proveedores a cotizar mejor.</h2><p>Detalla cantidades, materiales, entrega y garantía. Un presupuesto y plazo claros facilitan propuestas comparables.</p><p>Los borradores son privados. Puedes editar una publicación activa únicamente antes de recibir ofertas; los cambios se comprueban en el servidor.</p><p>La ficha PDF se genera con la información de tu requerimiento.</p></aside></div></section>;
}
export {
  CreateView as default
};

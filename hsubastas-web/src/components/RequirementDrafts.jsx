import React, {useEffect,useState} from 'react';
import {createProfessionalService} from '../modules/auctions/professionalService.js';
import {marketplaceError} from '../modules/auctions/marketplaceService.js';
const service = createProfessionalService();
export default function RequirementDrafts() {
  const [rows,setRows]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  useEffect(()=>{let active=true; service.drafts().then(data=>{if(active)setRows(data);}).catch(failure=>{if(active)setError(marketplaceError(failure));}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
  return <section className="portal-panel requirement-drafts" aria-labelledby="drafts-title"><h2 id="drafts-title">Mis borradores</h2><p className="market-help">Solo tú puedes verlos. Todavía no reciben ofertas.</p>{loading&&<p role="status">Consultando borradores…</p>}{error&&<p role="alert">{error}</p>}{!loading&&!error&&!rows.length&&<p>Aún no tienes borradores guardados.</p>}<ul>{rows.map(row=><li key={row.id}><div><strong>{row.data.title || 'Requerimiento sin título'}</strong><small>Guardado: {new Date(row.updated_at).toLocaleDateString('es-BO',{timeZone:'America/La_Paz'})}</small></div><a className="button button-outline" href={`#/publicar?draft=${row.id}`}>Retomar borrador ↗</a></li>)}</ul></section>;
}

import React, {useEffect,useState} from 'react';
import {createProfessionalService} from '../modules/auctions/professionalService.js';
import {marketplaceError} from '../modules/auctions/marketplaceService.js';
import {useAuth} from '../context/AuthContext.jsx';
const service=createProfessionalService();
export function VerifiedBadge({verified}) {
  return verified === true ? <span className="verified-badge" title="Validación institucional revisada por administración; no garantiza el cumplimiento de cada oferta.">✓ Proveedor Verificado</span> : null;
}
export default function ProviderVerification() {
  const {user}=useAuth();
  const [status,setStatus]=useState(null),[rows,setRows]=useState(null),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  useEffect(()=>{let active=true;service.verification().then(data=>{if(active)setStatus(data);}).catch(e=>{if(active)setError(marketplaceError(e));});service.verificationQueue().then(data=>{if(active)setRows(data);}).catch(e=>{if(active&&e.message!=='ADMIN_REQUIRED')setError(marketplaceError(e));});return()=>{active=false;};},[user?.id]);
  async function review(event) {
    event.preventDefault();if(busy)return;
    const form=event.currentTarget,values=new FormData(form);setBusy(true);setMessage('');setError('');
    try {await service.verify(values.get('user_id'),values.get('decision')==='approve',values.get('evidence'));setRows(await service.verificationQueue());setMessage('Revisión registrada en el historial institucional.');form.reset();}
    catch(e){setError(marketplaceError(e));}finally{setBusy(false);}
  }
  return <section className="portal-panel provider-verification"><h2>Verificación institucional</h2><p>{status ? status.approved ? <VerifiedBadge verified/> : 'Proveedor sin verificación institucional.' : 'Consultando verificación…'}</p><p className="market-help">La revisión requiere correo confirmado, WhatsApp registrado y comprobación administrativa de identidad y actividad comercial. Coordina la revisión con Soporte. La insignia no constituye garantía de una transacción.</p>{rows&&<form className="market-form" onSubmit={review}><h3>Revisión de proveedores · Administración</h3><label>Proveedor<select name="user_id" required disabled={busy}><option value="">Selecciona un usuario</option>{rows.filter(row=>row.id!==user?.id).map(row=><option key={row.id} value={row.id}>{row.name || row.email} · {row.approved?'Verificado':'Sin verificar'} · {row.email_confirmed&&row.has_phone?'Contacto completo':'Contacto incompleto'}</option>)}</select></label><label>Decisión<select name="decision" disabled={busy}><option value="approve">Aprobar verificación</option><option value="revoke">Retirar verificación</option></select></label><label>Referencia y motivo de la revisión<textarea name="evidence" required minLength={10} maxLength={1000} disabled={busy} placeholder="Referencia del expediente y comprobaciones realizadas. Evita incluir números de documentos personales."/></label><label className="verification-attestation"><input type="checkbox" required disabled={busy}/>Confirmo que revisé la identidad y la actividad comercial, o documenté el motivo para retirar la insignia.</label><button className="button button-dark" disabled={busy}>{busy?'Registrando…':'Registrar decisión institucional'}</button></form>}{error&&<p role="alert" className="market-status error">{error}</p>}{message&&<p role="status" className="market-status">{message}</p>}</section>;
}

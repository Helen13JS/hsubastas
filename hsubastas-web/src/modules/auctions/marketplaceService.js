import { getSupabaseClient } from '../../js/supabaseClient.js';
import { normalizeImageUrl } from './imageUrl.js';

export const categories = ['Tecnología', 'Construcción', 'Servicios', 'Insumos'];

export function normalizePhone(value) {
  if (!String(value ?? '').trim()) return null;
  const digits = String(value).replace(/[\s()+-]/g, '');
  const phone = /^[67]\d{7}$/.test(digits) ? `591${digits}` : digits;
  if (!/^591[67]\d{7}$/.test(phone)) throw new Error('INVALID_PHONE');
  return phone;
}

export function boliviaDeadline(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new Error('INVALID_DEADLINE');
  const date = new Date(`${value}:00-04:00`);
  if (!Number.isFinite(date.getTime()) || new Date(date.getTime() - 14400000).toISOString().slice(0,16) !== value || date <= new Date()) throw new Error('INVALID_DEADLINE');
  return date.toISOString();
}

export function validateAmount(value) {
  if (!/^\d+(\.\d{1,2})?$/.test(String(value))) throw new Error('INVALID_AMOUNT');
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0 || number > 999999999999.99) throw new Error('INVALID_AMOUNT');
  return number;
}

export function awardSummary(auction, bid) {
  const amount = new Intl.NumberFormat('es-BO',{minimumFractionDigits:2,maximumFractionDigits:2}).format(bid.offered_amount);
  return `Resumen de adjudicación | HSubastas\nRequerimiento: ${auction.title}\nReferencia: ${auction.id}\nOferta ganadora: ${bid.id}\nProveedor: ${bid.provider_name || 'Proveedor ganador'}\nImporte adjudicado: ${amount} BOB\nUbicación: ${auction.city || 'Bolivia'}\nCoordinemos el pago y la entrega del material.\nhsubastas.com.bo`;
}

export function whatsappLink(phone, title, summary = null) {
  const normalized = normalizePhone(phone);
  return normalized ? `https://wa.me/${normalized}?text=${encodeURIComponent(summary || `Hola, te contacto por el requerimiento «${title}» en HSubastas.`)}` : null;
}

export function marketplaceError(error) {
  const messages = {
    EDIT_HAS_BIDS: 'Ya existen ofertas. Las condiciones del requerimiento no pueden modificarse.',
    INVALID_CANCEL_REASON: 'Explica el motivo de cancelación con entre 10 y 1000 caracteres.',
    INVALID_PROPOSAL: 'Revisa el plazo de entrega (1–3650 días), garantía (2000 caracteres) y notas (3000 caracteres).',
    DRAFT_LIMIT: 'Alcanzaste el límite de 100 borradores.',
    ADMIN_REQUIRED: 'Solo administración puede realizar esta operación.',
    SELF_VERIFICATION_DENIED: 'Otro administrador debe revisar tu propia verificación.',
    VERIFICATION_CRITERIA: 'Se requiere correo confirmado y WhatsApp boliviano registrado.',
    INVALID_VERIFICATION: 'Registra una referencia de validación institucional de entre 10 y 1000 caracteres.',
    AUTH_REQUIRED: 'Inicia sesión para continuar.', PROFILE_REQUIRED: 'No se encontró tu perfil. Revisa la configuración de usuarios.',
    INVALID_AUCTION: 'Completa título, descripción, categoría y ciudad con datos válidos.',
    INVALID_AMOUNT: 'Ingresa un importe positivo con máximo dos decimales.',
    INVALID_DEADLINE: 'Elige una fecha de cierre futura (hora de Bolivia).',
    INVALID_PHONE: 'Ingresa un celular boliviano de 8 dígitos que empiece por 6 o 7, con o sin +591.',
    INVALID_AUCTION_IMAGE: 'Selecciona una imagen JPG, PNG o WebP de hasta 5 MB.',
    IMAGE_UPLOAD_FAILED: 'No se pudo subir la imagen. Revisa la conexión y la configuración de Storage en Supabase.',
    INVALID_IMAGE_URL: 'Usa una URL HTTPS válida para la imagen, sin espacios ni credenciales, de hasta 2048 caracteres.',
    IMAGE_FEATURE_UNAVAILABLE: 'La publicación con imágenes aún no está habilitada. Contacta a soporte o publica sin imagen.',
    AUCTION_UNAVAILABLE: 'El requerimiento ya no está disponible.', AUCTION_CLOSED: 'La subasta ha cerrado. No admite más ofertas.',
    OWN_AUCTION: 'Puedes revisar las ofertas, pero no ofertar en tu propio requerimiento.',
    BID_TOO_HIGH: 'Otra oferta puede haber mejorado el precio. Tu importe debe ser menor al presupuesto y a la mejor oferta actual.',
    NOT_AUCTION_OWNER: 'Solo el comprador propietario puede adjudicar una oferta.',
    ALREADY_AWARDED: 'Este requerimiento ya tiene una oferta adjudicada.',
    INVALID_WINNER: 'La oferta seleccionada no es válida para este requerimiento.',
  };
  if (messages[error?.message]) return messages[error.message];
  if (['PGRST202','42P01','42703','42501'].includes(error?.code)) return 'Revisa las migraciones de Supabase, incluida professional-marketplace.sql, y tus permisos de acceso.';
  return 'No se pudo completar la operación. Revisa tu conexión antes de reintentar.';
}

export function createMarketplaceService(getClient = getSupabaseClient) {
  async function client() {
    const result = await getClient();
    if (!result) throw new Error('AUTH_REQUIRED');
    return result;
  }
  async function rpc(name, args) {
    const { data, error } = await (await client()).rpc(name, args);
    if (error) throw error;
    return data;
  }
  return {
    async publish(values) {
      const title = values.title.trim(), description = values.description.trim(), city = values.city.trim();
      if (!title || title.length > 160 || !description || description.length > 5000 || !city || city.length > 100 || !categories.includes(values.category)) throw new Error('INVALID_AUCTION');
      const image = normalizeImageUrl(values.image_url);
      const args = {
        p_title: title, p_description: description, p_category: values.category, p_city: city,
        p_max_budget: validateAmount(values.max_budget), p_ends_at: boliviaDeadline(values.ends_at),
        p_whatsapp_phone: normalizePhone(values.phone),
      };
      try { return await rpc('publish_auction', { ...args, p_image_url: image }); }
      catch (error) {
        if (error?.code !== 'PGRST202') throw error;
        if (image) throw new Error('IMAGE_FEATURE_UNAVAILABLE');
        return rpc('publish_auction', args);
      }
    },
    async getAuction(id) {
      const connection = await client();
      const fields = 'id,title,description,category,city,max_budget,ends_at,status,buyer_id,awarded_bid_id,awarded_at';
      let result = await connection.from('auctions').select(`${fields},image_url`).eq('id', id).single();
      if (result.error?.code === '42703' && /image_url/.test(result.error.message || '')) {
        result = await connection.from('auctions').select(fields).eq('id', id).single();
      }
      const { data, error } = result;
      if (!error && data) {
        const extra = await connection.from('auctions').select('cancellation_reason,cancelled_at,edited_at').eq('id',id).single();
        if (!extra.error) Object.assign(data,extra.data);
        else if (extra.error.code !== '42703') throw extra.error;
      }
      if (error) throw error;
      return data;
    },
    getContact(id) { return rpc('get_auction_contact', { p_auction_id: id }); },
    getClosure(id) { return rpc('get_commercial_close', { p_auction_id: id }); },
    async subscribeAuth(callback) {
      const { data } = (await client()).auth.onAuthStateChange(callback);
      return () => data.subscription.unsubscribe();
    },
  };
}

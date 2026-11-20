import { getSupabaseClient } from '../../js/supabaseClient.js';
import { categories, validateAmount, boliviaDeadline, normalizePhone } from './marketplaceService.js';
import { normalizeImageUrl } from './imageUrl.js';

const fields = ['title','description','category','city','max_budget','ends_at','phone','image_url'];
export function draftPayload(values) {
  return Object.fromEntries(fields.map(key => [key, String(values[key] ?? '').trim()]));
}
export function requirementPayload(values) {
  const data = draftPayload(values);
  if (!data.title || data.title.length > 160 || !data.description || data.description.length > 5000 || !data.city || data.city.length > 100 || !categories.includes(data.category)) throw new Error('INVALID_AUCTION');
  return {...data, max_budget: validateAmount(data.max_budget), ends_at: boliviaDeadline(data.ends_at), phone: normalizePhone(data.phone), image_url: normalizeImageUrl(data.image_url)};
}
export function proposalPayload(values = {}) {
  const days = String(values.delivery_days ?? '').trim();
  const warranty = String(values.warranty ?? '').trim(), notes = String(values.technical_notes ?? '').trim();
  if ((days && (!/^\d+$/.test(days) || Number(days) < 1 || Number(days) > 3650)) || warranty.length > 2000 || notes.length > 3000) throw new Error('INVALID_PROPOSAL');
  return {p_delivery_days: days ? Number(days) : null, p_warranty: warranty || null, p_technical_notes: notes || null};
}
export function createProfessionalService(getClient = getSupabaseClient) {
  async function rpc(name, args) {
    const client = await getClient();
    if (!client) throw new Error('AUTH_REQUIRED');
    const {data,error} = await client.rpc(name,args);
    if (error) throw error;
    return data;
  }
  return {
    drafts: () => rpc('list_my_requirement_drafts', {}),
    saveDraft: (values, id = null) => rpc('save_requirement_draft', {p_id:id,p_data:draftPayload(values)}),
    publishDraft: (values,id) => rpc('publish_requirement_draft', {p_id:id,p_data:requirementPayload(values)}),
    edit: (id,values) => rpc('edit_requirement', {p_id:id,p_data:requirementPayload(values)}),
    cancel(id,reason) {
      reason = String(reason ?? '').trim();
      if (reason.length < 10 || reason.length > 1000) throw new Error('INVALID_CANCEL_REASON');
      return rpc('cancel_requirement',{p_id:id,p_reason:reason});
    },
    verification: () => rpc('get_my_provider_verification', {}),
    verificationQueue: () => rpc('admin_provider_verifications', {}),
    verify: (id,approved,evidence) => rpc('review_provider_verification', {p_user_id:id,p_approved:approved,p_evidence:evidence}),
  };
}

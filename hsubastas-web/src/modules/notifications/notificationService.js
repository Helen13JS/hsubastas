import {getSupabaseClient} from '../../js/supabaseClient.js';
export function createNotificationService(getClient=getSupabaseClient){
  async function client(){const result=await getClient();if(!result)throw new Error('AUTH_REQUIRED');return result;}
  return {
    async list(){const {data,error}=await (await client()).rpc('list_my_notifications',{p_limit:20});if(error)throw error;return data||[];},
    async markRead(){const {error}=await (await client()).rpc('mark_my_notifications_read');if(error)throw error;},
  };
}
const service=createNotificationService();
export const listNotifications=()=>service.list();
export const markNotificationsRead=()=>service.markRead();

import test from 'node:test';
import assert from 'node:assert/strict';
import {createNotificationService} from './notificationService.js';

test('consulta y marca únicamente mediante RPC que usa la sesión',async()=>{
  const calls=[];
  const service=createNotificationService(async()=>({async rpc(name,args){calls.push([name,args]);return {data:name==='list_my_notifications'?[{id:'n1',auction_id:'a1',read_at:null}]:1,error:null};}}));
  assert.equal((await service.list())[0].id,'n1');
  await service.markRead();
  assert.deepEqual(calls,[['list_my_notifications',{p_limit:20}],['mark_my_notifications_read',undefined]]);
});
test('no inventa avisos ni éxito si Supabase falla',async()=>{
  const missing=createNotificationService(async()=>null);
  await assert.rejects(missing.list(),/AUTH_REQUIRED/);
  const failed=createNotificationService(async()=>({rpc:async()=>({data:null,error:new Error('DENIED')})}));
  await assert.rejects(failed.list(),/DENIED/);
  await assert.rejects(failed.markRead(),/DENIED/);
});

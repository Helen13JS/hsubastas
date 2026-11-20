import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveSupportAccess} from './supportAccess.js';
test('soporte distingue autorización de administración y de cliente',async()=>{
  assert.equal(await resolveSupportAccess({isAdmin:async()=>true}),'admin');
  assert.equal(await resolveSupportAccess({isAdmin:async()=>false}),'customer');
});
test('fallo de autorización o red nunca se convierte en un chat de cliente',async()=>{
  await assert.rejects(resolveSupportAccess({isAdmin:async()=>{throw new Error('network');}}),/network/);
  for(const value of [null,undefined,'true',1])await assert.rejects(resolveSupportAccess({isAdmin:async()=>value}),/SUPPORT_ACCESS_INVALID/);
});
test('una petición bloqueada vence y permite un reintento que recupera la bandeja',async()=>{
  await assert.rejects(resolveSupportAccess({isAdmin:()=>new Promise(()=>{})},5),/SUPPORT_ACCESS_TIMEOUT/);
  assert.equal(await resolveSupportAccess({isAdmin:async()=>true},50),'admin');
});

// Un fallo de red nunca equivale a una respuesta «no es administrador».
export async function resolveSupportAccess(service, timeoutMs = 12000) {
  let timer;
  try {
    const result = await Promise.race([
      Promise.resolve().then(() => service.isAdmin()),
      new Promise((_,reject) => { timer=setTimeout(()=>reject(new Error('SUPPORT_ACCESS_TIMEOUT')),timeoutMs); }),
    ]);
    if (typeof result !== 'boolean') throw new Error('SUPPORT_ACCESS_INVALID');
    return result ? 'admin' : 'customer';
  } finally { clearTimeout(timer); }
}

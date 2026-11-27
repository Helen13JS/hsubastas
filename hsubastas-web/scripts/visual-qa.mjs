// Revisión local de diseño con Chrome aislado. No inicia sesión ni publica datos.
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

const origin = new URL(process.argv[2] || 'http://127.0.0.1:5182');
if (origin.hostname !== '127.0.0.1' || origin.protocol !== 'http:') throw new Error('La revisión solo permite el servidor local de prueba.');
const directory = path.resolve('node_modules/.cache/hsubastas-visual');
const profile = path.join(directory, `isolated-${randomUUID()}`);
await mkdir(profile, { recursive: true });
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'
], { windowsHide: true, stdio: 'ignore' });
let socket, sequence = 0;
const requests = new Map();
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { requests.delete(id); reject(new Error(`Timeout: ${method}`)); }, 15000);
    requests.set(id, { resolve, reject, timer });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
try {
  let port;
  for (let attempt = 0; attempt < 60; attempt++) {
    try { port = Number((await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); if (port) break; } catch {}
    await delay(200);
  }
  if (!port) throw new Error('Chrome no expuso el puerto de prueba.');
  const response = await fetch(`http://127.0.0.1:${port}/json/list`);
  const target = (await response.json()).find(item => item.type === 'page');
  if (!target?.webSocketDebuggerUrl) throw new Error('No se encontró la página aislada.');
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
  socket.addEventListener('message', event => {
    const data = JSON.parse(event.data), request = requests.get(data.id);
    if (!request) return;
    requests.delete(data.id); clearTimeout(request.timer);
    if (data.error) request.reject(new Error(data.error.message)); else request.resolve(data.result);
  });
  await send('Page.enable'); await send('Runtime.enable');
  const report = [];
  for (const view of [{name:'desktop',width:1440,height:1100,mobile:false}, {name:'mobile',width:390,height:1000,mobile:true}, {name:'compact',width:320,height:900,mobile:true}, {name:'tablet',width:768,height:1100,mobile:true}]) {
    await send('Emulation.setDeviceMetricsOverride', { width:view.width, height:view.height, deviceScaleFactor:1, mobile:view.mobile });
    await send('Page.navigate', { url:`${origin.origin}/#/inicio` });
    for (let attempt = 0; attempt < 60; attempt++) {
      if (await evaluate("Boolean(document.querySelector('.editorial-hero-image')?.complete && document.querySelector('#home-title'))")) break;
      await delay(200);
    }
    await evaluate('Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,4000))]).then(()=>true)');
    await delay(300);
    const metrics = await evaluate(`({ viewport:innerWidth, documentWidth:document.documentElement.scrollWidth,
      heroWidth:document.querySelector('.editorial-hero-content')?.getBoundingClientRect().width,
      heading:document.querySelector('#home-title')?.innerText,
      imageLoaded:document.querySelector('.editorial-hero-image')?.naturalWidth>0,
      overflow:[...document.querySelectorAll('body *')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.right>innerWidth+2&&!e.closest('.portal-menu')}).slice(0,10).map(e=>({tag:e.tagName,classes:e.className,right:Math.round(e.getBoundingClientRect().right)})) })`);
    const screenshot = await send('Page.captureScreenshot', { format:'png', captureBeyondViewport:false });
    await writeFile(path.join(directory, `verified-home-${view.name}.png`), Buffer.from(screenshot.data, 'base64'));
    report.push({ view:view.name, ...metrics });
  }
  if(process.argv.includes('--create-image')) {
    await evaluate("import('/scripts/select-menu-fixture.jsx').then(module=>{module.mountCreate();return true;})");
    for(let i=0;i<30;i++){if(await evaluate("!!document.querySelector('input[type=file]')"))break;await delay(100);}
    await evaluate("document.querySelector('[role=combobox]').focus({preventScroll:true});document.querySelector('[role=combobox]').click();true");await delay(100);
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'End'});await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter'});
    if((await evaluate("new FormData(document.querySelector('form')).get('category')"))!=='Insumos')throw new Error('Categoría no se conserva en el formulario');
    await evaluate(`(async()=>{const canvas=document.createElement('canvas');canvas.width=240;canvas.height=160;const ctx=canvas.getContext('2d');ctx.fillStyle='#8c9e76';ctx.fillRect(0,0,240,160);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));const dt=new DataTransfer();dt.items.add(new File([blob],'foto-prueba.png',{type:'image/png'}));const input=document.querySelector('input[type=file]');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`);
    await delay(150);
    if(!(await evaluate("document.querySelector('.auction-media--preview img')?.src.startsWith('blob:') && document.body.innerText.includes('foto-prueba.png')")))throw new Error('No aparece la vista previa local');
    for(const width of [1440,390,320]){
      await send('Emulation.setDeviceMetricsOverride',{width,height:1100,deviceScaleFactor:1,mobile:width<600});
      await evaluate("document.querySelector('.form-category').scrollIntoView({block:'start',behavior:'instant'});document.querySelector('[role=combobox]').focus({preventScroll:true});document.querySelector('[role=combobox]').click();true");await delay(80);
      const metrics=await evaluate("(()=>{const r=document.querySelector('[role=listbox]').getBoundingClientRect(),b=document.querySelector('[role=combobox]').getBoundingClientRect();return {viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,inside:r.left>=0&&r.right<=innerWidth,gap:Math.min(Math.abs(r.top-b.bottom),Math.abs(b.top-r.bottom)),menuTop:r.top,buttonBottom:b.bottom,scrollY,style:document.querySelector('[role=listbox]').getAttribute('style')};})()");
      if(!metrics.inside||metrics.documentWidth>metrics.viewport+2||metrics.gap>12)throw new Error('Desbordamiento o separación del menú: '+JSON.stringify(metrics));
      const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(path.join(directory,`create-upload-${width}.png`),Buffer.from(shot.data,'base64'));
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape'});
    }
    await evaluate("(()=>{const dt=new DataTransfer();dt.items.add(new File(['<svg/>'],'no.svg',{type:'image/svg+xml'}));const input=document.querySelector('input[type=file]');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return true;})()");
    await delay(80);
    if(!(await evaluate("!!document.querySelector('.image-field-error') && !document.querySelector('input[type=file]').validity.valid")))throw new Error('No se bloqueó archivo inválido');
    console.log('OK: categoría guardada en FormData, vista previa local, rechazo de SVG y formulario sin desbordamiento. No se subieron archivos de prueba.');
  }
  if(process.argv.includes('--support-access')) {
    await evaluate("import('/scripts/select-menu-fixture.jsx').then(module=>{module.mountSupport();return true;})");
    for(let i=0;i<30;i++){if(await evaluate("!!document.querySelector('.support-toggle')"))break;await delay(100);}
    await evaluate("document.querySelector('.support-toggle').click();true");
    await delay(60);
    if(await evaluate("!!document.querySelector('.chat-panel') || !document.body.innerText.includes('Comprobando tu acceso')"))throw new Error('Se mostró un chat antes de verificar el acceso');
    await delay(300);
    if(!(await evaluate("document.body.innerText.includes('Reintentar acceso') && !document.querySelector('.chat-panel')")))throw new Error('El fallo de red no permite recuperar el acceso');
    await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='Reintentar acceso').click();true");
    await delay(350);
    if(!(await evaluate("document.body.innerText.includes('Administración de soporte') && !!document.querySelector('[role=combobox]') && !document.querySelector('.chat-panel')")))throw new Error('El reintento no recuperó la bandeja de administrador');
    await evaluate("document.querySelector('[role=combobox]').focus({preventScroll:true});document.querySelector('[role=combobox]').click();true");await delay(80);
    if(!(await evaluate("document.querySelector('[role=listbox]')?.textContent.includes('Cliente de prueba')")))throw new Error('No se recuperó el listado');
    console.log('OK: espera de permisos, fallo de red sin chat de cliente, reintento y bandeja administrativa recuperada.');
  }
  if (process.argv.includes('--select-menu')) {
    await evaluate("import('/scripts/select-menu-fixture.jsx').then(module=>{module.mount();return true;})");
    for(let attempt=0;attempt<40;attempt++) {
      if(await evaluate("document.querySelectorAll('[role=combobox]').length===2"))break;
      await delay(100);
    }
    for(const width of [1440,390,320]) {
      await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<600});
      for(const [index,name] of [[0,'category'],[1,'inbox']]) {
        await evaluate(`(()=>{const button=document.querySelectorAll('[role=combobox]')[${index}];button.focus();button.click();return true;})()`);
        await delay(100);
        const metrics=await evaluate(`(()=>{const list=document.querySelector('[role=listbox]'),r=list?.getBoundingClientRect();return {viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,open:!!list,options:list?.querySelectorAll('[role=option]').length,inside:!!r&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight};})()`);
        if(!metrics.open||!metrics.inside)throw new Error('Selector fuera de pantalla: '+name+' '+width+' '+JSON.stringify(metrics));
        const screenshot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
        await writeFile(path.join(directory,`select-${name}-${width}.png`),Buffer.from(screenshot.data,'base64'));
        await send('Input.dispatchKeyEvent',{type:'keyDown',key:'End'});
        await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter'});
        await delay(80);
        const selected=await evaluate(`document.querySelector('#selected-${index?'thread':'category'}').textContent`);
        if(selected!==(index?'second':'Insumos'))throw new Error('La selección por teclado no se aplicó');
        await evaluate(`(()=>{const button=document.querySelectorAll('[role=combobox]')[${index}];button.focus();button.click();return true;})()`);
        await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape'});
        if(await evaluate("Boolean(document.querySelector('[role=listbox]')) || document.querySelector('#parent-escape').textContent!=='0'"))throw new Error('Escape no cerró solo el selector');
        await evaluate(`(()=>{const button=document.querySelectorAll('[role=combobox]')[${index}];button.focus();button.click();return true;})()`);
        const point=await evaluate("(()=>{const r=document.querySelector('[role=option]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
        await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});
        await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});
        const clicked=await evaluate(`document.querySelector('#selected-${index?'thread':'category'}').textContent`);
        if(clicked!==(index?'first':''))throw new Error('La selección por clic no se aplicó');
        await evaluate(`document.querySelectorAll('[role=combobox]')[${index}].click();true`);
        await delay(80);
        await evaluate("document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");
        if(await evaluate("Boolean(document.querySelector('[role=listbox]'))"))throw new Error('Clic exterior no cerró el menú');
        report.push({view:`select-${name}-${width}`,fixture:true,overflow:[],...metrics});
      }
    }
  }
  if (process.argv.includes('--audit')) {
    const fixtures=JSON.parse(await readFile(path.join(directory,'ui-fixtures.json'),'utf8'));
    for (const width of [1440,390,320]) for (const [name,markup] of Object.entries(fixtures)) {
      await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<600});
      await evaluate(`document.body.innerHTML=${JSON.stringify(markup)};document.querySelector('dialog')?.showModal();window.scrollTo(0,0);true`);
      await delay(100);
      if (name==='close') await evaluate(`(()=>{const log=document.querySelector('.chat-messages');log.innerHTML='<article class="chat-bubble chat-bubble-own"><small>Tú</small><p>'+ 'Referencia-de-entrega-'.repeat(20) +'</p></article>';return true;})()`);
      const metrics=await evaluate(`({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0 && r.right>innerWidth+2}).slice(0,10).map(e=>({tag:e.tagName,classes:e.className,right:Math.round(e.getBoundingClientRect().right)}))})`);
      const screenshot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
      await writeFile(path.join(directory,`audit-${name}-${width}.png`),Buffer.from(screenshot.data,'base64'));
      report.push({view:`${name}-${width}`,fixture:true,...metrics});
      if(name==='close') {
        await evaluate("document.querySelector('dialog').scrollTop=900;true");
        const lower=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
        await writeFile(path.join(directory,`audit-payments-chat-${width}.png`),Buffer.from(lower.data,'base64'));
      }
    }
  }
  await writeFile(path.join(directory,'responsive-report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
  if (report.some(item => (!item.fixture && !item.imageLoaded) || item.overflow.length || item.documentWidth>item.viewport+2)) process.exitCode=1;
} finally {
  if (socket?.readyState === WebSocket.OPEN) { await send('Browser.close').catch(()=>{}); socket.close(); }
  if (chrome.exitCode === null) chrome.kill();
  for (const request of requests.values()) clearTimeout(request.timer);
}

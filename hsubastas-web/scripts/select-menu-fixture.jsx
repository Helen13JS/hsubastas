// Fixture de interacción local: no consulta conversaciones ni cuentas reales.
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import SelectMenu from '../src/components/SelectMenu.jsx';
import SupportWidget from '../src/components/SupportWidget.jsx';
import {AuthContext} from '../src/context/AuthContext.jsx';
import CreateView from '../src/views/CreateView.jsx';
function Fixture(){
  const [category,setCategory]=useState(''),[thread,setThread]=useState(''),[escape,setEscape]=useState(0);
  return <><main className="container section"><h1>Explorar subastas</h1><div className="catalog-toolbar"><div className="search-box">Encuentra oportunidades para tu negocio</div><SelectMenu className="category-label" label="Categoría" value={category} onChange={setCategory} options={['Todas las categorías','Tecnología','Construcción','Servicios','Insumos'].map((label,index)=>({label,value:index?label:''}))}/></div><p id="selected-category">{category}</p></main><aside className="support-widget"><section className="support-window" onKeyDown={event=>{if(event.key==='Escape')setEscape(value=>value+1);}}><header className="support-heading"><div><strong>Administración de soporte</strong><small>Atención del equipo · respuestas según disponibilidad</small></div><button aria-label="Cerrar soporte">×</button></header><div className="support-content"><SelectMenu className="chat-inbox" label="Bandeja de soporte" placeholder="Selecciona una conversación" value={thread} onChange={setThread} options={[{value:'first',label:'Manuel Contreras',description:'Conversación · 0e212571'},{value:'second',label:'Carlos Peralta',description:'Conversación · 7112ffb8'}]}/><p id="selected-thread">{thread}</p><span id="parent-escape">{escape}</span></div></section></aside></>;
}
export function mount(){document.getElementById('root')?.remove();const host=document.createElement('div');document.body.append(host);createRoot(host).render(<Fixture/>);}
export function mountSupport(){
  document.getElementById('root')?.remove();document.body.replaceChildren();
  const host=document.createElement('div');document.body.append(host);let requests=0;
  const chatService={isAdmin:()=>new Promise((resolve,reject)=>setTimeout(()=>++requests===1?reject(new Error('network')):resolve(true),180)),inbox:async()=>[{id:'test-1',customer_name:'Cliente de prueba',created_at:'2026-11-17T00:00:00Z'}]};
  createRoot(host).render(<AuthContext.Provider value={{user:{id:'admin-test'},session:{access_token:'fixture-only'}}}><SupportWidget openAuth={()=>{}} chatService={chatService}/></AuthContext.Provider>);
}
export function mountCreate(){
  document.getElementById('root')?.remove();document.body.replaceChildren();
  const host=document.createElement('div');document.body.append(host);
  createRoot(host).render(<AuthContext.Provider value={{user:{id:'visual-test'},loading:false}}><CreateView openAuth={()=>{}} navigate={()=>{}}/></AuthContext.Provider>);
}

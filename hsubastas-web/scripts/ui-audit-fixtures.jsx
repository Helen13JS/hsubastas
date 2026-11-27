// Estados aislados para revisar geometría sin iniciar sesión, cobrar ni escribir datos.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {AuthContext} from '../src/context/AuthContext.jsx';
import AuctionCard from '../src/components/AuctionCard.jsx';
import CommercialClosePanel from '../src/components/CommercialClosePanel.jsx';
import QRCheckout from '../src/components/QRCheckout.jsx';
import ChatPanel from '../src/components/ChatPanel.jsx';
import BidLeaderboard from '../src/components/BidLeaderboard.jsx';
import CreateView from '../src/views/CreateView.jsx';
import ProfileView from '../src/views/ProfileView.jsx';
const auction={id:'visual-only',title:'Equipamiento informático y mobiliario para oficinas regionales',description:'Adquisición corporativa con entrega e instalación. Equipos con garantía y soporte técnico.',city:'Santa Cruz de la Sierra',category:'Tecnología',max_budget:45000,ends_at:'2099-12-01T12:00:00Z',status:'closed',awarded_bid_id:'winner',buyer_id:'buyer',image_url:'/src/assets/illustrations/technology.svg'};
const auth={user:{id:'buyer',email:'comprador@example.test'},profile:{name:'Comprador de revisión visual',whatsapp_phone:'59171234567'},session:{},loading:false,error:'',service:{},refresh(){},signOut(){}};
const render=element=>renderToStaticMarkup(<AuthContext.Provider value={auth}>{element}</AuthContext.Provider>);
export const fixtures={
  catalog:render(<main className="container section"><h1>Requerimientos corporativos</h1><div className="auction-grid">{[auction,{...auction,id:'two',title:'Insumos de oficina',description:'Papel y materiales.',category:'Insumos'},{...auction,id:'three',title:'Servicio técnico especializado con instalación en diferentes sucursales de Bolivia'}].map(item=><AuctionCard key={item.id} auction={item} onSelect={()=>{}}/>)}</div></main>),
  close:render(<dialog className="market-detail"><h2>Cierre del requerimiento</h2><CommercialClosePanel auction={auction} closure={{winning_bid_id:'winner',provider_name:'Proveedor de equipamiento y servicios empresariales de Bolivia',amount:42500,viewer_role:'buyer'}}/><QRCheckout auctionId="visual-only"/><ChatPanel title="Negociación y coordinación de entrega"/><p className="payment-confirmed">Referencia: {'CAPTURE-'.repeat(15)}</p></dialog>),
  ranking:render(<dialog className="market-detail"><h2>Detalle del requerimiento</h2><BidLeaderboard live offers={[{id:'one',provider_position:1,provider_name:'Proveedor de equipos y mobiliario empresarial',offered_amount:38200},{id:'two',provider_position:2,provider_name:'Servicios integrales de la ciudad de Santa Cruz de la Sierra',offered_amount:39500}]}/><section className="bid-section"><h3>Ofertas a la baja</h3><p>Las posiciones cambian al recibirse una mejor propuesta.</p></section></dialog>),
  create:render(<main className="portal-main"><CreateView openAuth={()=>{}} navigate={()=>{}}/></main>),
  profile:render(<main className="portal-main"><ProfileView openAuth={()=>{}}/></main>),
  support:render(<aside className="support-widget"><section className="support-window"><header className="support-heading"><div><strong>Soporte HSubastas</strong><small>Atención del equipo · respuestas según disponibilidad</small></div><button aria-label="Cerrar chat">×</button></header><div className="support-content"><ChatPanel title="Conversación con soporte"/></div></section></aside>)
};

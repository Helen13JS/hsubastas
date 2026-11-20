import React from 'react';
import AuctionImage from './AuctionImage.jsx';
import SpecificationsLink from './SpecificationsLink.jsx';
import { countdown } from '../modules/auctions/specifications.js';
const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function AuctionCard({ auction, demo = false, now = Date.now(), onSelect }) {
  const remaining = auction.status === 'cancelled' ? 'Cancelada' : auction.awarded_bid_id ? '✓ Adjudicada' : auction.status !== 'active' ? 'Cerrada' : new Date(auction.ends_at).getTime() <= now ? 'Plazo finalizado' : countdown(auction.ends_at, now);
  return <article className="auction-card">
    <AuctionImage url={auction.image_url} title={auction.title} category={auction.category}>
      <span className="card-category">{auction.category}</span>
      {demo && <span className="demo-tag">EJEMPLO ILUSTRATIVO</span>}
      <button type="button" className="auction-media-open" onClick={() => onSelect(auction)} aria-label={`Abrir imagen y detalle de ${auction.title}`}/>
    </AuctionImage>
    <div className="card-body"><p className="card-location"><span aria-hidden="true">◎</span> {auction.city}, Bolivia</p>
      <h3><button className="auction-title-link" type="button" onClick={() => onSelect(auction)}>{auction.title}</button></h3>
      <p className="card-description">{auction.description}</p>
      <div className="card-budget-block"><span className="budget-label">Presupuesto máximo base</span><strong className="card-budget">{money.format(auction.max_budget)} <small>BOB</small></strong></div>
      <SpecificationsLink auction={auction}/>
      <div className="card-bottom"><div className="card-time"><span>Tiempo restante</span><strong className="deadline">{remaining}</strong></div><button className="card-details-button" onClick={() => onSelect(auction)} aria-label={`Ver requerimiento: ${auction.title}`}><span aria-hidden="true">↗</span></button></div>
    </div>
  </article>;
}

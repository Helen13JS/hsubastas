import React from 'react';

const money = new Intl.NumberFormat('es-BO', {style:'currency',currency:'BOB',minimumFractionDigits:2});

export function leadingOffers(offers=[]) {
  return offers.filter(offer=>Number.isInteger(Number(offer.provider_position))
    && Number(offer.provider_position)>0)
    .sort((a,b)=>Number(a.provider_position)-Number(b.provider_position))
    .slice(0,2);
}

export default function BidLeaderboard({offers,live=false,closed=false}) {
  const leaders=leadingOffers(offers);
  if(!leaders.length)return null;
  return <section className="bid-leaderboard" aria-labelledby="bid-leaderboard-title" aria-live="polite" aria-atomic="true">
    <div className="bid-leaderboard-heading"><div><p className="eyebrow">CLASIFICACIÓN POR PROVEEDOR</p><h4 id="bid-leaderboard-title">{closed?'Posiciones finales':'Posiciones actuales'}</h4></div><span className="bid-live-indicator">{closed?'Resultado de las ofertas':live?'● En vivo':'Actualización periódica'}</span></div>
    <ol>{leaders.map(offer=><li key={offer.id} className={Number(offer.provider_position)===1?'bid-leader bid-leader--first':'bid-leader'}>
      <span className="bid-leader-place">{Number(offer.provider_position)===1?'1.º':'2.º'}</span>
      <div className="bid-leader-name"><strong>{offer.is_my_offer?'Tu mejor oferta':offer.provider_name||'Proveedor'}</strong><small>{Number(offer.provider_position)===1?'Mejor precio actual':'Segunda mejor oferta'}</small></div>
      <strong className="bid-leader-amount">{money.format(offer.offered_amount)}</strong>
    </li>)}</ol>
    {leaders.length===1&&<p className="bid-leader-empty">El segundo lugar aparecerá cuando otro proveedor presente una oferta.</p>}
    <p className="market-help">Se muestra la mejor oferta de cada proveedor. Las ofertas anteriores siguen en el historial.</p>
  </section>;
}

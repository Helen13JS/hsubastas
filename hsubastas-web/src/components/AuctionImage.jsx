import React, { useState } from 'react';
import { fallbackImage, normalizeImageUrl } from '../modules/auctions/auctionImages.js';

export default function AuctionImage({ url, title = 'Requerimiento', category = 'Insumos', variant = 'card', children }) {
  const [failed, setFailed] = useState(null);
  let candidate = null;
  try { candidate = normalizeImageUrl(url); } catch { /* Una URL antigua inválida utiliza la ilustración local. */ }
  const fallback = !candidate || failed === candidate;
  return <figure className={`auction-media auction-media--${variant}`} data-fallback={fallback || undefined}>
    <img src={fallback ? fallbackImage(category) : candidate}
      alt={fallback ? `Ilustración referencial de ${category}` : `Imagen del requerimiento: ${title}`}
      loading={variant === 'detail' ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer"
      width="960" height="640" onError={() => { if (!fallback) setFailed(candidate); }}/>
    {fallback && <figcaption className="auction-media-caption">Imagen referencial</figcaption>}
    {children}
  </figure>;
}

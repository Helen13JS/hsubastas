import React from 'react';

export function BrandMark() {
  return <svg className="brand-symbol" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <rect className="brand-symbol-surface" x="1" y="1" width="62" height="62" rx="16"/>
    <path d="M17 16v32M47 16v32M17 29h15l15 15M35 44h12V32" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}

export default function BrandLogo({ footer = false }) {
  return <a href="#/inicio" className={`brand brand-lockup${footer ? ' brand-lockup--footer' : ''}`} aria-label="HSubastas, inicio">
    <BrandMark/>
    <span className="brand-wordmark"><span className="brand-name">H<span>Subastas</span></span><span className="brand-caption">SUBASTAS INVERSAS</span></span>
  </a>;
}

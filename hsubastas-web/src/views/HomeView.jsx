import React from 'react';
import heroSupplyChain from '../assets/hero/hero-supply-chain.webp';
import { categories } from '../modules/auctions/marketplaceService.js';

const workflow = [
  { number: '01', title: 'Publica tu requerimiento', text: 'Define lo que necesitas y tu presupuesto máximo.', href: '#/publicar' },
  { number: '02', title: 'Recibe ofertas a la baja', text: 'Compara propuestas que compiten por tu negocio.', href: '#/subastas' },
  { number: '03', title: 'Adjudica y conecta', text: 'Elige tu proveedor y coordina el siguiente paso.', href: '#/como-funciona' }
];

export default function HomeView({ navigate }) {
  return <div className="home-view">
    <section className="editorial-hero" aria-labelledby="home-title">
      <img className="editorial-hero-image" src={heroSupplyChain} alt="" aria-hidden="true" width="1680" height="1200" fetchPriority="high" decoding="async"/>
      <div className="editorial-hero-shade"/>
      <div className="container editorial-hero-content">
        <p className="hero-eyebrow"><span aria-hidden="true"/>EL PRECIO BAJA. LAS OPORTUNIDADES SUBEN.</p>
        <h1 id="home-title"><span>Optimiza tus adquisiciones</span><span>corporativas.</span></h1>
        <p className="editorial-hero-lead">Publica requerimientos, recibe ofertas a la baja y conecta con proveedores en Bolivia.</p>
        <p className="editorial-hero-description">El marketplace B2B/C2B para empresas y compradores que buscan mejores acuerdos, con subastas inversas y coordinación directa.</p>
        <div className="editorial-hero-actions"><button type="button" className="button hero-primary" onClick={() => navigate('/publicar')}>Publicar requerimiento <span aria-hidden="true">↗</span></button><a href="#/subastas" className="button hero-secondary">Explorar subastas activas <span aria-hidden="true">→</span></a></div>
        <div className="editorial-hero-meta"><span>Hecho para Bolivia</span><span aria-hidden="true">·</span><span>Una cuenta para comprar y proveer</span></div>
      </div>
      <a className="hero-image-note" href="https://unsplash.com/photos/a-warehouse-is-filled-with-shelves-and-boxes-M7G_m5XJ-go" target="_blank" rel="noopener noreferrer">Fotografía referencial · Russ Murray / Unsplash</a>
      <div className="hero-workflow"><div className="container hero-workflow-grid">{workflow.map(step => <a key={step.number} href={step.href} className="hero-workflow-item"><span className="hero-workflow-number">{step.number}</span><div><h2>{step.title}</h2><p>{step.text}</p></div><span className="hero-workflow-arrow" aria-hidden="true">↗</span></a>)}</div></div>
    </section>

    <section className="container section home-categories" aria-labelledby="home-categories-title">
      <div className="home-section-heading"><div><p className="eyebrow">OPORTUNIDADES CON PROPÓSITO</p><h2 id="home-categories-title">Lo que necesitas.<br/><span>Al alcance de tu negocio.</span></h2></div><div><p>Encuentra proveedores para cada etapa de tu próximo proyecto. Empieza por una categoría y descubre los requerimientos disponibles.</p><a className="text-link" href="#/subastas">Ver todas las subastas <span aria-hidden="true">↗</span></a></div></div>
      <div className="category-portals">{categories.map((category, index) => <a key={category} className="category-portal" href={`#/subastas?category=${encodeURIComponent(category)}`}><span className="category-portal-number">0{index + 1}</span><h3>{category}</h3><span className="category-portal-arrow" aria-hidden="true">↗</span></a>)}</div>
    </section>

    <section id="como-funciona" className="how-section"><div className="container"><div className="section-heading"><div><p className="eyebrow">CÓMO FUNCIONA HSUBASTAS</p><h2>Tu requerimiento.<br/>Su mejor oferta.</h2></div><p className="section-aside">Un proceso claro para comparar, decidir y conectar con el proveedor indicado.</p></div><div className="steps">
      <article><span className="step-number">01 /</span><h3>El Comprador publica</h3><p>Las empresas o compradores detallan su requerimiento corporativo —maquinaria, insumos o servicios—, estableciendo un <strong>presupuesto máximo</strong> y un plazo límite en cuenta regresiva.</p></article>
      <article><span className="step-number">02 /</span><h3>Los Proveedores pujan a la baja</h3><p>Los proveedores compiten ofreciendo costos cada vez menores. Las ofertas se ordenan por precio y se actualizan para facilitar su comparación.</p></article>
      <article><span className="step-number">03 /</span><h3>Adjudicación y Cierre Directo</h3><p>El comprador evalúa las propuestas, adjudica una oferta y coordina los siguientes pasos mediante la conversación privada o WhatsApp.</p></article>
    </div></div></section>

    <section className="container section role-grid"><article id="compradores" className="role-card buyer"><p className="eyebrow">PARA COMPRADORES</p><h2>Tu próxima compra,<br/>con más posibilidades.</h2><p>Define qué necesitas, cuándo y cuánto puedes invertir. Las propuestas llegan a un mismo lugar.</p><a href="#/publicar" className="text-link">Publica tu requerimiento <span aria-hidden="true">↗</span></a><small>Inicia sesión para publicar. Tu misma cuenta también permite presentar ofertas.</small></article><article id="proveedores" className="role-card supplier"><p className="eyebrow">PARA PROVEEDORES</p><h2>Hay alguien buscando<br/>lo que tú ofreces.</h2><p>Explora necesidades reales, conoce las condiciones y presenta una propuesta competitiva para tu negocio.</p><a href="#/subastas" className="text-link">Encontrar oportunidades <span aria-hidden="true">↗</span></a><small>Abre un requerimiento y envía una oferta que mejore el precio disponible.</small></article></section>

    <section id="preguntas-frecuentes" className="section container faq-section" aria-labelledby="faq-title"><div><p className="eyebrow">RESOLVEMOS TUS DUDAS</p><h2 id="faq-title">Preguntas frecuentes</h2><p className="section-intro">Todo empieza con una necesidad y una mejor propuesta.</p></div><div className="faq-list"><details open><summary>¿Qué es una subasta inversa?</summary><p>Es un mecanismo de comercio electrónico donde los proveedores compiten entre sí reduciendo el precio inicial propuesto por el comprador para adjudicarse el requerimiento.</p></details><details><summary>¿Cómo se formaliza el trato final?</summary><p>Una vez adjudicada la subasta, la plataforma genera un resumen para coordinar el pago al proveedor y la entrega. El comprador y el ganador disponen de una conversación privada y del canal corporativo de WhatsApp.</p></details><details><summary>¿Quién puede comprar y quién puede ofertar?</summary><p>Una cuenta registrada puede participar en ambos lados del marketplace. No puedes ofertar en un requerimiento que tú mismo publicaste.</p></details></div></section>

    <section id="informacion-institucional" className="institutional-section" aria-labelledby="institutional-title"><div className="container section"><p className="eyebrow">COMPROMISO CON NUESTROS USUARIOS</p><h2 id="institutional-title">Información institucional y legal</h2><div className="legal-grid"><article id="terminos"><h3>Términos y Condiciones de Uso (Contrato de Adhesión)</h3><p>El uso de la plataforma HSubastas implica la aceptación de los términos de comercio electrónico bajo los lineamientos vigentes en el Estado Plurinacional de Bolivia. Los usuarios (compradores y proveedores) se comprometen a suministrar información veraz, mantener la confidencialidad de sus credenciales y cumplir rigurosamente con los acuerdos de adjudicación pactados a través de nuestros canales de negociación.</p></article><article id="privacidad"><h3>Política de Privacidad y Protección de Datos</h3><p>HSubastas protege la información comercial y los datos de contacto de sus usuarios conforme a los estándares de seguridad web. Los datos de transacciones y montos de puja son tratados de manera exclusiva para la gestión operativa del marketplace.</p></article></div></div></section>
  </div>;
}

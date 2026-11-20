# Identidad y dirección visual HSubastas

## Referencias y aplicación

Se tomaron las capturas aportadas por el usuario como referencias de composición:
hero fotográfico amplio, contraste sobre imagen, navegación horizontal y accesos
comerciales en la base. No se reutilizaron fotografías, logos, nombres, controles
de vídeo o textos de esos sitios. Los CTA enlazan a funciones existentes.

El hero utiliza una fotografía referencial de almacén y abastecimiento de Russ Murray,
obtenida de [Unsplash](https://unsplash.com/photos/a-warehouse-is-filled-with-shelves-and-boxes-M7G_m5XJ-go),
publicada bajo la licencia Unsplash. No representa instalaciones de HSubastas.
Se sirve localmente en WebP, con crédito visible, para evitar depender de una URL externa durante la carga.

## Archivos

- `src/assets/hero/hero-supply-chain.webp`: fotografía de abastecimiento, 1680 × 1200,
  aproximadamente 349 KiB, utilizada con prioridad de carga en el hero.
- `src/components/BrandLogo.jsx`: marca vectorial reutilizada en Navbar y Footer.
- `public/brand/hsubastas-logo.svg`: versión del logo descargable, fondo transparente.
- `public/favicon.svg`: monograma para el navegador.
- `src/assets/editorial.css`: composición del inicio, cabecera y variantes responsivas.

El monograma combina una H con una flecha descendente, en referencia a las pujas
a la baja. Paleta: bosque `#263b31`, dorado suave `#dfc398`, latón `#b29469` y
crema `#f7f4ed`. Tipografía principal: Inter/Montserrat. No se crean insignias de
verificación, cifras comerciales ni testimonios sin datos que los respalden.

## Tratamiento fotográfico

La foto se optimiza a WebP y se presenta con saturación moderada, capa oscura uniforme
y gradiente adicional al lado del texto. Inter/Montserrat, texto blanco y dorado suave
mantienen la jerarquía. La antigua imagen arquitectónica conceptual deja de utilizarse.

## Comprobación visual

Revisar inicio en escritorio/móvil, cabecera al desplazarse, menú horizontal, contraste,
enlaces por categoría y coherencia de cards/detalle. Los controles de pagos, autenticación
y chat permanecen en sus módulos y conservan las políticas existentes.

`scripts/visual-qa.mjs` captura el inicio en Chrome aislado y mide el ancho del documento
con viewports reales de 1440 y 390 píxeles. Guarda capturas y reporte en node_modules/.cache,
sin usar sesiones personales ni efectuar publicaciones/pagos. Requiere un servidor Vite
local accesible y Chrome instalado en la ruta configurada del script.

La auditoría ampliada genera estados aislados de los componentes reales de catálogo,
formulario, perfil, cierre PayPal/QR y chat. No inicia sesión ni realiza pagos:

```powershell
node scripts/prepare-ui-audit.mjs
node scripts/visual-qa.mjs http://127.0.0.1:5182 --audit
```

El servidor local debe estar activo en el puerto indicado. Se comprueba desbordamiento
horizontal y se guardan capturas en `node_modules/.cache/hsubastas-visual`.
Estas capturas no prueban una transacción PayPal real ni sustituyen una sesión con cuentas reales.

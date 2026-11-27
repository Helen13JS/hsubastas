# Informe de verificación de HSubastas

Fecha: 27 de noviembre de 2026. Proyecto remoto Supabase: `hsubastas`.

## Resultados

| Área | Resultado | Alcance |
|---|---|---|
| Suite local | 72 pruebas aprobadas, 0 fallos | Auth, subastas, ofertas, búsqueda, pagos, QR, chat, notificaciones y firma del webhook con dobles; componentes React. |
| Compilación Vite | Correcta | `npm.cmd run build` generó `dist`. |
| Revisión Git | Correcta | `git diff --check`; únicamente avisos de finales de línea. |
| Dependencias | 0 vulnerabilidades informadas | `npm audit` en la comprobación local anterior. |
| Diseño | Sin desbordamiento horizontal en fixtures | Portada y vistas principales a 1440, 768, 390 y 320 px; selector, soporte e imagen local. |
| Migraciones remotas | Aplicadas | `admin-dashboard`, `fulfillment`, `admin-moderation`, `business-profiles`, `auction-search`, `notifications`, `auction-deadlines` y `reviews`. Una ejecución preliminar con `ROLLBACK` confirmó sintaxis antes de aplicar. |
| Pruebas SQL remotas | Correctas | `test-professional-marketplace.sql`, `verify-payment-permissions.sql` y `test-new-flows.sql`. Esta última cubrió perfiles, avisos, adjudicación, entrega, reclamo, evaluación, moderación, vencimiento y permisos de tercero; sus datos quedaron revertidos. |
| API pública | HTTP 200 | Catálogo y búsqueda paginada. |
| API privada anónima | HTTP 401 (42501) | Notificaciones, métricas administrativas, perfiles y reseñas. |
| Vencimientos | Correcto | `pg_cron`, trabajo `hsubastas-expired-auctions` cada minuto: 2 ejecuciones correctas, 0 fallidas; 10 plazos registrados y un máximo de 1 aviso por usuario y subasta. |
| PayPal | Función remota activa | `paypal-checkout` figura desplegada; secretos requeridos presentes por nombre. No se efectuó una captura Sandbox real. |

## Reejecución del 27 de noviembre

- `npm.cmd test`: 72/72 pruebas aprobadas; pruebas de rutas y sintaxis de las funciones PayPal correctas.
- `npm.cmd run build`: compilación de producción correcta.
- `npm.cmd audit --audit-level=moderate`: 0 vulnerabilidades informadas.
- `node scripts/probe-remote.mjs`: catálogo y búsqueda HTTP 200; cuatro recursos privados rechazaron acceso anónimo con HTTP 401.
- `test-new-flows.sql`, `test-professional-marketplace.sql` y `verify-payment-permissions.sql`: ejecutados de nuevo en Supabase sin errores; los datos de prueba se revirtieron.
- Auditoría visual: portada a 1440, 768, 390 y 320 px; catálogo, cierre/pago/chat, publicación, perfil y soporte a 1440, 390 y 320 px. Sin desbordamiento horizontal. Selectores por teclado, imagen local y recuperación de soporte aprobados.
- `git diff --check`: sin errores de formato; solo avisos de finales de línea.

## Clasificación de ofertas

- `bid-rankings.sql` aplicado en Supabase. La clasificación considera la mejor oferta de cada proveedor y conserva las anteriores en el historial.
- `test-new-flows.sql` comprobó remotamente tres pujas de dos proveedores: 700 BOB en primer lugar, 800 BOB en segundo y la oferta antigua de 900 BOB sin posición. La transacción terminó en `ROLLBACK`.
- Se verificó que `auctions` y `bids` están publicadas en `supabase_realtime`. El cliente vuelve a consultar la clasificación al recibir un INSERT y usa sondeo de 15 segundos como respaldo.
- El componente se comprobó a 1440, 390 y 320 px sin desbordamiento horizontal. La suite local, compilación y prueba anónima HTTP 401 de la RPC de posiciones pasaron.

## Webhook PayPal Sandbox

- Se aplicó `paypal-webhooks.sql` y pasó `test-paypal-webhooks.sql` en una transacción con `ROLLBACK`: evento duplicado, importe distinto y degradación de estado rechazados.
- El receptor `paypal-webhook` está desplegado. La aplicación PayPal Sandbox tiene registrada su URL y el Webhook ID está configurado como secreto de Supabase; no se imprimieron Client Secret ni tokens.
- Una petición sin firma recibió HTTP 401 `INVALID_SIGNATURE`. La prueba local conserva el JSON original al pedir verificación a PayPal y rechaza una firma o certificado inválidos.
- Falta generar una captura Sandbox auténtica desde la cuenta compradora para observar la entrega del webhook y confirmar el recibo extremo a extremo. Los eventos simulados de PayPal no sustituyen esta prueba de firma mediante postback.

## Estado de datos y límites

- Antes de activar el trabajo de vencimientos había 10 subastas con plazo pasado y 0 subastas activas vigentes. El catálogo las oculta por fecha. Publicar nuevos requerimientos con plazo futuro para que aparezca contenido activo.
- Las pruebas SQL transaccionales usaron cuentas existentes y revertieron los datos creados. No se ejecutaron pagos, transferencias QR ni mensajes reales.
- Docker Desktop arrancó, pero la descarga de PostgreSQL local dejó el motor Docker respondiendo con errores 500. La validación SQL se completó en Supabase remoto mediante transacciones con `ROLLBACK`.
- Las pruebas locales de PayPal y QR usan dobles. Falta una compra Sandbox real con cuenta Personal de prueba y comprobación del recibo en Supabase. No se probó Live.
- El QR bancario todavía no tiene una configuración activa en Supabase; requiere la imagen original del banco y el beneficiario para habilitarse con seguridad.
- Falta una prueba de interfaz con dos sesiones reales, una de comprador y otra de proveedor, para validar chat en tiempo real y la experiencia completa. Las pruebas SQL ya comprobaron los permisos y cambios de estado principales.
- El commit `9501eff` se publicó en GitHub `main`. Vercel sirvió una versión nueva con HTTP 200; el archivo JavaScript publicado contiene la clasificación y los paneles personal y administrativo. Las vistas autenticadas siguen pendientes de una prueba en navegador con cuentas reales.

## Próximas comprobaciones

1. Publicar una subasta nueva con fecha futura y recorrer registro, oferta, adjudicación, entrega, disputa y evaluación en dos navegadores.
2. Completar un pago PayPal Sandbox y un flujo QR con verificación administrativa, comprobando los registros de cada método.
3. Repetir la revisión móvil y de orígenes autorizados en el dominio público con cuentas reales.

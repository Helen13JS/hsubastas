# Gestión profesional de HSubastas

## Uso

- **Publicar requerimiento → Guardar borrador** admite campos incompletos. Guarda en
  Supabase, no en el navegador. Se retoma desde **Explorar → Mi actividad → Mis borradores**.
  Al publicar se exige información completa y el borrador se consume en la misma transacción.
- El propietario ve **Editar requerimiento** en el detalle mientras esté activo, con
  plazo vigente y sin pujas. El servidor bloquea la fila y comprueba estas condiciones,
  incluso si una oferta llega después de abrir el formulario. Se registra edited_at.
- **Cancelar requerimiento** solicita motivo de 10–1000 caracteres y confirmación.
  Es definitivo; conserva ofertas y motivo para propietario/participantes. No admite
  una adjudicación previa. No reabre automáticamente ni revierte pagos.
- Una oferta incluye precio y, opcionalmente, entrega de 1–3650 días, garantía hasta
  2000 caracteres y notas técnicas hasta 3000. Se guardan juntos y se muestran en el
  listado ordenado por precio. No cambian las condiciones de pujas anteriores.
- **Mi cuenta → Verificación institucional** muestra el estado propio. Administración
  ve un formulario de revisión: requiere correo confirmado, WhatsApp boliviano y
  constancia de comprobación manual de identidad y actividad comercial. La referencia
  del expediente y el motivo quedan privados, con eventos de auditoría. No cargar
  documentos personales en texto libre. No hay carga documental automatizada en esta etapa.
  Ningún administrador puede verificar su propia cuenta; requiere otro administrador.
  La insignia no garantiza cumplimiento, solvencia ni autorización de una entidad estatal.

## Datos y compatibilidad

`supabase/professional-marketplace.sql` se ejecuta después de auction-images,
profile-whatsapp y chat. Añade tablas privadas requirement_drafts,
provider_verifications y provider_verification_events, columnas de condiciones en bids
y cancelación/edición en auctions. Las tablas nuevas no conceden acceso directo al
navegador: se utilizan funciones que comprueban identidad y permisos.

Las funciones originales de puja y publicación permanecen. Las propuestas detalladas
reutilizan submit_bid y su bloqueo de fila; editar/cancelar usan el mismo bloqueo que
pujar/adjudicar. El listado extendido reutiliza las restricciones de contactos existentes.
No se utiliza metadata de Auth ni un campo editable del perfil para conceder insignias.
La aprobación se oculta si falta correo confirmado o WhatsApp válido actualmente.

Estados: active para publicación, cancelled para cancelación y closed con
awarded_bid_id para adjudicación. Los borradores se almacenan aparte y nunca aparecen
en el catálogo público. Los participantes mantienen acceso al historial cancelado.
No hay cambios en precios PayPal/QR, comisión del 3%, chat ni autorizaciones del cierre.

## Verificación

```powershell
npm.cmd test
npm.cmd run build
```

Las pruebas locales cubren payloads permitidos, validación de propuestas, rechazos
del servidor, compatibilidad del listado y renderizado de componentes. Las pruebas
existentes de imágenes, PayPal, QR y chat siguen incluidas; no hacen cobros reales.

`supabase/test-professional-marketplace.sql` realiza pruebas de integración en una
transacción que termina con ROLLBACK: borradores privados, publicación, edición,
rechazo de terceros y de edición con pujas, cancelación, bloqueo de nuevas pujas y
adjudicación, controles de administración e historial de verificación. Requiere
dos cuentas existentes y un administrador; no crea usuarios ni envía correos.

La migración y esa prueba se ejecutaron satisfactoriamente en el proyecto Supabase
de HSubastas el 17/11/2026. Todos los datos de prueba fueron revertidos. No se concedió
la insignia a ningún usuario existente. La publicación del frontend en Vercel queda
como un despliegue posterior.

Para revisión visual: `node scripts/prepare-ui-audit.mjs` y luego
`node scripts/visual-qa.mjs http://127.0.0.1:5182 --audit`, con servidor local activo.
Utiliza componentes reales en estados aislados sin sesión ni operaciones bancarias.
Para validación final operativa, probar con comprador/proveedor en dos sesiones reales.

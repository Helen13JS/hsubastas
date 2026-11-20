# HSubastas: revisión para una plataforma profesional

Revisión del código del proyecto. La presencia de una función no acredita que su
configuración esté activa en producción ni que haya procesado operaciones reales.
No se modificaron pagos, permisos ni usuarios para elaborar este diagnóstico.

## Base implementada

- Registro e inicio de sesión con Supabase Auth; una cuenta compra y provee.
- Publicación protegida y catálogo con categorías, presupuesto y fecha de cierre.
- Borradores privados, edición activa sin ofertas y cancelación justificada con historial.
- Propuestas con entrega, garantía y notas técnicas; insignia tras revisión institucional administrativa.
- Imagen HTTPS opcional, vista previa y alternativa visual local por categoría.
- Pujas inferiores a la mejor oferta/presupuesto, con validación y bloqueo de fila en servidor.
- Adjudicación por el comprador; acceso al cierre para comprador y ganador.
- Chat de soporte con administración y negociación privada postadjudicación.
- WhatsApp corporativo y contactos autorizados de participantes.
- PayPal SDK/Orders API: creación, captura, idempotencia y consulta de estados.
- Comisión del 3% y cambio comercial configurado; Sandbox se distingue de Live.
- QR bancario con comprobantes privados, revisión administrativa y eventos de auditoría.
- RLS, funciones de servidor, separación de secretos, pruebas locales y build Vite.

## Prioridad 1 — Completar antes de una apertura comercial amplia

| Área | Estado observado | Qué falta y criterio de aceptación |
|---|---|---|
| Recuperar acceso | Login y registro implementados; no existe flujo de recuperación en la UI/servicio. | Solicitud por correo y formulario de nueva contraseña, con enlaces válidos en el dominio de producción; probar enlace vencido y sesión cambiada. |
| Proveedores y empresas | Revisión administrativa, comprobación de correo y contacto e historial de decisiones implementados. | Ampliar el perfil empresarial y la carga privada de documentos originales, definir vencimiento y renovaciones. La insignia actual exige revisión manual documentada y no se concede al registrarse. |
| Ciclo completo de subasta | Borradores, edición sin pujas y cancelación con motivo implementados. El catálogo filtra vencidas. | Vencimiento gestionado por servidor, reglas públicas de reapertura y versionado completo de cambios. |
| Reglas de participación | Se exige mejorar el menor precio, con pujas serializadas. | Definir decremento mínimo, elegibilidad, condiciones de retiro/corrección y, si el negocio lo requiere, extensión contra pujas al último segundo. Dejar explícito cuándo puede adjudicar el comprador. |
| Pago en producción | Hay integración Sandbox/Live parametrizable y comprobaciones servidor. La lectura reconcilia al abrir/actualizar el panel. | Pruebas de extremo a extremo, configuración comercial Live y webhooks con firma verificada, deduplicación y procesamiento persistente. Conciliar sin depender del navegador abierto. |
| Entrega y aceptación | Se coordina por chat/WhatsApp. | Estados de aceptación del proveedor, entrega y conformidad del comprador; comprobantes e historial de responsables. |
| Incidencias y disputas | Hay soporte general, pero no un expediente comercial de reclamos. | Reportar incumplimientos, adjuntar evidencia, asignar responsable, resolver y registrar cancelaciones/devoluciones. |
| Administración comercial | Soporte y QR están implementados; administradores se asignan desde SQL. | Panel para consultar usuarios/subastas, moderar publicaciones, suspender acceso con motivo y auditar cada acción. Separar responsabilidades de soporte, pagos y administración general. |

## Prioridad 2 — Calidad comercial y confianza

| Función | Situación y siguiente paso |
|---|---|
| Propuestas completas | Precio, plazo de entrega, garantía y notas técnicas implementados. Faltan anexos originales y desglose de impuestos/condiciones comerciales estructuradas. |
| Documentos originales | El PDF actual se genera con los datos del requerimiento. Añadir carga segura de anexos originales, versiones, límites y permisos de descarga. |
| Reputación | Crear evaluaciones vinculadas a operaciones finalizadas, historial verificable y moderación de reseñas. |
| Notificaciones | Existe actividad en el header y actualización periódica. Incorporar avisos por correo/push para nueva puja, superación de oferta, vencimiento, adjudicación y pago; preferencias y estado leído. |
| Seguimiento de oportunidades | Favoritos, búsquedas guardadas y alertas por categoría/ubicación. |
| Informes de negocio | Reportes de adjudicaciones, diferencia frente al presupuesto, comisiones, estados y exportación. No presentar datos de prueba como ventas o ahorro real. |
| Facturación y condiciones | Definir comprobantes, comisiones, condiciones de cambio/devolución y documentos con revisión contable/jurídica adecuada al modelo operativo. |

## Prioridad 3 — Escala y operación

- Búsqueda y paginación del lado del servidor: el catálogo actual filtra en el cliente.
- Pruebas con varios usuarios simultáneos, límites de uso en pujas, protección contra
  automatización y monitoreo de comportamiento. Ya existe validación transaccional;
  debe medirse con carga y casos de concurrencia reales.
- MFA para administración, recuperación de cuenta, revisión de sesiones y controles
  de acceso probados con identidades separadas. Auth/RLS actuales no se sustituyen.
- Logs estructurados sin secretos, alertas de fallos, respaldos con prueba de restauración
  y separación entre desarrollo, staging y producción.
- Accesibilidad con teclado/lector de pantalla, contraste y pruebas en dispositivos.
- SEO para vistas públicas: las rutas hash y metadatos generales actuales requieren
  evaluar URLs indexables, pre-render/SSR, sitemap y metadatos por requerimiento.
- Analítica del embudo: registro, publicación, oferta, adjudicación y pago, con una
  política de privacidad/consentimiento ajustada al uso real.

## Distinciones importantes sobre pagos

1. La comisión del 3% es el servicio de HSubastas. El importe adjudicado al proveedor
   se coordina por separado; no existe custodia/escrow ni reparto automático de fondos.
2. QR funciona mediante verificación administrativa del abono, no mediante una API bancaria.
3. Se consulta el estado PayPal y se conservan IDs estables de creación/captura.
   Falta automatizar la conciliación mediante eventos verificados en segundo plano.
4. Las devoluciones no cuentan con un flujo administrativo completo dentro de HSubastas.
5. Sandbox, detección por Wappalyzer y logos de pago no acreditan cobros Live ni una auditoría.

## Orden de trabajo sugerido

1. Recuperación de contraseña y ampliación documental de los perfiles de proveedores.
2. Automatización de vencimiento, anexos y seguimiento de entregas.
3. Webhooks/conciliación y seguimiento de entrega, aceptación y disputas.
4. Panel administrativo, notificaciones y reputación.
5. Métricas, búsqueda con paginación, observabilidad y pruebas de carga/seguridad.

La integración bancaria automática y la custodia de fondos son decisiones de negocio
que requieren proveedores/condiciones específicas; no son requisitos que deban activarse
sin evaluar el alcance del marketplace.

## Referencias técnicas

- [Supabase: recuperación de contraseña](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail).
- [PayPal: webhooks y verificación](https://developer.paypal.com/api/rest/webhooks/rest/).
- [PayPal: eventos de captura pendiente/completada](https://developer.paypal.com/payment-methods/webhooks/).

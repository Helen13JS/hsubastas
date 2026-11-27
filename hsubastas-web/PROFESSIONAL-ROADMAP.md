# HSubastas: estado y pendientes profesionales

Revisión del 27 de noviembre de 2026. El código y las migraciones nuevas están aplicados en Supabase. El commit `9501eff` se envió a GitHub y Vercel publicó un archivo que contiene los paneles nuevos y las posiciones de pujas. [Pruebas y límites](TEST-REPORT-2026-11-27.md).

## Ya implementado

- Registro, inicio de sesión y recuperación de contraseña mediante Supabase Auth.
- Publicación protegida, borradores, edición previa a la primera oferta, cancelación justificada, imágenes y búsqueda paginada.
- Ofertas detalladas a la baja, adjudicación, contactos autorizados y chat privado comprador y ganador.
- Panel personal; panel administrativo con métricas, moderación, verificación de proveedores, reclamos, soporte y revisión de QR.
- Seguimiento de entrega, reclamos, resolución administrativa y evaluación del proveedor tras completar la operación.
- Avisos persistentes y cierre programado de plazos mediante `pg_cron`.
- Comisión de servicio del 3% calculada en servidor, PayPal Orders API en Sandbox y webhook verificado para capturas completadas, pendientes o denegadas; QR bancario con comprobante y verificación administrativa.

## Para poner en operación esta versión

| Prioridad | Pendiente | Criterio de cierre |
|---|---|---|
| Alta | Validación final en el dominio | La versión nueva está publicada; recorrer los flujos autenticados en `hsubastas.vercel.app` con cuentas reales. |
| Alta | Probar PayPal Sandbox de extremo a extremo | Comprador y ganador distintos; crear orden, aprobar con cuenta Personal de prueba, capturar, recargar y comprobar un solo recibo y el importe del 3%. Sandbox no representa dinero real. |
| Alta | Probar QR con banco y administración | Cargar el QR bancario auténtico, iniciar operación, presentar comprobante y confirmar solo tras verificar el abono. |
| Alta | Probar dos o tres sesiones reales | Publicación, pujas, adjudicación, chat privado, entrega, reclamo, evaluación y denegación de acceso a un tercero. |
| Alta | Publicar contenido vigente | El 27 de noviembre había 0 subastas con fecha futura; crear requerimientos reales o de demostración claramente identificados. |
| Media | Configurar canales institucionales pendientes | Telegram sigue sin URL oficial; revisar redes, correo y dominio de producción. |

## Funciones adicionales antes de una operación comercial amplia

1. **Pagos y conciliación:** el webhook Sandbox ya verifica firma y procesa capturas de forma idempotente. Falta una prueba con captura real, y automatizar reembolsos, contracargos y conciliación operativa adicional. El panel también puede consultar PayPal directamente.
2. **Documentos y confianza:** anexos técnicos originales por subasta y propuesta, carga privada de documentos institucionales para verificación, vencimiento y renovación de credenciales.
3. **Reglas comerciales:** definir decremento mínimo, retiro o corrección de ofertas, elegibilidad, adjudicación antes o después del vencimiento, y posibles extensiones de plazo. Las reglas actuales exigen una oferta menor y permiten al comprador adjudicar una puja válida mientras la subasta siga abierta o haya vencido.
4. **Administración:** suspensión de cuentas con motivo, separación de permisos de soporte, pagos y moderación, y auditoría completa de esas acciones. La administración actual usa una lista de administradores y el panel cubre revisión, no control integral de cuentas.
5. **Operación y crecimiento:** alertas por correo, preferencias de notificación, favoritos y búsquedas guardadas, exportación de informes, registros y alertas de errores, respaldo con restauración probada, pruebas de carga y de accesibilidad con lectores de pantalla.
6. **Producción:** MFA para administradores, entornos separados de pruebas y producción, políticas formales de retención y tratamiento de datos, revisión legal y contable de comisiones y comprobantes, y SEO con URLs públicas indexables por subasta.

El precio adjudicado se coordina entre comprador y proveedor. HSubastas cobra la comisión de plataforma; no implementa custodia de fondos ni reparto automático. La habilitación de PayPal Live y la automatización bancaria requieren condiciones comerciales y proveedores reales.

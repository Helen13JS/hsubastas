# Documentación integral del sistema HSubastas

## Guía funcional, técnica y de evolución

- **Proyecto:** HSubastas, marketplace de subastas inversas B2B y C2B en Bolivia
- **Versión documental:** 1.0
- **Fecha:** 27 de noviembre de 2026
- **Sitio de referencia:** https://hsubastas.vercel.app/
- **Dominio institucional previsto:** hsubastas.com.bo

## Presentación

HSubastas es una plataforma web de comercio electrónico que permite publicar necesidades de compra y recibir ofertas de proveedores que compiten reduciendo el precio. El comprador define el objeto, las especificaciones, un presupuesto máximo y una fecha límite. Los proveedores presentan un precio menor y pueden añadir condiciones de entrega, garantía y notas técnicas. El comprador compara las propuestas y puede adjudicar una oferta.

Esta guía describe el producto, sus usuarios, procesos, arquitectura, datos, controles, pagos, comunicaciones y límites conocidos. Resume la implementación existente en el proyecto y propone un plan de trabajo para llevarla a una operación comercial más completa. La presencia de una función en el código o en una migración no demuestra por sí sola que esté configurada en todos los entornos, publicada en la URL indicada o validada con transacciones reales. Antes de operar, hay que verificar cada servicio remoto y completar las pruebas de aceptación descritas aquí.

## 1. Resumen ejecutivo

HSubastas conecta compradores con proveedores mediante un proceso de adquisición competitivo y transparente. En la subasta inversa, el comprador publica una necesidad con un tope de gasto; las ofertas de los proveedores mejoran el precio hacia abajo. Las ofertas se ordenan por monto ascendente y el comprador decide a quién adjudicar.

El portal utiliza React y Vite para la interfaz, Tailwind CSS y estilos propios para el diseño, y Supabase para autenticación, PostgreSQL, almacenamiento de imágenes, funciones de base de datos, políticas de acceso y actualizaciones en tiempo real. Los pagos de la comisión de plataforma pueden realizarse mediante PayPal o mediante QR bancario sujeto a revisión administrativa. Dos chats cubren soporte general y coordinación privada entre comprador y proveedor ganador.

La versión documentada cuenta con los flujos principales de publicación, propuestas, adjudicación, comisión, QR manual, chat y verificación institucional básica. Para considerarla una plataforma profesional lista para apertura comercial amplia todavía se recomienda cerrar brechas de recuperación de cuenta, ciclo de entrega y disputas, automatización de pagos, administración comercial, auditoría operativa, calidad accesible, notificaciones y pruebas en producción.

## 2. Problema y oportunidad

En procesos de compra tradicionales, el comprador debe localizar proveedores, solicitar cotizaciones por distintos canales y compararlas manualmente. Esa dispersión dificulta contrastar precios, condiciones y plazos; además, limita la visibilidad de nuevas oportunidades para empresas proveedoras.

HSubastas reúne la necesidad y las ofertas en un espacio común. El presupuesto máximo establece el límite inicial y las propuestas descendentes generan competencia por precio. El formato también permite comparar condiciones adicionales, mantener registro de la adjudicación y abrir un canal de coordinación. La plataforma facilita el proceso, pero no sustituye la evaluación técnica, la contratación entre partes, la entrega ni la debida diligencia del comprador.

## 3. Objetivos del sistema

### Objetivo general

Facilitar adquisiciones de bienes y servicios en Bolivia mediante una plataforma digital donde compradores publiquen requerimientos y proveedores compitan presentando ofertas inferiores, con controles de acceso, registro de actividad y herramientas para adjudicar y coordinar el cierre.

### Objetivos específicos

- Permitir registro, inicio de sesión y gestión básica del perfil.
- Publicar requerimientos con información comercial, fecha de cierre e imagen opcional.
- Habilitar borradores, edición limitada y cancelación justificada bajo condiciones definidas.
- Permitir ofertas descendentes con precio y condiciones técnicas/comerciales opcionales.
- Mostrar las propuestas por precio y hacer visibles sus estados y condiciones.
- Facilitar adjudicación, comunicación privada y consulta del cierre.
- Cobrar la comisión de HSubastas mediante medios configurados y conservar su estado.
- Brindar herramientas administrativas básicas de soporte, revisión de QR y verificación de proveedores.
- Mantener una interfaz coherente, adaptable y comprensible desde escritorio y móvil.

## 4. Alcance y modelo de negocio

### Modelo de plataforma

HSubastas opera como marketplace de intermediación digital. Pone en contacto a compradores y proveedores y ofrece herramientas para publicar, cotizar, comparar, adjudicar y coordinar una adquisición. La negociación comercial del bien o servicio se realiza entre las partes.

### Comisión configurada

El proyecto configura una comisión de servicio del **3% del importe adjudicado**, cobrada al comprador. Para QR, el cálculo se expresa en bolivianos. Para PayPal, el importe de comisión en BOB se convierte a USD usando el tipo de cambio comercial configurado de **10 BOB por 1 USD**, con redondeo monetario según la implementación. Ese cambio es una decisión de configuración del proyecto; no se presenta como una cotización oficial del mercado ni es provisto automáticamente por PayPal.

La comisión remunera el servicio de HSubastas. No es el precio del proveedor ni el total de la operación comercial. El pago del proveedor por los bienes o servicios se coordina directamente entre comprador y proveedor. La plataforma no implementa escrow, custodia de fondos, pagos divididos ni desembolso automático al proveedor.

### Formas de pago

- **PayPal:** SDK oficial en el frontend y creación/captura de órdenes mediante una función de servidor Supabase. El flujo puede usar Sandbox o Live según las credenciales y configuración remotas. Una prueba Sandbox no demuestra que el comercio esté listo para recibir fondos reales.
- **QR bancario:** el comprador transfiere desde su aplicación bancaria y adjunta comprobante. Administración contrasta el abono en su banco y confirma o rechaza la operación. No existe integración automática con una API bancaria.

## 5. Usuarios y permisos

### Visitante

Puede consultar el inicio y el catálogo público de requerimientos activos y no vencidos, con las restricciones públicas configuradas. Para publicar, ofertar, acceder a conversaciones privadas o consultar información de cierre debe autenticarse.

### Usuario registrado

Una cuenta puede actuar como comprador en unas operaciones y como proveedor en otras; el registro no encasilla a la persona en un solo rol. El perfil mantiene el nombre, correo y número de WhatsApp cuando se registra. También puede guardar en privado nombre comercial, ciudad, rubro y sitio web HTTPS mediante una migración específica. Estos datos son autodeclarados. Las operaciones autorizadas dependen de la relación entre la persona y cada subasta.

### Comprador de una subasta

Publica y administra su requerimiento, revisa ofertas, accede a los contactos autorizados, selecciona la oferta ganadora y consulta el cierre, pagos y chat de negociación de esa adjudicación.

### Proveedor

Consulta las oportunidades disponibles, registra ofertas descendentes con condiciones y, cuando resulta ganador, accede al cierre y a la coordinación privada con el comprador.

### Administrador

La administración se asigna a una identidad concreta en una tabla de permisos, no mediante un texto editable desde el navegador. Según el alcance configurado puede atender la bandeja de soporte, revisar comprobantes QR, registrar decisiones de verificación institucional y retirar publicaciones activas no adjudicadas con un motivo auditado. Los permisos administrativos deben mantenerse limitados y no compartirse entre personas.

### Proveedor verificado

La insignia se concede tras una revisión institucional documentada por una cuenta administrativa. La implementación exige correo confirmado, WhatsApp válido y revisión manual de identidad y actividad comercial. La insignia no garantiza solvencia, cumplimiento futuro, calidad de una oferta ni acreditación estatal.

## 6. Experiencia y secciones del portal

La aplicación usa una navegación horizontal superior y vistas que cambian según la sección elegida, sin barra lateral. Las rutas utilizan hash para funcionar en hosting estático.

| Sección | Propósito |
|---|---|
| Inicio | Explica la propuesta, el proceso, preguntas frecuentes y contenido institucional. |
| Explorar subastas | Busca y filtra requerimientos activos; permite abrir el detalle, comparar ofertas y ver el tiempo restante. |
| Publicar requerimiento | Formulario de publicación protegido, borradores, edición elegible y ficha PDF de especificaciones. |
| Mi actividad | Reúne subastas propias, ofertas y borradores accesibles al usuario. |
| Mi cuenta | Muestra perfil, WhatsApp y estado de verificación; incorpora funciones administrativas cuando corresponda. |
| Detalle de subasta | Presenta descripción, imagen, presupuesto, cierre, ofertas, acciones autorizadas y cierre comercial si hay ganador. |
| Soporte | Widget global que conecta al usuario con la administración. |
| Negociación | Conversación privada del comprador con el proveedor ganador en una subasta adjudicada. |

La identidad visual aplica tonos tierra y oliva, tipografías Inter/Montserrat, una marca vectorial, imágenes adaptables, tarjetas con bordes y sombras sutiles y controles responsivos. La interfaz debe conservar contraste, navegación por teclado y legibilidad móvil en todas las vistas.

## 7. Flujos funcionales

### 7.1 Registro e inicio de sesión

1. El visitante elige registrarse e ingresa nombre, correo y contraseña.
2. Supabase Auth administra credenciales y sesión; la aplicación no guarda contraseñas en el perfil.
3. Un trigger crea o vincula el perfil de aplicación en `public.users` con el UUID de Auth.
4. La sesión se mantiene entre recargas y el encabezado presenta el perfil o las opciones de acceso.

La interfaz incluye solicitud de recuperación por correo y cambio de contraseña al regresar con una sesión autorizada por Supabase Auth. La configuración SMTP, las URL permitidas de retorno y los enlaces vencidos deben probarse en el dominio de despliegue.

### 7.2 Publicar o guardar un requerimiento

1. El usuario autenticado completa título, descripción, categoría, ciudad, presupuesto máximo y fecha límite.
2. Puede indicar una imagen mediante URL o cargar un archivo local admitido por el almacenamiento configurado.
3. Puede generar una ficha PDF con los datos del requerimiento. El PDF se genera en el navegador y no equivale a un expediente técnico adjunto por el comprador.
4. Puede guardar un borrador incompleto. Los borradores no aparecen en el catálogo público.
5. Al publicar, la base de datos valida campos, monto, categoría, fecha y teléfono si corresponde. La función de servidor fija el propietario y el estado inicial.
6. La imagen local se almacena en el bucket `auction-images` con políticas por usuario y límites de tipo/tamaño documentados.

### 7.3 Explorar y consultar

El catálogo consulta requerimientos públicos en Supabase por texto y categoría, en páginas de 12 registros con opción de cargar más. La RPC limita el tamaño de consulta y solo devuelve subastas activas con plazo vigente. Las tarjetas muestran imagen o ilustración alternativa, título, ciudad, presupuesto máximo, tiempo restante y acceso a una ficha PDF. La aplicación escucha cambios de Supabase Realtime y utiliza sondeo de respaldo. El detalle consulta la información y las ofertas autorizadas. Esta modalidad requiere aplicar `supabase/auction-search.sql`.

### 7.4 Enviar una oferta descendente

1. Un usuario autenticado abre una subasta vigente que no le pertenece.
2. Introduce un importe inferior al presupuesto máximo y a la mejor oferta existente.
3. Opcionalmente informa días de entrega, garantía y notas técnicas.
4. La función del servidor bloquea la fila de la subasta, comprueba estado, plazo, identidad y monto, y registra la oferta. Este bloqueo evita que dos solicitudes concurrentes validen simultáneamente frente al mismo precio anterior.
5. La vista ordena propuestas por monto ascendente y presenta condiciones disponibles, fecha y datos de contacto solo a participantes autorizados.

Las reglas actuales no deben confundirse con una licitación pública ni con un sistema de puja con incremento/decremento configurable. Falta formalizar reglas adicionales como retiro, corrección, desempate y extensión del cierre.

### 7.5 Edición, cancelación y vencimiento

El propietario puede editar un requerimiento activo si aún no tiene ofertas y no venció. La operación verifica nuevamente esas condiciones en servidor. También puede cancelarlo indicando un motivo; la cancelación es definitiva y conserva historial. Los borradores se almacenan aparte.

El catálogo deja de mostrar requerimientos vencidos y el servidor rechaza nuevas pujas. La migración `auction-deadlines.sql` registra una sola vez `expired_at` y genera avisos internos al comprador y proveedores participantes; `auction-deadlines-cron.sql` lo programa cada minuto cuando `pg_cron` está habilitado. El requerimiento conserva sus ofertas y el comprador puede adjudicar una propuesta recibida antes del plazo. Es necesario comprobar la ejecución del trabajo programado en Supabase.

### 7.6 Adjudicar una oferta

El comprador revisa las propuestas y confirma la adjudicación de una oferta. La base de datos comprueba propiedad de la subasta, pertenencia de la oferta y elegibilidad. La subasta pasa a estado `closed` y conserva `awarded_bid_id` y la fecha correspondiente. El comprador no queda obligado a elegir automáticamente la propuesta más económica; debe evaluar precio y condiciones y aplicar las reglas publicadas.

El proveedor ganador y el comprador pueden consultar el panel de cierre y usar el chat privado. El ganador no es destinatario automático del pago de comisión ni recibe fondos desde PayPal.

### 7.7 Cierre comercial y comisión

El panel de cierre aparece únicamente cuando existe una adjudicación autorizada. Presenta proveedor, importe final, estado del servicio de plataforma, alternativas de pago disponibles, negociación privada y contacto complementario.

**PayPal:** el navegador solicita una cotización; el servidor calcula la comisión desde la adjudicación y la configuración del entorno. La función crea la orden, registra su referencia y, luego de aprobación, captura y verifica importe, moneda y estado. El navegador no puede elegir el precio de la comisión. Se usan identificadores para evitar duplicar una orden ante reintentos. La consulta manual o periódica reconcilia el resultado al abrir el panel.

**QR:** el servidor crea una operación con importe calculado, beneficiario y QR de la cuenta de la plataforma. El comprador adjunta comprobante en un canal privado. Administración revisa el abono en el banco y registra aprobación o rechazo con evento de auditoría.

PayPal Sandbox aparece como modo separado y no cuenta como pago real. El webhook Sandbox verifica la firma mediante PayPal y registra de forma idempotente capturas completadas, pendientes o denegadas; falta una prueba con una captura genuina. Reembolsos se tramitan en PayPal y no hay un flujo administrativo completo de reembolso dentro del portal.

### 7.8 Seguimiento de entrega y reclamos

El panel de cierre incorpora un seguimiento posterior a la adjudicación. El proveedor ganador acepta la adjudicación y marca la entrega en curso. El comprador registra recepción y conformidad. Cada cambio se valida en Supabase, bloquea la subasta durante la transición y deja un evento con fecha y actor. Comprador o ganador pueden abrir un reclamo motivado antes de la conformidad; mientras esté abierto se detiene el avance. Administración puede resolverlo con una explicación registrada. Esta resolución no ejecuta automáticamente reembolsos ni modifica el estado del pago. El alcance actual admite un expediente de reclamo por adjudicación y requiere la migración `supabase/fulfillment.sql`.

Después de completar la entrega, el comprador puede evaluar una sola vez al proveedor ganador con una puntuación de 1 a 5 y comentario opcional. Comprador y ganador consultan esa evaluación y el promedio de operaciones evaluadas del proveedor en el panel de cierre. `supabase/reviews.sql` exige la operación completada y valida identidad en el servidor. Este promedio no garantiza calidad futura y no se presenta como una acreditación institucional.

### 7.9 Contacto y chat

- **WhatsApp:** enlaces `wa.me` complementan el cierre. HSubastas usa el número corporativo facilitado por el propietario, +591 68647272, para coordinación operativa. El proveedor puede guardar su propio contacto de perfil. Abrir el enlace no envía un mensaje automáticamente.
- **Soporte general:** el widget flotante crea un hilo privado para usuario y administración. Requiere sesión. Administradores autorizados responden desde su bandeja.
- **Negociación:** hilo interno accesible únicamente al comprador y ganador de la adjudicación. No se abre a otros proveedores ni por el hecho de ser administrador de soporte.

Los mensajes se guardan como texto, tienen límites y validaciones del lado del servidor, y usan RLS/RPC. Realtime se respalda con consulta periódica. La interfaz presenta un historial limitado de mensajes recientes; la retención, archivo y eliminación deben definirse como política operativa.

### 7.10 Notificaciones internas

La campana conserva avisos propios de nuevas ofertas para el comprador, adjudicaciones para el proveedor ganador y cancelaciones para los proveedores participantes. Los avisos se crean mediante triggers, se consultan por una RPC que usa la identidad autenticada y pueden marcarse como leídos. La interfaz consulta hasta 20 registros cada 30 segundos. La migración `supabase/notifications.sql` activa este flujo; no crea avisos retroactivos ni sustituye el envío de correo o notificaciones push.

## 8. Reglas de negocio principales

1. Una cuenta puede comprar y proveer, dependiendo de la operación.
2. Solo usuarios autenticados pueden publicar, ofertar, adjudicar o conversar en áreas privadas.
3. Una publicación debe tener presupuesto positivo y fecha futura cuando se registra.
4. Una oferta válida debe ser positiva y menor que el precio límite aplicable.
5. La misma persona no puede ofertar en su propio requerimiento.
6. La edición queda bloqueada después de la primera oferta y del vencimiento.
7. La cancelación exige motivo y no revierte una adjudicación ya confirmada.
8. Solo el comprador puede adjudicar una oferta de su subasta.
9. El panel de cierre se restringe al comprador y proveedor ganador.
10. El pago de HSubastas cubre la comisión de servicio; no liquida la compra al proveedor.
11. La comisión configurada es 3% del monto adjudicado; PayPal usa el cambio comercial de 10 BOB/USD indicado para este proyecto.
12. Una insignia de verificación depende de revisión administrativa, no de datos autodeclarados en el navegador.
13. Contactos, comprobantes y mensajes se limitan a las partes autorizadas.
14. Una acción visual no implica una operación exitosa: el estado final debe ser confirmado por Supabase o PayPal.

## 9. Arquitectura técnica

### Frontend

- HTML5 de entrada en `index.html`.
- React 19 y React DOM para vistas y componentes.
- Vite 7 para servidor de desarrollo y compilación estática.
- Tailwind CSS 4 mediante su complemento de Vite y estilos propios organizados por módulo.
- JavaScript moderno con módulos ES.
- SDK React oficial de PayPal para mostrar y aprobar botones de pago.
- Enrutamiento con hash y componentes desacoplados en `src/views`, `src/components` y `src/modules`.

### Backend administrado

- Supabase Auth para identidad y sesiones.
- PostgreSQL para perfiles, requerimientos, ofertas, adjudicaciones, chats y estados de pago.
- Row Level Security (RLS), permisos SQL y funciones RPC para acciones críticas.
- Supabase Storage para imágenes y comprobantes con políticas diferenciadas.
- Supabase Realtime para cambios en ofertas y mensajes, con sondeo de respaldo.
- Supabase Edge Function `paypal-checkout` para cotización, creación y captura de pagos.

### Despliegue

El proyecto está preparado para compilar como sitio estático Vite y alojarse en Vercel, con raíz `hsubastas-web`, salida `dist` y variables de frontend en el entorno de compilación. El repositorio/configuración deben revisarse para cada entorno antes de publicar. El dominio `https://hsubastas.vercel.app/` se indicó como origen de la aplicación; el dominio `hsubastas.com.bo` es la identidad institucional prevista. La documentación no certifica que el último código esté desplegado en ambos dominios.

### Variables y secretos

`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_PAYPAL_CLIENT_ID` son valores públicos necesarios en el navegador. Un prefijo `VITE_` no es un método para ocultar credenciales. PayPal Client Secret, claves Supabase de servicio, contraseñas y credenciales bancarias deben residir únicamente en secretos de servidor/Edge Functions. Los archivos `.env` locales con valores reales no se comparten ni se incluyen en el documento.

## 10. Modelo de datos

Los nombres y detalles pueden variar con las migraciones; los principales objetos funcionales son:

| Objeto | Uso |
|---|---|
| `auth.users` | Identidades administradas por Supabase Auth. |
| `public.users` | Perfil asociado al UUID de Auth, nombre, correo, WhatsApp y datos de verificación visibles según política. |
| `public.auctions` | Requerimientos, presupuesto, ubicación, categoría, fecha, estado, propietario, imagen y referencia de oferta ganadora; incluye datos de edición/cancelación en la migración profesional. |
| `public.bids` | Propuestas por subasta, usuario proveedor, precio, fecha y condiciones de entrega/garantía/notas. |
| `public.auction_contacts` | Contacto privado asociado a requerimientos, cuando aplica. |
| `requirement_drafts` | Borradores de publicación visibles solo a su propietario por funciones autorizadas. |
| `provider_verifications` y eventos | Decisiones de revisión y auditoría de verificaciones. |
| `platform_payments` | Órdenes PayPal y comprobantes de captura/estado vinculados a la comisión. |
| `qr_payments` y eventos | Operaciones QR, comprobantes y decisiones administrativas. |
| Tablas de chat | Hilos y mensajes con controles distintos para soporte y negociación. |
| `platform_admins` | Identidades autorizadas para acciones administrativas específicas. |

La estructura final instalada en Supabase se confirma mediante las migraciones aplicadas y el catálogo SQL del proyecto. Las migraciones deben ejecutarse en el orden indicado en `DEPLOYMENT.md`; no se deben repetir scripts iniciales que eliminan tablas.

## 11. Seguridad y privacidad

La aplicación confía la autorización a Auth, RLS, permisos SQL y funciones que validan identidad, participación y estado. Las vistas de frontend son una ayuda de experiencia y no sustituyen los permisos del servidor. Las operaciones monetarias sensibles se calculan en servidor; mensajes, contactos y evidencias no deben concederse públicamente.

Medidas implementadas o previstas en el esquema actual:

- Lectura pública limitada a publicaciones activas y no vencidas.
- Perfiles protegidos por acceso propio; el navegador no puede cambiar roles o concederse administración.
- Ofertas y contactos consultados por funciones que filtran la información según identidad y participación.
- Adjuntos QR en almacenamiento privado y carga de imágenes de subasta en un bucket específico con límites.
- Mensajes creados mediante funciones que fijan remitente y hora; el navegador no puede suplantar esos valores mediante inserción directa.
- Secretos de PayPal fuera de Vite; validación de sesión antes de operaciones servidor.
- Escapado normal de texto React; no se debe renderizar HTML arbitrario proveniente de usuarios.

La operación requiere complementar estas medidas con MFA para administración, revisión de privilegios, políticas de retención y eliminación, protección contra abuso, gestión de incidentes y pruebas periódicas de acceso negativo.

## 12. Diseño, contenido y posicionamiento

El lenguaje visual enfatiza abastecimiento corporativo: logística, equipos, insumos y contratación. El hero, catálogo, detalle, formularios, notificaciones, modales de pago y chats deben compartir el mismo sistema de color, espaciado, tipografía, bordes y estados. Las imágenes deben explicar el producto o la categoría; ilustraciones genéricas que sugieran un rubro ajeno degradan la confianza.

El SEO incluye título y descripción generales y preparación de GA4 opcional. Las rutas hash reducen el control de metadatos por requerimiento y requieren una estrategia adicional si se busca indexación orgánica de cada subasta. GA4 debe activarse con una propiedad real y una política de privacidad apropiada. La apariencia de PayPal en herramientas de detección depende de que el SDK cargue; un detector externo no es una prueba de pago procesado.

## 13. Estado de implementación

### Funciones presentes en el proyecto

- Portal React con navegación superior, vistas principales, panel personal y panel administrativo de cifras agregadas y moderación de publicaciones.
- Registro, inicio de sesión y recuperación de contraseña con perfil Supabase, rol de cuenta unificado y perfil empresarial privado.
- Catálogo con búsqueda/filtro, imágenes, tiempo restante y detalle.
- Publicación, borradores, edición sin ofertas y cancelación con motivo.
- Carga local de imagen con políticas de Storage documentadas.
- Ofertas descendentes con precio, entrega, garantía y notas técnicas.
- Adjudicación de oferta y consulta de ganador/importe.
- Indicador de proveedor verificado con revisión administrativa manual.
- Cierre de comprador/ganador, seguimiento de entrega y reclamo, WhatsApp, PayPal Sandbox/Live parametrizable y QR verificado manualmente.
- Chat global de soporte y chat privado de negociación.
- Guías de despliegue, scripts SQL y pruebas automatizadas del frontend/servicios.

### Lo que el estado del código no demuestra

- Que todas las variables estén completas en el entorno Vercel y Supabase usado por los usuarios.
- Que la función PayPal esté desplegada con secretos correctos y orígenes permitidos.
- Que Live haya recibido y conciliado pagos reales.
- Que el QR bancario haya sido contrastado con un abono real.
- Que la última versión local esté publicada en Vercel o en el dominio institucional.
- Que se hayan realizado pruebas de extremo a extremo con tres cuentas en el dominio final, auditoría externa o carga de usuarios.

## 14. Brechas para una plataforma profesional integral

### Prioridad crítica antes de apertura comercial amplia

1. **Recuperación de cuenta en producción:** verificar SMTP, entrega del correo, enlaces vencidos y redirects del dominio. El flujo de interfaz y Auth ya está incorporado.
2. **Cierre y vencimiento del lado servidor:** ya existe migración para registrar plazos y notificar una vez; falta habilitar y comprobar `pg_cron` en el entorno remoto y definir cuándo una subasta vencida se declarará desierta.
3. **Reglas completas de competencia:** publicar reglas de elegibilidad, decremento mínimo, desempates, retiro/corrección, prórroga por oferta tardía y fundamento para adjudicar o declarar desierta.
4. **Pagos fiables en producción:** configurar comercio PayPal Live; probar webhooks firmados con capturas reales, reversos y reembolsos; conciliar recibos y errores con la contabilidad.
5. **Ampliación de entrega:** ya se registran aceptación, entrega en curso, recepción y conformidad; faltan evidencias adjuntas, plazos acordados, retrasos y rechazo motivado.
6. **Ampliación de disputas:** ya hay reclamo y resolución motivada; faltan evidencias, asignación, plazos de respuesta, apelación y vinculación con reembolsos cuando corresponda.
7. **Políticas comerciales y legales:** publicar términos, privacidad, comisiones, cancelaciones, retención y tratamiento de datos, revisados por asesores competentes para el país y el modelo de operación.
8. **Ampliación del panel de administración:** el panel muestra métricas, revisión de proveedores y QR, reclamos y retiro motivado de publicaciones. Faltan suspensión de usuarios, revisión de incidencias complejas, permisos por función y auditoría completa de todas las acciones.
9. **Prueba de aceptación en producción:** comprador A, ganador B y tercero C; invitado; flujo PayPal Sandbox; QR verificado; cambios de cuenta; acceso denegado; móvil y navegador real.

### Prioridad alta para confianza y experiencia

- Ampliar el perfil empresarial privado ya implementado con identificación comercial documentada, dirección, cobertura y contactos; definir qué datos podrán publicarse con consentimiento.
- Carga privada de documentación institucional, revisión, expiración y renovación. La insignia debe explicar exactamente qué revisa.
- Adjuntos originales del comprador y propuestas, con límites, antivirus/escaneo, versiones y autorización de descarga.
- Evaluaciones posteriores a operaciones completadas ya implementadas en el cierre; faltan moderación de comentarios, apelaciones y controles adicionales contra reseñas fraudulentas.
- Ampliar los avisos internos ya existentes con correo o push para vencimiento, pagos y mensajes; preferencias y baja de comunicaciones no esenciales.
- Favoritos, búsquedas guardadas y alertas por categoría, ciudad o presupuesto.
- Accesibilidad auditada: teclado, lectores de pantalla, contraste, foco, mensajes de error y controles móviles.
- Contrato de diseño con escalas compartidas de espaciado, títulos, botones, campos, selectores, modales, carga y estados vacíos.
- Gestión de adjuntos segura en vez de depender exclusivamente de URLs externas para recursos importantes.

### Prioridad de escala y operación

- Completar búsqueda avanzada e índices para grandes volúmenes. La búsqueda por texto/categoría y paginación del catálogo ya pasan por Supabase; Mi actividad mantiene una consulta privada independiente.
- Protección antiabuso, límites por usuario/IP y pruebas de pujas concurrentes y automatizadas.
- MFA y revisión periódica de permisos administrativos, con cuentas nominativas y separación de tareas.
- Logs estructurados, alertas, métricas de latencia/error, respaldos y simulacros de restauración.
- Separación real de desarrollo, pruebas y producción con datos y credenciales diferentes.
- SEO por requerimiento, URLs indexables, sitemap y pre-render/SSR si el crecimiento orgánico es un objetivo.
- Analítica del embudo respetando privacidad, consentimiento y minimización de datos.
- Métricas operativas: tiempo de adjudicación, tasa de ofertas, conversión, cancelación, disputas y margen, sin presentar datos de demostración como resultados reales.

## 15. Plan de cierre recomendado

### Fase A: disponibilidad y control

- Confirmar migraciones aplicadas y hacer copia de seguridad.
- Completar recuperación de cuenta y verificación de correo.
- Probar RLS como invitado, propietario, proveedor participante, ganador, tercero y administrador.
- Definir reglas de vencimiento, cierre y adjudicación; implementar el proceso programado.
- Revisar variables públicas y secretos por entorno y confirmar el dominio/orígenes.

### Fase B: cumplimiento de una operación de punta a punta

- Probar publicación, edición, oferta concurrente, cancelación y adjudicación.
- Completar pago Sandbox por comisión y QR de ensayo controlado; verificar los estados persistidos y eventos.
- Probar chat de soporte y negociación con identidades separadas.
- Implementar entrega, aceptación y un flujo mínimo de reclamo.
- Aprobar textos comerciales y privacidad con revisión correspondiente.

### Fase C: preparación de lanzamiento

- Completar revisión móvil, accesibilidad y pruebas de navegadores.
- Configurar alertas, registros, copias de seguridad y restauración.
- Ejecutar pruebas de carga y seguridad con datos de ensayo.
- Preparar guías internas, turnos y tiempos de respuesta de soporte.
- Desplegar a staging, obtener aceptación del negocio, publicar la versión y confirmar el smoke test en producción.
- Activar Live solo cuando el comercio, tarifa, conversión, reembolsos, facturación y responsabilidades estén definidos.

## 16. Pruebas de aceptación sugeridas

| Prueba | Resultado esperado |
|---|---|
| Visitante abre catálogo | Solo ve subastas activas no vencidas y datos públicos. |
| Usuario A publica | La subasta queda ligada a A; A puede guardarla como borrador o publicar. |
| Usuario A intenta ofertar en su subasta | El servidor rechaza la operación. |
| Usuarios B y C ofertan al mismo tiempo | Se valida cada oferta contra la mejor oferta vigente sin aceptar dos propuestas inválidas por carrera. |
| B intenta editar tras una oferta | El servidor rechaza la edición. |
| A cancela con motivo | Cambia estado, conserva razón y notifica/permite lectura según política. |
| A adjudica a B | Se registra una sola puja ganadora y solo A/B ven el cierre privado. |
| C consulta el cierre o chat | El servidor deniega el acceso aunque C manipule el frontend. |
| A paga PayPal Sandbox | Aparece confirmación solo tras captura confirmada y el registro conserva referencia. |
| A paga QR de prueba | Comprobante queda privado; el estado solo cambia tras decisión administrativa verificada. |
| Cuenta no administradora abre bandeja/admin | No puede leer ni ejecutar funciones administrativas. |
| Usuario cambia de sesión | No quedan visibles mensajes, perfil o datos privados de la sesión anterior. |
| Móvil y teclado | No hay desbordamiento horizontal; foco, selectores, botones, errores y diálogos son operables. |

## 17. Operación y mantenimiento

- Mantener la secuencia de migraciones de `DEPLOYMENT.md`; respaldar antes de una migración.
- No ejecutar nuevamente scripts de instalación que hagan `DROP TABLE` sobre una base con datos.
- Revisar los cambios de políticas después de cada migración para evitar reabrir permisos.
- Cambiar secretos comprometidos y nunca copiarlos en tickets, capturas o archivos frontend.
- Revisar mensualmente pagos pendientes, comprobantes QR, administradores activos y fallos de correo.
- Mantener política escrita de retención y respuesta ante reclamos o incidentes.
- En cada versión, ejecutar pruebas del proyecto y compilación, además de las pruebas remotas de autorización y transacción que los dobles locales no cubren.

## 18. Instalación y despliegue resumidos

1. Instalar dependencias del proyecto y usar el servidor Vite local; no abrir el HTML por doble clic.
2. Configurar Supabase URL y clave publicable para el frontend; nunca añadir claves privilegiadas a variables `VITE_`.
3. Aplicar las migraciones SQL en el orden recogido en `hsubastas-web/DEPLOYMENT.md` y confirmar RLS, funciones, bucket y publicación Realtime.
4. Configurar Auth con dominios y redirects exactos de desarrollo y producción.
5. Configurar `VITE_PAYPAL_CLIENT_ID` y las credenciales privadas en Supabase Edge Functions; iniciar primero en Sandbox.
6. Configurar la comisión, cambio comercial, orígenes de aplicación, datos bancarios y QR de forma deliberada.
7. Ejecutar pruebas automatizadas y build de producción.
8. Configurar Vercel con raíz `hsubastas-web`, comando de compilación `npm run build` y salida `dist`.
9. Publicar y ejecutar pruebas remotas con cuentas y montos de ensayo.
10. Para Live, usar credenciales y revisión comercial apropiadas, realizar transacción controlada y verificar conciliación antes de comunicar disponibilidad.

Los valores reales de `.env`, el Client Secret de PayPal, claves de Supabase y datos bancarios no deben incluirse en este documento ni subirse al repositorio.

## 19. Glosario

- **Subasta inversa:** el comprador establece la necesidad y los proveedores compiten bajando sus ofertas.
- **Requerimiento:** publicación que describe el bien o servicio solicitado.
- **Oferta o puja:** propuesta del proveedor, con precio y condiciones.
- **Presupuesto máximo:** límite inicial definido por el comprador; no es necesariamente el precio final.
- **Adjudicación:** selección formal de una oferta para iniciar el cierre entre comprador y proveedor.
- **RLS:** políticas de PostgreSQL que restringen filas según identidad y reglas de acceso.
- **RPC:** función de base de datos llamada para validar y ejecutar una operación transaccional.
- **Realtime:** mecanismo de Supabase para avisar a clientes de cambios, con sondeo de respaldo en algunas vistas.
- **Sandbox:** entorno de pruebas del procesador de pagos; no representa cobro real.
- **Escrow:** custodia de fondos por un tercero hasta que se cumplan condiciones; no está implementado en HSubastas.
- **Comisión de plataforma:** 3% configurado sobre el precio adjudicado para el servicio de HSubastas.

## 20. Fuentes internas del proyecto

La implementación y procedimientos se documentan también en:

- `hsubastas-web/README.md`: instalación, vistas, imagen y arquitectura del portal.
- `hsubastas-web/DEPLOYMENT.md`: migraciones, pagos, chats, seguridad y Vercel.
- `hsubastas-web/PROFESSIONAL-MARKETPLACE.md`: borradores, edición, cancelación, ofertas y verificación.
- `hsubastas-web/PROFESSIONAL-ROADMAP.md`: diagnóstico de funciones profesionales pendientes.
- `hsubastas-web/supabase/`: migraciones, verificaciones, pruebas de integración y guías de los flujos remotos.

**Conclusión:** HSubastas ya tiene una base funcional de marketplace inverso con publicación, competencia de precios, adjudicación, comunicación y cobro de una comisión de plataforma. La finalización profesional depende de comprobar la configuración real de cada entorno y completar controles de operación: vencimientos automáticos, pagos conciliados, entrega y disputas, seguridad administrativa, recuperación, cumplimiento, accesibilidad y pruebas de producción. El plan de este documento proporciona un orden verificable para ese trabajo.

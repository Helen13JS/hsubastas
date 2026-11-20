# Imágenes de requerimientos

Ejecutar `auction-images.sql` después de marketplace.sql y awards.sql. Agrega
`public.auctions.image_url` y una variante de ocho argumentos de `publish_auction`.
No borra registros, no cambia estados y conserva la función anterior para clientes
existentes. list_my_auctions devuelve el nuevo campo mediante el tipo de fila original.

La nueva función delega en las validaciones de publicación existentes y guarda la
imagen en la misma transacción. Solo authenticated puede invocarla y auth.uid()
continúa determinando el propietario. No se conceden INSERT/UPDATE directos.

En Publicar requerimiento se puede elegir **Desde mi equipo** o **Usar un enlace**.
Los enlaces deben ser HTTPS públicos, de hasta 2048 caracteres. La imagen es opcional.
La vista previa se actualiza al elegir un archivo o escribir un enlace.

Para archivos locales, ejecutar además `auction-image-storage.sql` (aplicado en
el proyecto HSubastas el 17/11/2026). Crea el bucket público `auction-images`:
JPG, PNG o WebP, máximo 5 MB. Solo usuarios identificados pueden subir a su propia
carpeta UUID; los nombres se generan aleatoriamente, sin reutilizar el nombre original.
No se concede sobrescritura, sustitución ni borrado de archivos desde el navegador.

El archivo se selecciona y previsualiza localmente mediante una URL temporal que se
libera al cambiar la selección. Al guardar borrador, publicar o editar se sube a
Storage y se guarda su enlace en image_url. Si la operación posterior falla, el
formulario conserva la subida para reintentar sin duplicarla. Los archivos no usados
no se borran automáticamente; su limpieza requiere comprobar que no están referenciados.
Las imágenes son públicas incluso si se usan en borradores; la interfaz lo indica.
No cargar fotografías confidenciales. Los textos del borrador siguen siendo privados.

El catálogo y AuctionDetail utilizan AuctionImage: imagen responsiva, carga diferida
en tarjetas, URL validada, texto alternativo y referrerPolicy=no-referrer. Si no hay
URL o el recurso falla, se muestra una ilustración local por categoría identificada
como referencial. Son ilustraciones incluidas con el proyecto, sin dependencia de
un servicio externo. Un enlace válido debe permitir incrustación; una página web
que contenga una foto no siempre es una URL directa a esa foto.

La publicación con imagen requiere la migración. Si el backend todavía no tiene la
función nueva, el cliente puede publicar sin imagen con la firma anterior, pero
rechaza explícitamente intentar publicar con imagen para no perderla silenciosamente.
La lectura del catálogo y detalle también conserva compatibilidad sin la columna.

Verificar: publicar sin imagen, publicar con HTTPS, rechazar HTTP/data/javascript,
abrir catálogo y detalle, probar URL rota y móvil. Las pruebas automatizadas cubren
validación, envío a RPC, compatibilidad y renderizado. Pagos, comisiones, adjudicación,
RLS y mensajería mantienen sus funciones y permisos anteriores.

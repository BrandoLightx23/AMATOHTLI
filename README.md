Sincronización de colecciones y API de AMATOHTLI Backend

El backend de AMATOHTLI utiliza PostgreSQL (Supabase) como caché de 7 colecciones de arte precolombino provenientes de Wikimedia Commons y Wikidata y la API de Express lee únicamente de esa base, salvo el proxy de imágenes, que consulta Wikimedia en vivo.
Contiene la rama main del repositorio BrandoLightx23/AMATOHTLI_BACKEND en dos partes: la sincronización de colecciones (migraciones, registro de colecciones, importación, auditoría y traducciones) y el manejo de la API (rutas, parámetros y estructura de las respuestas). Cierra con las diferencias entre el código y la documentación previa, y con los errores detectados.

Archivos revisados
Parte	Archivos
Sincronización	scripts/sync-commons.js, scripts/sync-all.js, scripts/migrate-colecciones.js, scripts/migrate-colecciones.sql, scripts/seed-coleccion-bern.sql, scripts/seed-colecciones-birmingham-cleveland.sql, scripts/seed-colecciones-metalwork-lacma-met.sql, scripts/audit-cultures.js, lib/culture-audit.js
Traducciones	scripts/migrate-translations.js, scripts/migrate-translations.sql, scripts/translate-objects.js
API	app.js, routes/api.js, views/api-view.js, lib/geography.js
Configuración	config/db.js, package.json
Documentación previa	CAMBIOS_SYNC_WIKIMEDIA.md, docs/SYNC-COLECCIONES.md
Flujo de datos
La ingesta se ejecuta de forma manual mediante scripts; la navegación solo lee la base. Cada colección corresponde a una categoría de Wikimedia Commons, y Wikidata complementa los datos cuando el archivo enlaza un ítem (wikidata=Q…).
Componente	Función
Wikimedia Commons	Aporta la imagen, sus medidas y el wikitexto de la ficha
Wikidata	Aporta cultura, lugar, coordenadas, fecha, material, dimensiones y URL del museo
sync-commons.js y sync-all.js	Combinan ambas fuentes, limpian los datos y los guardan
PostgreSQL (Supabase)	Almacena colecciones, objetos y las traducciones
LibreTranslate local	Traduce títulos y descripciones mediante translate-objects.js
API Express (/api/...)	Lee de PostgreSQL y entrega JSON al frontend
Frontend	Consume la API y obtiene las imágenes de /images, de la miniatura de Commons o de /api/proxy
Cambios en la base de datos
La migración multi-colección agrega la tabla colecciones y 12 columnas a objetos sin eliminar filas. Existe en dos versiones equivalentes: migrate-colecciones.js, que se ejecuta desde Node, y migrate-colecciones.sql, pensada para el editor SQL de Supabase. Ambas corren dentro de una transacción, de modo que un fallo revierte todos los cambios.
Tabla colecciones
Columna	Tipo	Notas
id	SERIAL	Llave primaria
nombre	TEXT	Obligatorio
categoria_commons	TEXT	Único. Ejemplo: Category:...
slug	TEXT	Único. Identificador para URLs y traducciones
created_at, updated_at	TIMESTAMPTZ	Fecha de alta y de último cambio

Columnas nuevas en objetos
Columna	Tipo	Función
coleccion_id	INT	Colección de la pieza (referencia a colecciones)
commons_title	TEXT	Nombre del archivo en Commons (File:...); llave de la sincronización
commons_pageid	INT	Identificador de la página en Commons
thumb_url	TEXT	Miniatura de 800 px de ancho
image_width, image_height, mime	INT, INT, TEXT	Medidas y formato de la imagen original
lat, lon	DOUBLE PRECISION	Coordenadas para el mapa
estilo_cultura_source, lugar_origen_source	TEXT	Procedencia de la cultura y del lugar; valor por defecto legacy
descripcion	TEXT	Descripción de la ficha

Reglas de unicidad. La migración elimina uk_inventario, que impedía repetir un número de inventario en toda la base, y crea uk_inventario_coleccion, que solo lo impide dentro de una misma colección. También crea objetos_commons_title_unique, que evita que dos filas compartan archivo de Commons. Antes de crear estos índices busca duplicados y, si encuentra alguno, se detiene sin aplicar cambios.

Datos existentes. La migración registra la colección de Rietberg como colección por defecto, le asigna todas las piezas sin colección y marca como legacy la procedencia de las filas previas.

Tablas de traducciones. migrate-translations.js ejecuta el archivo migrate-translations.sql, que crea dos tablas:
Tabla	Llave	Contenido
objeto_traducciones	objeto_id + idioma	campos (JSONB con los textos traducidos), source_hash, proveedor, estado, actualizado_en
coleccion_traducciones	coleccion_id + idioma	nombre traducido, source_hash, proveedor, estado, actualizado_en
El campo estado solo admite automatica o revisada. Al eliminar una pieza o una colección, sus traducciones se eliminan con ella (ON DELETE CASCADE).
Colecciones registradas
El sistema maneja 7 colecciones, cada una ligada a una categoría de Wikimedia Commons; la migración crea la de Rietberg y tres archivos seed-*.sql registran las seis restantes.
Colección	Archivo que la registra	Fuente principal de metadatos	Idioma de origen
Anne-Marie und Caspar Reinhart Collection at Museum Rietberg, Zürich	migrate-colecciones	Wikidata	Alemán
Pre-Columbian art in the Historisches Museum Bern	seed-coleccion-bern.sql	Ficha de Commons	Italiano
Pre-Columbian art in the Birmingham Museum of Art	seed-colecciones-birmingham-cleveland.sql	Ficha {{Artwork}} de Commons	Inglés
Mayan art in the Cleveland Museum of Art	seed-colecciones-birmingham-cleveland.sql	Ficha {{Artwork}} de Commons	Inglés
Pre-Columbian metalwork in the Cleveland Museum of Art	seed-colecciones-metalwork-lacma-met.sql	Ficha de Commons	Italiano
Pre-Columbian art in the Los Angeles County Museum of Art	seed-colecciones-metalwork-lacma-met.sql	Ficha {{Information}} de Commons (formato LACMA)	Inglés
Pre-Columbian art in the Metropolitan Museum of Art	seed-colecciones-metalwork-lacma-met.sql	Ficha de Commons y JSON oculto del Met	Inglés
Los tres seed-*.sql son idempotentes: si la colección ya existe, solo actualizan nombre, slug y updated_at. Requieren la tabla colecciones, por lo que se ejecutan después de la migración.
Según docs/SYNC-COLECCIONES.md, Birmingham cuenta con 13 archivos bajo licencia CC BY 3.0 y sin número de inventario, mientras que Cleveland maya reúne 64 archivos bajo CC0, incluidos recortes y detalles. Rietberg tiene 681 piezas. La fuente principal se deduce del código de sync-commons.js y el idioma de origen corresponde a las pistas de translate-objects.js.
Proceso de sincronización
sync-commons.js es la única vía de entrada de datos: importa una categoría de Commons a la tabla objetos sin eliminar registros. sync-all.js lo ejecuta para cada colección registrada.

Etapas de sync-commons.js
Etapa	Descripción
Listado	Obtiene los archivos de la categoría con list=categorymembers, hasta 500 por llamada y con paginación
Detalles de Commons	Consulta lotes de 50 archivos (imageinfo y revisions): URL original, miniatura de 800 px, medidas, formato y wikitexto. Extrae el QID de Wikidata y descarta los archivos sin imagen
Datos de Wikidata	Consulta wbgetentities en lotes de 50, con etiquetas en español, inglés o alemán, en ese orden de preferencia
Ficha de Commons	Completa los campos que Wikidata dejó vacíos a partir de {{Artwork}} e {{Information}}, con lectores específicos para LACMA y el Met. Como último recurso usa el nombre del archivo y sus categorías. Convierte pulgadas a centímetros y recorta a 255 caracteres los textos largos
Depuración	Descarta recortes y detalles ((cropped), Detail) y conserva una sola foto por número de acceso, con preferencia por .jpg sobre .tif
Aviso de fichas vacías	Lista los archivos sin título, descripción ni inventario, como las fotos de sala
Registro de colección	Crea o actualiza la fila correspondiente en colecciones
Guardado	Procesa cada pieza en su propia transacción
Resultado	Informa piezas insertadas, actualizadas, sin cambios y fallidas; ante cualquier fallo termina con código de salida 1

Propiedades de Wikidata utilizadas
Campo	Propiedad
lugar_origen	P1071 (lugar de creación)
lat, lon	P625 del lugar más específico; si solo hay país, la del país
estilo_cultura	P2596
tipo_objeto	P31
material_tecnica	P186 y P2079
fecha	P571, con los rangos P1319 y P1326, en formato “a. C.” / “d. C.”
dimensiones	P2048, P2049, P2043, P2386 y P2610, solo en cm, m o mm
url_objeto	P973
numero_inventario	P217

Trato a Wikimedia. El script envía un User-Agent con contacto y maxlag=5, hace pausas de 1,5 s entre llamadas y admite hasta 4 reintentos. Ante un error 429 espera el tiempo que indica Retry-After, entre 2 y 30 s.
Guardado de cada pieza
El script busca la pieza por commons_title o por número de inventario dentro de la colección y bloquea esa fila durante la operación. Si el título y el inventario apuntan a filas distintas, marca la pieza como fallida sin fusionar nada. Si no la encuentra, la inserta con procedencia wikidata, o commons cuando los datos provienen de la ficha.
Cuando la pieza ya existe, cada campo sigue una regla:
Regla	Campos
Se reemplaza si la fuente trae un valor	commons_pageid, thumb_url, imagen_url, image_width, image_height, mime, dimensiones, fecha, tipo_objeto, material_tecnica, url_objeto, lat, lon
Solo se llena si está vacío	commons_title, numero_inventario, lugar_origen, estilo_cultura, descripcion
Solo se corrige si conserva el título automático de versiones anteriores	titulo
Nunca se modifica	autor, creditos, otras_denominaciones, imágenes locales, coleccion_id
La función cleanTitle genera títulos legibles; por ejemplo, Museum-Rietberg-Zürich-Inv.Nr.-2025.292-Figürchen.jpg se convierte en Figürchen.

Opciones
Opción	Efecto
--category "Category:..."	Obligatoria. Categoría de Commons a importar
--dry-run	Ejecuta todo excepto la escritura en la base y muestra las primeras 5 piezas
--limit N	Procesa solo los primeros N archivos

sync-all.js
Lee todas las filas de colecciones y ejecuta sync-commons.js para cada una, en orden y nunca en paralelo, para no saturar Wikimedia. Acepta --dry-run y --limit N, que transmite a cada ejecución, y al final informa cuántas colecciones terminaron correctamente y cuántas con error.
Auditoría de cultura y lugar
La auditoría compara la cultura y el lugar de origen almacenados con los valores actuales de Wikidata, sin modificar la base. scripts/audit-cultures.js interpreta las opciones e imprime el resultado; la lógica reside en lib/culture-audit.js.
La lectura se realiza dentro de una transacción de solo lectura (BEGIN READ ONLY); con --culture se filtra por cultura mediante ILIKE. Las consultas a Commons y Wikidata reutilizan las funciones de sync-commons.js, en lotes de 50. La comparación ignora acentos, mayúsculas y el prefijo “Cultura”.
Además, revisa contradicciones entre cultura y país. Por ahora contiene una sola regla (Calima pertenece a Colombia) y solo la aplica cuando existe exactamente una cultura y un país reconocido: Colombia, México o Perú.

Estados reportados
Estado	Significado
absent_commons_link	La pieza no tiene commons_title
absent_commons_file	El archivo ya no aparece en Commons
absent_wikidata_qid	El archivo no enlaza a Wikidata
absent_wikidata_entity	El QID no devuelve ningún ítem
culture_source_absent / origin_source_absent	Wikidata no registra cultura o lugar
culture_mismatch / origin_mismatch	El valor almacenado no coincide con Wikidata
culture_origin_conflict	La cultura contradice el país (por ejemplo, Calima con México)
Cada hallazgo incluye id, inventario, título de Commons, QID, valores almacenados, valores de la fuente y estados. Por defecto se muestran 20 hallazgos.
npm run audit-cultures                      # primeros 20 hallazgos
npm run audit-cultures -- --all             # todos los hallazgos
npm run audit-cultures -- --culture Calima  # una sola cultura

Resultados 
Según CAMBIOS_SYNC_WIKIMEDIA.md, cubrió 681 piezas: 134 tenían al menos un campo sin dato en Wikidata (116 sin cultura y 38 sin lugar, con piezas en ambos grupos), sin diferencias campo por campo ni piezas sin enlace. La revisión con --culture Calima abarcó 9 piezas y encontró 4 contradicciones: cultura Calima con lugar México (3) o Perú (1), como la pieza 277 (inventario 2025.418, Q140161434) y las 681 piezas coinciden con la colección de Rietberg, por lo que esa revisión es anterior a las otras seis colecciones.
Traducciones
translate-objects.js traduce al inglés (por defecto) o al español los textos de piezas y colecciones mediante un LibreTranslate local, y solo vuelve a traducir lo que cambió. De cada pieza procesa titulo, descripcion, tipo_objeto, material_tecnica y otras_denominaciones; de cada colección, el nombre.
Detección de cambios. El script calcula una huella SHA-256 (source_hash) de los textos originales y omite las piezas cuya huella coincide con la almacenada.
Idioma de origen. Antes de empezar, verifica que LibreTranslate responda y disponga de modelos de alemán, inglés, español e italiano hacia el idioma destino. Detecta el idioma de cada texto y, si la confianza es menor a 50 %, recurre a la pista de la colección (por ejemplo, alemán para Rietberg) y, en algunos casos, a una pista por campo. Los textos que ya están en el idioma destino se conservan sin cambios.
Traducción y guardado. Procesa dos textos a la vez, con hasta 4 reintentos y un límite de 20 s por petición. Guarda grupos de 20 piezas, cada uno en una transacción, con estado = 'automatica' y proveedor = 'libretranslate-local'. Nunca sobrescribe una traducción marcada como revisada, es decir, corregida por una persona.
Opción	Efecto
--target en o --target es	Idioma destino (por defecto en)
--dry-run	Muestra qué se traduciría, sin llamar al traductor ni escribir
--limit N	Traduce solo los primeros N pendientes
--collection SLUG	Limita el proceso a una colección
Requiere las variables LIBRETRANSLATE_URL (por defecto http://127.0.0.1:5000) y, de forma opcional, LIBRETRANSLATE_API_KEY. Se ejecuta con node scripts/translate-objects.js, y la API aprovecha el resultado mediante el parámetro ?idioma=.
Manejo de la API
La API expone 11 rutas de solo consulta (GET) bajo /api. Todas leen de PostgreSQL, excepto /api/proxy y /api/check-urls, que consultan Wikimedia en vivo.

Servidor
app.js levanta Express en el puerto 3000, con CORS abierto a cualquier origen, lectura de JSON y registro de peticiones mediante morgan. La ruta /images sirve las imágenes locales de public/images/ con 7 días de caché en el navegador. Las rutas de /api se definen en routes/api.js y las atiende views/api-view.js.
Rutas
Ruta	Parámetros	Respuesta
/api/	—	Mensaje de prueba
/api/colecciones	idioma	Colecciones con id, nombre (traducido si existe), slug y total de piezas
/api/objects	coleccion_id, cultura, material, region, year_min, year_max, sin_fecha, q, idioma	{ total, archivos }; los filtros se combinan
/api/filters	coleccion_id	Valores disponibles con su conteo: culturas, materiales, regiones, tipos, fechaMin, fechaMax, sinFecha
/api/objects/anio/:year	idioma	Piezas fechadas entre year y year + 99
/api/objects/desconocidos	idioma	Piezas cuya fecha no se pudo interpretar
/api/objects/buscar	q, idioma	{ query, total, archivos }; busca en título, lugar, cultura y material
/api/wiki/:title	—	Imagen de una pieza, localizada por inventario o título
/api/proxy	url	Imagen descargada desde Wikimedia o un SVG de reemplazo
/api/regions	—	Lugares de origen distintos
/api/check-urls	—	Enlaces de imagen válidos e inválidos

Validación de parámetros. coleccion_id debe ser un entero positivo, y year_min y year_max deben ser numéricos; en caso contrario, la ruta responde 400. cultura exige coincidencia exacta, mientras que material, region y q aceptan coincidencias parciales; ninguno distingue mayúsculas. sin_fecha=true (o 1) devuelve solo piezas sin fecha, e idioma acepta en o es (cualquier otro valor equivale a es). Las consultas usan parámetros ($1, $2…), lo que impide la inyección SQL, y ante un error de base de datos la ruta responde 500.


Estructura de cada pieza
Las rutas de piezas transforman cada fila con mapRowToObject:
Campo	Origen
id, coleccion_id, coleccion_nombre, coleccion_slug	Tablas objetos y colecciones
titulo	Traducción si existe; si no, el original; en su defecto, “Sin título” o “Untitled”
url, imagenAltaRes	imagen_url (original en Wikimedia)
localImage	imagen_local
thumbnail	thumbnail_local, luego thumb_url, luego null
year / yearRaw	Año calculado a partir de fecha / texto original
coordinates	[lon, lat] de la base; si faltan, el centro del país; sin país, null
pais, region	País calculado por lib/geography.js y lugar de origen con el país
estilo_cultura, lugar_origen, fecha, autor, creditos	Columnas de la base, sin traducir
tipo_objeto, material_tecnica, dimensiones, otras_denominaciones, descripcionCompleta	Traducción si existe; si no, el original
descripcion	Resumen: “Cultura: … Material/Técnica: … Dimensiones: … Inventario: … Autor: …”
url_objeto / urlMuseo, commonsTitle, commonsPageUrl	Ficha del museo y página del archivo en Commons

Cálculo del año
La función CAST_YEAR_NATIVO convierte el texto de fecha en un año para los filtros. Los siglos en números romanos (“siglo XV”) o en alemán (“15. Jh.”) se convierten a la mitad del siglo (1450), y los rangos de años a su punto medio. Textos como “sin fecha” o “s/f”, los años mayores a 2026 y las fechas antes de Cristo devuelven un valor vacío (ver Observaciones).

País y coordenadas
lib/geography.js determina el país sin distinguir acentos ni mayúsculas y solo con palabras completas. Primero busca un país escrito en el lugar de origen (“Mexico, Campeche”); después, una región o sitio conocido (Guerrero → México, Nazca → Perú); y por último, la cultura (Calima → Colombia, Moche → Perú). Si nada coincide, devuelve Desconocido sin coordenadas.
Reconoce 13 países: Perú, Colombia, Ecuador, Bolivia, Brasil, Costa Rica, Guatemala, Honduras, Belice, El Salvador, Nicaragua, Panamá y México. Las coordenadas de respaldo corresponden al centro de cada país.

Proxy de imágenes
/api/proxy consulta primero su memoria interna, que conserva una URL 24 h si funcionó y 10 min si falló. Si no la tiene, corrige la doble codificación de la URL (por ejemplo, %25C3%25BC → %C3%BC) y la descarga, con hasta 2 reintentos ante un error 429. Si la descarga falla, solicita a la API de Commons la URL real del archivo y la intenta de nuevo; si todo falla, devuelve un SVG con el texto “Imagen no disponible”. El encabezado X-Image-Source indica el origen de la imagen, y el navegador la conserva 24 h.
Configuración y comandos
La configuración reside en el archivo .env del backend, y los comandos se ejecutan desde esa carpeta. El código requiere Node 18 o superior, ya que utiliza el fetch incorporado.

Conexión a la base
config/db.js carga el .env con ruta absoluta, de modo que los scripts encuentran la configuración aunque se ejecuten con node scripts/.... Crea un grupo de conexiones (Pool de pg) compartido por la API y los scripts.
Variable	Uso
DB_HOST, DB_PORT	Servidor y puerto (por defecto 5432)
DB_USER, DB_PASSWORD, DB_NAME	Credenciales y nombre de la base
DB_SSL	true activa la conexión cifrada para Supabase; cualquier otro valor la desactiva
LIBRETRANSLATE_URL, LIBRETRANSLATE_API_KEY	Traductor, solo para translate-objects.js
La sincronización se conecta directamente a PostgreSQL con estas credenciales y no con la anon key de Supabase, que las políticas RLS bloquearían.

Secuencia de actualización
# Esquema
node scripts/migrate-colecciones.js        # o npm run migrate-colecciones
node scripts/migrate-translations.js

# Registro de colecciones (en Supabase o con psql)
#   scripts/seed-coleccion-bern.sql
#   scripts/seed-colecciones-birmingham-cleveland.sql
#   scripts/seed-colecciones-metalwork-lacma-met.sql

# Prueba sin escritura
node scripts/sync-all.js --dry-run --limit 20

# Sincronización de todas las colecciones o de una sola
node scripts/sync-all.js
node scripts/sync-commons.js --category "Category:Mayan art in the Cleveland Museum of Art"

# Auditoría y traducción
npm run audit-cultures
node scripts/translate-objects.js --dry-run
node scripts/translate-objects.js --target en

# API
npm start          # npm run dev en Desarrollo

Comandos de package.json
Comando	Ejecuta
npm start / npm run dev	app.js (con nodemon en desarrollo)
npm test	Pruebas de la carpeta test (node --test)
npm run migrate-colecciones	scripts/migrate-colecciones.js
npm run sync-commons	scripts/sync-commons.js
npm run audit-cultures	scripts/audit-cultures.js
sync-all, migrate-translations y translate-objects carecen de comando npm y se ejecutan con node scripts/....
Observaciones y hallazgos
Contiene 4 errores que afectan el funcionamiento, 5 diferencias entre el código y la documentación previa, y un conjunto de mejoras recomendadas. Ninguno de estos puntos tiene corrección aplicada.
Diferencias con la documentación
Documentación	Código
La navegación nunca consulta Wikimedia en vivo	/api/proxy y /api/check-urls sí lo hacen desde el backend
No se sobrescriben metadatos curados (docs/SYNC-COLECCIONES.md, regla 3)	Al actualizar, fecha, tipo_objeto, material_tecnica, dimensiones y url_objeto se reemplazan con el valor de la fuente, por lo que una corrección manual de esos campos se pierde en la siguiente sincronización
Una fila marcada wikidata refresca su cultura y su lugar, que pueden limpiarse	La cultura y el lugar existentes nunca cambian y solo se llenan si están vacíos; las columnas *_source no se consultan al actualizar, y existe un tercer valor no documentado: commons
La expresión del inventario incluye un guion después de Inv.Nr.	Al código le falta el guion y no coincide con títulos como Inv.Nr.-2025.292; funciona gracias a la búsqueda de respaldo, que admite como máximo tres segmentos
docs/SYNC-COLECCIONES.md indica usar la rama feat/commons-sync-collections y $DATABASE_URL	El código ya está en main y config/db.js usa las variables DB_*; el documento solo cubre 2 de las 7 colecciones

API
•	/api/check-urls está abierta a cualquier usuario, lanza hasta 681 peticiones a Wikimedia (15 simultáneas) y su límite fijo de 681 excluye piezas de las colecciones nuevas.
•	/objects/anio, /objects/desconocidos y /objects/buscar omiten coleccion_nombre, descripcionCompleta y commonsTitle, no filtran por colección y cargan todas las piezas antes de filtrar.
•	/api/wiki/:title busca por inventario, que ahora solo es único dentro de cada colección, y puede devolver una pieza de otra colección.
•	La imagen de reemplazo muestra “Museo Rietberg” en todas las colecciones.
•	La memoria del proxy carece de límite de tamaño.
•	El puerto 3000 es fijo (no lee PORT) y CORS acepta cualquier origen; en producción conviene limitarlo al dominio del frontend.

Configuración
•	Con DB_SSL=true la conexión va cifrada, pero no verifica el certificado (rejectUnauthorized: false); lo recomendable es usar el certificado de Supabase.
•	package.json no declara la versión mínima de Node (18) y el proyecto conserva el nombre genérico mi-app.

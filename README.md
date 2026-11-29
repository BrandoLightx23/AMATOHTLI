# AMATOHTLI Frontend

### La cara visible del museo digital

Sitio web para explorar más de mil piezas de arte precolombino de siete museos: buscarlas, ubicarlas en un mapa, verlas en una línea de tiempo y jugar con ellas.

Ver la aplicación en línea: https://amatohtli-frontend-opal.vercel.app/

React · Vite · Three.js · conectado al catálogo real del backend

---

## En palabras simples

Si el backend es la trastienda del museo, este proyecto es la sala de exhibición: lo que ve y toca el público.

Las piezas no están escritas dentro del sitio. Cada vez que alguien entra, el frontend le pide al backend el catálogo (más de 1000 piezas con foto, cultura, lugar, fecha y material) y lo dibuja en pantalla. Por eso las fichas, los filtros, el mapa, la línea de tiempo y los juegos usan **datos reales** y no ejemplos.

Para un programador, la idea es esta:

```text
Navegador  ->  Frontend (React + Vite)  ->  /api  ->  Backend (Express)  ->  PostgreSQL
```

El backend vive en otro repositorio: `BrandoLightx23/AMATOHTLI_BACKEND`.

---

## Qué puedes hacer en el sitio

| Sección | Lo que encuentras |
|---|---|
| Inicio | La portada del museo y los números clave de la colección. |
| Colección | El catálogo completo (1064 piezas). Puedes elegir una colección, buscar por texto, filtrar por cultura, material y región, y guardar tus favoritas. |
| Línea temporal | Las piezas organizadas por época, con gráfico de barras, zoom y un botón de "Contexto histórico" en cada periodo. |
| Mapa | Un atlas de América con marcadores, regiones para explorar, zoom y vista 2D o relieve 3D. |
| Juegos | Cinco juegos para aprender jugando con las piezas reales. |
| Acerca de | La historia del proyecto, una nota sobre procedencia y los créditos. |

### Las colecciones disponibles

| Colección | Piezas |
|---|---|
| Rietberg | 681 |
| Metropolitan | 255 |
| Cleveland · Maya | 47 |
| LACMA | 33 |
| Cleveland · Metalurgia | 27 |
| Birmingham | 12 |
| Bern | 9 |
| **Total** | **1064** |

Las piezas vienen de 10 países y suman 149 atribuciones culturales registradas. Estas cifras son las que muestra el sitio hoy y cambian si el backend sincroniza datos nuevos.

---

## Los juegos

Los cinco juegos usan las imágenes y los datos del catálogo. Las puntuaciones son de la sesión actual y **no se envían al backend**.

| Juego | Cómo se juega | Puntos |
|---|---|---|
| **Memorama** | Encuentra las parejas. Elige 6, 10 o 15 parejas. Hay temporizador y contador de movimientos. | 150 por pareja, menos 20 por cada fallo, más un bono al completar. |
| **Une la pieza** | Tres rondas de 4, 6 u 8 piezas. Relaciona cada imagen con su nombre, tocando primero la imagen o primero el nombre. No se repiten nombres dentro de una ronda. | 100 por conexión, menos 25 por cada fallo. |
| **Museo Match** | Tablero de 8 × 8 con seis imágenes. Intercambia piezas vecinas y alinea tres iguales. Tres modos: 60 segundos, 25 intercambios válidos o práctica sin límite. | 20 por cada ficha eliminada. |
| **Adivina la cultura** | Diez piezas distintas, cuatro respuestas por pregunta, con corrección y resultado final. | Según aciertos. |
| **¿De dónde es?** | Igual que el anterior, pero adivinando el lugar de origen. | Según aciertos. |

### Detalles de Museo Match

- Un intercambio que no forma combinación se deshace solo.
- Las combinaciones en cadena (cascadas) se resuelven automáticamente.
- Si el tablero se queda sin movimientos posibles, se reorganiza.
- Se puede jugar con teclado: flechas para moverte y Enter o espacio para seleccionar.

### Lo que comparten todos los juegos

- Si una imagen no carga, muestran un respaldo en lugar de romperse.
- El botón de inicio queda deshabilitado si faltan datos.
- Los temporizadores y las acciones pendientes se cancelan al reiniciar o salir.
- Los juegos de adivinanza excluyen las piezas con metadatos desconocidos.
- Cambiar de idioma inicia una partida nueva en ese idioma.
- Se cargan solo cuando se abren (carga diferida), para que el sitio arranque más rápido.

---

## Idiomas

La interfaz (menús, botones, mensajes) está en **español e inglés**, con textos en la carpeta `i18n/`.

Los datos de las piezas (título, descripción, material) dependen de las traducciones que tenga el backend. Si una pieza no tiene traducción al inglés, se muestra en su idioma original.

---

## Cómo ejecutarlo

### Qué necesitas

- Node.js instalado.
- El backend corriendo, en el puerto 3000 o 3001. Sin él, el sitio abre pero no puede mostrar piezas.

### Pasos

```powershell
npm ci          # instala lo necesario (solo la primera vez)
npm run dev     # arranca el frontend
```

Vite sirve el frontend en `http://localhost:5173` y reenvía las peticiones de `/api` al backend. El archivo `.env.local` indica a qué puerto del backend se conecta: en esta copia es el 3001, y por defecto el 3000.

Para arrancar frontend y backend a la vez, ejecuta `npm run dev` desde la carpeta superior.

### Versión final

```powershell
npm run build     # genera la carpeta dist
npm run preview   # prueba la compilación (mantiene la conexión a /api)
```

El backend también puede servir esa compilación desde su propio puerto.

---

## Estructura del proyecto

| Archivo o carpeta | Para qué sirve |
|---|---|
| `catalog.js` | Pide las piezas a `/api/objects` y las adapta para la interfaz. Usa las URLs de imágenes reales, los inventarios del catálogo y el idioma de la API. |
| `src.jsx` | Las seis vistas: Inicio, Colección, Línea de tiempo, Mapa, Juegos y Acerca de. |
| `games/` | Los cinco juegos, con carga diferida y piezas reales del catálogo. |
| `i18n/` | Textos de la interfaz en español e inglés. |
| `terrain.jsx` | Relieve 3D del mapa, con carga diferida y respaldo en 2D. |
| `public/images/` | Mapa base, portada ilustrativa y fuentes del diseño. Las tarjetas y fichas usan las imágenes del catálogo. |
| `qa/integration.cjs` | Comprueba la conexión real con el backend y los estados de error. |
| `qa/games.cjs` | Partidas completas en escritorio y móvil: puntuaciones, dificultades, modos, teclado, idiomas y errores de la API. |

---

## Pruebas

```powershell
npm run test:integration    # catálogo conectado y estados de error
npm run test:games:engine   # reglas y puntuaciones de los juegos
npm run test:games          # partidas completas en escritorio y móvil
```

Qué esperar de cada una:

- Las pruebas de integración necesitan el backend activo.
- Las pruebas visuales antiguas que esperan diez piezas corresponden al prototipo anterior. Para el catálogo actual usa `test:integration`.

---


## Créditos

- Colecciones: Museum Rietberg (Zúrich), Metropolitan Museum of Art, Cleveland Museum of Art, Los Angeles County Museum of Art, Birmingham Museum of Art e Historisches Museum Bern, a través de sus catálogos.
- Recursos de referencia: Wikimedia Commons y Wikidata.
- Imagen de portada generada con IA.

*Arte. Territorio. Memoria.*

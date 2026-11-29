# AMATOHTLI frontend

React + Vite + Three.js, conectado al catálogo PostgreSQL del backend. Arranca el backend (puerto 3000 o 3001) y este frontend en paralelo.

```powershell
npm ci
npm run dev
```

Vite sirve el frontend en `http://localhost:5173` y reenvía `/api` al backend configurado en `.env.local` (puerto 3001 en esta copia; 3000 por defecto). El backend debe estar activo; también puedes ejecutar `npm run dev` desde la carpeta superior para arrancar ambos.

- `catalog.js`: carga y adapta todas las piezas de `/api/objects`. Usa URLs de imágenes reales, inventarios del catálogo e idioma de la API.
- `src.jsx`: vistas Inicio, Colección, Línea de tiempo, Mapa, Juegos y Acerca de.
- `games/`: cinco juegos adaptados del frontend aportado, con carga diferida y piezas reales del catálogo.
- `i18n/`: textos de interfaz ES/EN. Los campos del catálogo dependen de las traducciones disponibles en el backend.
- `terrain.jsx`: relieve interpretativo con carga diferida y respaldo 2D.
- `public/images/`: mapa, portada ilustrativa y fuentes del diseño. Las tarjetas y fichas utilizan las imágenes del catálogo.
- `qa/integration.cjs`: comprobación de la conexión real y los estados de error.
- `qa/games.cjs`: partidas completas en escritorio y móvil, puntuaciones, dificultades, modos, teclado, idiomas y errores de la API.

`npm run build` genera `dist`. El backend también sirve esa compilación desde su propio puerto. `npm run preview` conserva el proxy de `/api`.

El HTML autónomo del prototipo anterior no contiene la integración: usa el proyecto servido por HTTP para consultar los datos reales. Las pruebas visuales antiguas que esperan diez piezas corresponden al prototipo; `test:integration` valida el catálogo conectado actual.

## Juegos

Abre `http://localhost:5173/#juegos`.

- **Memorama:** 6, 10 o 15 parejas; temporizador, movimientos, 150 puntos por pareja, penalización de 20 por fallo y bono al completar.
- **Une la pieza:** tres rondas de 4, 6 u 8 piezas. Selección por imagen o por nombre, 100 puntos por conexión y penalización de 25 por fallo. Se evitan nombres duplicados en una ronda.
- **Museo Match:** tablero de 8 × 8 con seis imágenes; 60 segundos, 25 intercambios válidos o práctica sin límite. Se deshacen los intercambios sin combinación, se resuelven cascadas y se reorganiza un tablero sin movimientos. Cada ficha eliminada suma 20 puntos. Flechas para navegar y Enter o espacio para seleccionar.
- **Adivina la cultura** y **¿De dónde es?:** diez piezas distintas con cuatro respuestas por pregunta, corrección y resultado final. Se excluyen los metadatos desconocidos.

Todos los juegos usan las imágenes y metadatos de la API, muestran un respaldo si falla una imagen y deshabilitan el inicio cuando faltan datos. Los temporizadores y las acciones pendientes se cancelan al reiniciar o salir; cambiar de idioma inicia una partida nueva en ese idioma. Las puntuaciones corresponden a la sesión y no se envían al backend.

```powershell
npm run test:games:engine
npm run test:games
npm run test:i18n
```

El motor se verifica sin navegador; la prueba funcional requiere Chrome, Edge o Chromium de Playwright. También admite `BROWSER_PATH` y `FRONTEND_URL`.

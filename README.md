# AMATOHTLI

### Un continente. Infinitas memorias.

Un museo digital para explorar el arte de las culturas originarias de América a partir de colecciones reales de museos.

**Ver la aplicación en línea: https://amatohtli-frontend-opal.vercel.app/**

1064 piezas · 7 colecciones · Mapa interactivo · Línea temporal · 5 juegos

---

## Qué es AMATOHTLI

Imagina recorrer un museo que reúne piezas de varios museos del mundo: textiles andinos, figuras de cerámica, objetos de metalurgia, vasijas y mucho más. Puedes buscarlas, ubicarlas en el mapa, ver en qué época se hicieron y hasta ponerte a prueba jugando, todo desde tu celular o tu computadora.

AMATOHTLI parte de la Colección Anne-Marie y Caspar Reinhart del Museum Rietberg (Zúrich) y la combina con piezas de otras colecciones, para que cualquier persona, sin importar su edad o si sabe de arte, pueda explorar y hacerse preguntas.

> Mirar de cerca. Conectar más lejos.

---

## Las colecciones

Todas las piezas están en un solo catálogo y puedes verlas juntas o elegir una colección:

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

Las piezas vienen de **10 países** y suman **149 atribuciones culturales** registradas.

---

## Qué puedes hacer aquí

| Sección | Lo que encuentras |
|---|---|
| Inicio | La portada del museo y los números clave de la colección. |
| Colección | El catálogo completo con foto, procedencia, fecha y material. Puedes elegir una colección, buscar por texto, filtrar por cultura, material o región, y guardar tus piezas favoritas. |
| Línea temporal | Las piezas organizadas por época, con un gráfico de barras, zoom y un botón de "Contexto histórico" en cada periodo. |
| Mapa | Un atlas de América con marcadores, regiones para explorar, zoom y vista 2D o 3D. |
| Juegos | Cinco juegos para aprender jugando con las piezas reales (detalle abajo). |
| Acerca de | La historia del proyecto, una nota sobre procedencia y los créditos. |

---

## Los juegos

| Juego | De qué trata |
|---|---|
| Memorama | Memoria visual. Encuentra las parejas de piezas jugando con 6, 10 o 15 parejas (3 dificultades). |
| Une la pieza | Asociación. Relaciona cada imagen con su nombre en el catálogo y completa tres rondas. |
| Museo Match | Combinaciones. Intercambia piezas vecinas y alinea tres iguales, contra reloj, con movimientos limitados o sin límite. |
| Dos juegos de observación | Responde 10 preguntas mirando con atención las piezas. |

---

## La línea temporal

Las 1064 piezas se reparten en bloques de tiempo:

| Bloque | Piezas |
|---|---|
| Antes de 100 d.C. | 0 |
| 100–500 d.C. | 207 |
| 500–1000 d.C. | 204 |
| 1000–1300 d.C. | 147 |
| 1300–1600 d.C. | 77 |
| Sin fecha confirmada | 429 |

Más de un tercio de las piezas no tiene una fecha confirmada. Eso también es parte de la historia: reconocer lo que todavía no sabemos.

---

## Un recorrido de 60 segundos

1. Entra a **Colección** y toca el botón de una colección (por ejemplo, "Cleveland · Maya").
2. Escribe una palabra en el buscador, como `tejido`, o elige una cultura en el filtro.
3. Guarda con el marcador las piezas que más te gusten.
4. Ve a **Línea temporal** y abre "Contexto histórico" en un periodo.
5. Pasa a **Mapa**, cambia entre 2D y 3D y toca un marcador.
6. Cierra en **Juegos** y prueba un Memorama.

---

## Sobre los datos

- Las fichas e imágenes provienen de los catálogos de los museos, con referencias al museo de origen y a Wikimedia Commons.
- Una atribución cultural o estilística no demuestra el lugar donde se encontró una pieza. No todas las piezas tienen procedencia arqueológica confirmada.
- Las ubicaciones del mapa son aproximadas, no sitios de hallazgo.
- La imagen de portada es una ilustración generada con inteligencia artificial.
- Es un proyecto independiente, sin afiliación oficial con el Museum Rietberg.

---

## Cómo abrirlo

### Opción fácil

Entra a https://amatohtli-frontend-opal.vercel.app/ desde cualquier navegador moderno, en celular o computadora. No necesitas instalar nada.

### Opción con el proyecto completo

Necesitas [Node.js](https://nodejs.org) (versión 20.19 o superior, o 22.12 o superior). En una terminal, dentro de la carpeta del proyecto:

```bash
npm ci          # instala lo necesario (solo la primera vez)
npm run dev     # abre el sitio; copia la dirección que aparece en tu navegador
```

Para generar la versión final de publicación: `npm run build`.

---

## Para el equipo técnico

Basado en React, Vite y Three.js (relieve 3D del mapa), con iconos Lucide. Publicado en Vercel.

- Los textos de la interfaz viven en `translations.js` (español e inglés).
- Las pantallas y el estado están en `src.jsx`, y el relieve 3D en `terrain.jsx`.
- Los estilos están en `style.css` y `responsive.css`.

---

## Pendientes por revisar

Detalles que se notan en la versión publicada y conviene corregir:

- **Acento faltante:** el menú dice "Linea temporal" sin acento. Debe ser "Línea temporal".
- **Pieza en el bloque equivocado:** una figura fechada en "700 a. C. – 100 d. C." aparece dentro de 100–500 d.C., mientras "Antes de 100 d.C." muestra 0 piezas.
- **Títulos mezclados o repetidos:** hay fichas como "Tissues con muestras de animales" (mezcla idiomas) y "Tejido tejido con dos figuras" (palabra repetida).
- **Región "Región sin registrar":** aparece en el mapa como si fuera una región más. Quizás convenga presentarla distinto o explicarla.
- **Mapa:** el texto "Toca un punto para explorar" queda tapado por los botones de zoom.
- **Acerca de:** la sección se ve muy desvaída (bajo contraste) y cuesta leerla.
- **Fecha histórica en traducciones:** el texto del siglo VII dice que Tikal derrotó a Calakmul en 732 d.C.; suele fecharse en 695 d.C.
- **Idioma:** el diccionario de textos ya incluye inglés; falta confirmar que esté activo en el selector.

---

## Créditos

- Colecciones: Museum Rietberg (Zúrich), Metropolitan, Cleveland, LACMA, Birmingham y Bern, según sus catálogos.
- Recursos de referencia: Wikimedia Commons.
- Tipografías y diseño visual: sistema propio del proyecto.
- Imagen de portada generada con IA.

*Arte. Territorio. Memoria.*

# Nave 33 — Sitio web

Landing de una sola página para **Nave 33**, productora y estudio de grabación
(podcast, reels y formatos de contenido). El sitio está construido como una
experiencia con scroll: cada sección activa una animación propia —cohete
cinético, galería 3D, carrusel de fases, fondos con shaders— sin frameworks
de por medio.

## Tecnología

- HTML, CSS y JavaScript (sin build, sin dependencias de empaquetado)
- [Three.js](https://threejs.org/) para los fondos WebGL (hero y CTA final)
- Canvas 2D para el campo de estrellas y la estela del cohete
- Tipografías Space Grotesk / Space Mono (Google Fonts)

Todo el movimiento respeta `prefers-reduced-motion`: con la preferencia
activada las secciones muestran su estado final estático.

## Estructura

```
.
├── index.html          Documento principal (todas las secciones)
├── styles.css          Sistema visual y maquetación
├── main.js             Interacciones base y narrativa con scroll
├── hero.js             Cohete y shader del hero
├── hills.js            Shader de colinas del CTA final
├── cta-rocket.js       Entrada del cohete + estela de humo
├── gallery.js          Galería 3D de trabajos
├── process.js          Carrusel horizontal de fases
├── services-tilt.js    Rejilla de servicios con inclinación al scroll
├── cosmic.js           Fondo "amanecer espacial" de la narrativa
└── assets/             Logotipo e imágenes del cohete
```

## Desarrollo local

No hace falta compilar nada. Basta con servir la carpeta con cualquier
servidor estático, por ejemplo:

```bash
# Python
python3 -m http.server 8000

# o con Node
npx serve .
```

Y abrir `http://localhost:8000`.

## Despliegue

Al ser un sitio estático puede publicarse en GitHub Pages, Netlify, Vercel o
cualquier hosting de archivos. Para GitHub Pages: *Settings → Pages → Deploy
from a branch → `main` / root*.

## Pendiente

- Sustituir las tarjetas de la galería por fotografías reales del portafolio.

## Licencia

MIT — ver [`LICENSE`](./LICENSE).

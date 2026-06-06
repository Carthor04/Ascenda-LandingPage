# Ascenda — Landing Page

Página de aterrizaje (landing page) interactiva, responsiva y de alta fidelidad para **Ascenda** (soluciones de software y nube). 

Presenta un diseño cinematográfico con un tema cósmico oscuro, animaciones fluidas con GSAP y fondos dinámicos basados en WebGL. El sitio está diseñado como una SPA nativa autocontenida (HTML/CSS/JS) sin necesidad de compilación para producción inmediata, e incluye además componentes portados a React con estructura de **shadcn/ui** y **Tailwind CSS** para una futura migración.

---

## Estructura del Proyecto

- `index.html` — Todo el sitio nativo (CSS, HTML y Javascript inline con WebGL y GSAP).
- `assets/` — Recursos visuales y logotipos del sitio.
- `components/ui/` — Componentes listos para importar en entornos React (con soporte para TypeScript, Tailwind y framer-motion):
  - `hero-button-expendable.tsx` — Botón de llamado a la acción elástico que se expande a pantalla completa.
  - `interactive-neural-vortex-background.tsx` — Fondo WebGL interactivo en forma de vórtice neural que responde al cursor y scroll.
  - `ai-loader.tsx` — Pantalla de carga animada (preloader) con órbita brillante.
  - `globals.css` — Configuración del tema y variables personalizadas de Tailwind.
- `demo.tsx` — Vista previa de los componentes de React para pruebas locales.

---

## Cómo Servir en Local

Dado que el sitio utiliza WebGL para renderizar los shaders de fondo y animaciones interactivas, se recomienda levantarlo usando un servidor web local para evitar problemas de CORS con recursos y scripts:

```bash
# Opción 1: Python (incluido en la mayoría de sistemas)
python -m http.server 8000

# Opción 2: Node.js (npx)
npx http-server . -p 8000
```

Luego abre [http://localhost:8000](http://localhost:8000) en tu navegador.

---

## Secciones y Animaciones

1. **Splash Screen (Preloader)**: Pantalla de carga inicial basada en el diseño de `ai-loader.tsx`. Muestra un texto en secuencia y una órbita brillante con sombras de profundidad WebGL que se desvanece tras 3 segundos y habilita el scroll de forma fluida.
2. **Hero (Cabecera)**: Cabecera con shader de nubes cósmicas WebGL, fondo estrellado parpadeante y efecto de estelas de luz.
3. **Soluciones**: Galería cilíndrica 3D interactiva que rota automáticamente y permite navegación por arrastre (*drag & swipe*) con inercia, adaptando opacidad y escala según la proximidad tridimensional.
4. **Enfoque (Metodología)**: Curvas SVG dinámicas inspiradas en trazos fluidos que se dibujan al hacer scroll, revelando secuencialmente cada hito de desarrollo.
5. **Innovación (Cinemática)**: Secuencia cinematográfica fijada a la pantalla (*scroll pinning*) con GSAP y ScrollTrigger que despliega un mockup móvil físico interactivo con efecto de inclinación 3D (*parallax tilt*) e indicadores de métricas acumulativas.
6. **Contacto (Formulario y Modal)**: Fondo interactivo de **Vórtice Neural** WebGL sensible al cursor y al scroll. Contiene un botón CTA elástico que se expande a pantalla completa con efecto morphing para mostrar el formulario (con validación de campos, spinner de carga interactivo y pantalla de éxito).
7. **Footer (Pie de página)**.

---

## Dependencias Externas (Cargadas vía CDN en index.html)

- **Google Fonts**: Fuentes de visualización *Space Grotesk* y *Space Mono*.
- **GSAP 3.12.5** & **ScrollTrigger**: Biblioteca de animación de alto rendimiento para el scroll cinematográfico y las interacciones elásticas de los modales.

/* ============================================================
   Nave 33 — Servicios: rejilla con inclinación al scroll
   Cada recuadro entra desde abajo inclinado hacia adelante,
   se asienta enfocado al centro del viewport y se inclina
   hacia atrás al salir. Los recuadros L entran desde la
   izquierda; los R desde la derecha.
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var grid   = document.getElementById('svcTilt');
  if (!grid) return;

  var tiles = Array.prototype.slice.call(grid.querySelectorAll('.tilt'));
  if (!tiles.length || reduce) return;

  /* ---- parámetros de la inclinación ---- */
  var MAX_TILT = 70;   /* grados de rotateX en entrada/salida */
  var MAX_BLUR = 8;    /* desenfoque (px) en entrada/salida   */

  /* ---- solver de curva cúbica de Bézier ---- */
  function bezier(x1, y1, x2, y2) {
    function A(a, b) { return 1 - 3 * b + 3 * a; }
    function B(a, b) { return 3 * b - 6 * a; }
    function C(a)    { return 3 * a; }
    function calc(t, a, b) { return ((A(a, b) * t + B(a, b)) * t + C(a)) * t; }
    function slope(t, a, b) { return 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a); }
    function solveX(x) {
      var t = x;
      for (var i = 0; i < 6; i++) {
        var xs = calc(t, x1, x2) - x;
        var d = slope(t, x1, x2);
        if (Math.abs(xs) < 1e-5) return t;
        if (Math.abs(d) < 1e-6) break;
        t -= xs / d;
      }
      /* fallback bisección */
      var lo = 0, hi = 1; t = x;
      while (lo < hi) {
        var cx = calc(t, x1, x2);
        if (Math.abs(cx - x) < 1e-5) return t;
        if (cx < x) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return t;
    }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      return calc(solveX(x), y1, y2);
    };
  }

  /* dos curvas: una para la entrada (→ foco) y otra para la salida */
  var easeIn  = bezier(0.22, 1, 0.36, 1);
  var easeOut = bezier(0, 0, 0.58, 1);

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* interpola [a, b, c] sobre p∈[0,1] con easeIn en [0,.5] y easeOut en [.5,1] */
  function seg(p, a, b, c) {
    if (p < 0.5) { return a + (b - a) * easeIn(p / 0.5); }
    return b + (c - b) * easeOut((p - 0.5) / 0.5);
  }

  /* ---- bucle de render ---- */
  var ticking = false;
  function update() {
    ticking = false;
    var vh = window.innerHeight;

    for (var i = 0; i < tiles.length; i++) {
      var fig = tiles[i];
      var box = fig.firstElementChild;          /* .tilt-box */
      var bg  = box.firstElementChild;          /* .tilt-bg  */
      var r   = fig.getBoundingClientRect();

      /* progreso del recuadro al cruzar el viewport:
         p=0 cuando su borde superior toca el fondo de la ventana,
         p=1 cuando su borde inferior toca el techo. */
      var p = clamp01((vh - r.top) / (vh + r.height));

      var sign = fig.getAttribute('data-side') === 'L' ? -1 : 1;

      var blur = seg(p, MAX_BLUR, 0, MAX_BLUR);
      var op   = seg(p, 0.12, 1, 0.12);
      var ty   = seg(p, 100, 0, -100);          /* %  */
      var tz   = seg(p, 300, 0, 300);           /* px */
      var rx   = seg(p, MAX_TILT, 0, -MAX_TILT); /* deg rotateX */
      var tx   = seg(p, sign * 40, 0, sign * 40); /* % */
      var rot  = seg(p, -sign * 5, 0, sign * 5);  /* deg rotateZ */
      var sk   = seg(p, sign * 20, 0, -sign * 20); /* deg skewX */
      var isy  = seg(p, 1.8, 1, 1.8);            /* scaleY del fondo (parallax) */

      box.style.filter = 'blur(' + blur.toFixed(2) + 'px)';
      box.style.opacity = op.toFixed(3);
      box.style.transform =
        'translateX(' + tx.toFixed(2) + '%) ' +
        'translateY(' + ty.toFixed(2) + '%) ' +
        'translateZ(' + tz.toFixed(1) + 'px) ' +
        'rotate(' + rot.toFixed(2) + 'deg) ' +
        'rotateX(' + rx.toFixed(2) + 'deg) ' +
        'skewX(' + sk.toFixed(2) + 'deg)';
      if (bg) bg.style.transform = 'scaleY(' + isy.toFixed(3) + ')';
    }
  }

  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
})();

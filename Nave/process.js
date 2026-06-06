/* ============================================================
   Nave 33 — Proceso: carrusel horizontal ligado al scroll
   La sección se fija y, al avanzar, cada fase entra desde la
   derecha y se apila sobre la anterior dejando un borde visible.
   Posición de reposo de la fase i: PEEK * i.
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scroll = document.getElementById('processScroll');
  var row    = document.getElementById('processRow');
  if (!scroll || !row) return;

  var cards = Array.prototype.slice.call(row.querySelectorAll('.pcard'));
  var dots  = Array.prototype.slice.call(scroll.querySelectorAll('.process-prog i'));
  var N = cards.length;
  if (!N || reduce) { if (dots[0]) dots[0].classList.add('on'); return; }

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  /* easeInOutCubic — entrada/salida suave para el deslizamiento */
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* parámetros responsivos: ancho de tarjeta + asomo (peek) */
  var stageW = 0, cardW = 0, PEEK = 64, TAIL = 0.10;

  function measure() {
    stageW = row.parentElement.clientWidth || scroll.clientWidth;
    var w = window.innerWidth;
    var pct = w <= 640 ? 0.9 : w <= 1024 ? 0.74 : 0.6;
    PEEK = w <= 640 ? 26 : w <= 1024 ? 46 : 64;
    cardW = stageW * pct;
    /* fija el ancho real (el CSS usa la var como fallback) */
    cards.forEach(function (c) { c.style.flexBasis = cardW + 'px'; });
  }

  var raf = 0;
  function update() {
    raf = 0;
    var scrollable = scroll.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return;
    var p = clamp01(-scroll.getBoundingClientRect().top / scrollable);
    /* reserva una cola de descanso al final para que la última fase respire */
    var pe = clamp01(p / (1 - TAIL));

    var active = 0;
    for (var i = 0; i < N; i++) {
      var card = cards[i];
      /* flexbox ya coloca la tarjeta i en x_local = i*cardW.
         Posición final en pantalla deseada = PEEK*i (apilado a la izq.),
         por lo que el transform de reposo es negativo:
            restX = PEEK*i - cardW*i  = -(cardW - PEEK)*i              */
      var restX = (PEEK - cardW) * i;
      if (i === 0) {
        card.style.transform = 'translateX(0px)';
      } else {
        var segStart = i / N;
        var segEnd   = (i + 1) / N;
        var t = ease(clamp01((pe - segStart) / (segEnd - segStart)));
        /* la fase parte fuera del escenario (a la derecha) y llega a restX */
        var startX = stageW;
        var x = startX + (restX - startX) * t;
        card.style.transform = 'translateX(' + x + 'px)';
        if (t > 0.45) active = i;
      }
    }

    cards.forEach(function (c, i) { c.classList.toggle('is-active', i === active); });
    dots.forEach(function (d, i) { d.classList.toggle('on', i === active); });
  }

  function onScroll() { if (!raf) raf = requestAnimationFrame(update); }

  measure();
  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measure(); update(); });
})();

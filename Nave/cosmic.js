/* ============================================================
   Nave 33 — Fondo "amanecer espacial" (canvas)
   Cielo azul que aclara hacia el horizonte, planeta negro en
   silueta con halo de amanecer y estrellas que ascienden en
   bucle continuo. La animación va por tiempo: no reacciona al
   scroll ni al ancho de la ventana, siempre visible mientras la
   sección está en pantalla. Los textos siguen su lógica aparte.
   ============================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('cosmicCanvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var W = 0, H = 0;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var stars = [];
  var NSTARS = 320;

  /* posiciones normalizadas (0..1) → independientes del tamaño */
  function seedStars() {
    stars = [];
    for (var i = 0; i < NSTARS; i++) {
      var tier = Math.random();
      stars.push({
        x: Math.random(),
        y: Math.random(),
        r: tier > 0.94 ? 1.6 : tier > 0.72 ? 1.1 : 0.7,   /* radio px */
        a: 0.35 + Math.random() * 0.65,                    /* brillo base */
        tw: Math.random() * Math.PI * 2,                   /* fase parpadeo */
        tws: 0.6 + Math.random() * 1.4,                    /* vel parpadeo */
        sp: 0.006 + Math.random() * 0.018                  /* vel ascenso (frac/seg) */
      });
    }
  }

  function resize() {
    var p = canvas.parentElement;
    W = p.clientWidth; H = p.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ---- cielo: amanecer espacial muy tenue (apenas un toque de azul) ---- */
  function paintSky() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0.00, '#05070b');   /* cenit casi negro */
    g.addColorStop(0.40, '#070b13');   /* azul nochísimo */
    g.addColorStop(0.64, '#0b1622');   /* azul muy oscuro */
    g.addColorStop(0.82, '#13283b');   /* azul tenue */
    g.addColorStop(0.92, '#1f3e58');   /* insinuación de amanecer */
    g.addColorStop(1.00, '#2c5677');   /* horizonte apenas azulado */
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  /* ---- planeta negro con halo de amanecer en el limbo ---- */
  function paintPlanet() {
    var cx = W * 0.5;
    var topY = H * 0.66;             /* dónde asoma el borde superior */
    var R = Math.max(W, H) * 1.25;   /* radio enorme → curva suave */
    var cy = topY + R;

    /* halo/atmósfera del amanecer justo sobre el limbo (muy sutil) */
    var glowY = topY;
    var gr = ctx.createRadialGradient(cx, glowY, 0, cx, glowY, W * 0.6);
    gr.addColorStop(0,   'rgba(120,165,205,0.22)');
    gr.addColorStop(0.4, 'rgba(90,140,185,0.10)');
    gr.addColorStop(1,   'rgba(90,140,185,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, glowY - W * 0.6, W, W * 1.2);

    /* cuerpo del planeta: NEGRO sólido */
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = '#000000';
    ctx.fill();

    /* fina línea de luz en el borde (rim light de amanecer) */
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    var rim = ctx.createRadialGradient(cx, cy, R - 6, cx, cy, R + 2);
    rim.addColorStop(0, 'rgba(150,190,225,0)');
    rim.addColorStop(1, 'rgba(165,200,230,0.5)');
    ctx.fillStyle = rim;
    ctx.fillRect(0, topY - 30, W, 80);
    ctx.restore();

    return topY;   /* las estrellas no se dibujan por debajo de aquí */
  }

  var last = 0, running = false, t0 = 0;

  function frame(now) {
    if (!running) return;
    if (!t0) t0 = now;
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    var T = (now - t0) / 1000;

    paintSky();

    /* estrellas (detrás del planeta) */
    var horizon = H * 0.66;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      if (!reduce) {
        s.y -= s.sp * dt;
        if (s.y < 0) { s.y += 1; s.x = Math.random(); }
      }
      var py = s.y * H;
      if (py > horizon) continue;              /* ocultas tras el planeta */
      var twk = reduce ? 1 : 0.55 + 0.45 * Math.sin(T * s.tws + s.tw);
      var alpha = s.a * twk * (1 - py / horizon * 0.35);  /* leve atenuación al bajar */
      ctx.beginPath();
      ctx.arc(s.x * W, py, s.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
      ctx.fill();
    }

    paintPlanet();

    if (reduce) { running = false; return; }   /* un solo frame estático */
    requestAnimationFrame(frame);
  }

  function play() { if (!running) { running = true; last = 0; requestAnimationFrame(frame); } }
  function stop() { running = false; }

  function init() {
    resize();
    seedStars();
    /* pinta un frame de inmediato (visible aun antes de animar) */
    running = true; last = 0; requestAnimationFrame(frame);

    window.addEventListener('resize', function () {
      resize();   /* solo reajusta tamaño; las estrellas usan coords normalizadas */
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) play(); else stop();
      }, { threshold: 0 }).observe(canvas.closest('.story') || canvas);
    }
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') init();
  else window.addEventListener('DOMContentLoaded', init, { once: true });
})();

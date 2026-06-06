/* ============================================================
   Nave 33 — CTA final: entrada ligada al scroll + estela de humo
   rocket-top.png desciende desde arriba al hacer scroll;
   un canvas de partículas dibuja el escape del motor detrás.
   ============================================================ */
(function () {
  'use strict';

  var reduce    = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var section   = document.getElementById('reservar');
  var rocketEl  = document.querySelector('.final-rocket');
  var rocketWrap= document.querySelector('.final-rocket-wrap');
  if (!section || !rocketEl || !rocketWrap) return;

  /* ---------- utilidades ---------- */
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function easeOut3(v) { return 1 - Math.pow(1 - v, 3); }

  /* ============================================================
     1. CANVAS DE HUMO
        Se inyecta como primer hijo del wrap, z-index 0 (detrás
        del glow y de la imagen del cohete).
     ============================================================ */
  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:absolute;left:50%;top:50%;z-index:0;pointer-events:none;';
  rocketWrap.insertBefore(canvas, rocketWrap.firstChild);
  var ctx = canvas.getContext('2d');

  var W = 0, H = 0;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var particles = [];

  function resize() {
    var rw = rocketEl.offsetWidth || 240;
    W = Math.round(rw * 3.6);
    H = Math.round(rw * 5.6);
    canvas.width  = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width   = W + 'px';
    canvas.style.height  = H + 'px';
    canvas.style.marginLeft = (-W / 2) + 'px';
    canvas.style.marginTop  = (-H / 2) + 'px';   /* centrado sobre el cohete */
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* --- spawner de partículas ---
     La llama verde del cohete está ARRIBA: el humo brota desde su
     base (~18 % de la altura, centrado) y SUBE detrás del fuego. */
  function spawn() {
    var rr = rocketEl.getBoundingClientRect();
    var cr = canvas.getBoundingClientRect();
    var rw = rr.width;
    var ox = rr.left + rw * 0.5  - cr.left;
    var oy = rr.top  + rr.height * 0.18 - cr.top;

    /* lote de 3 partículas por frame */
    for (var i = 0; i < 3; i++) {
      var speed = 34 + Math.random() * 48;
      /* dirección: casi recto HACIA ARRIBA, dispersión ±20° */
      var angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 0.7;
      particles.push({
        x:    ox + (Math.random() - 0.5) * rw * 0.16,
        y:    oy,
        vx:   Math.cos(angle) * speed,
        vy:   Math.sin(angle) * speed,        /* negativo → sube */
        life: 0,
        max:  1.6 + Math.random() * 1.4,      /* duración en segundos */
        r0:   rw * 0.038 + Math.random() * rw * 0.025,
        grow: rw * 0.22,
        delay: Math.random() * 0.08           /* offset visual de fade-in */
      });
    }
  }

  /* --- bucle de dibujo --- */
  var lastT = 0, animActive = false;

  function draw(now) {
    if (!animActive) return;
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
    lastT = now;

    ctx.clearRect(0, 0, W, H);

    /* spawn mientras la sección sea visible */
    var rect = section.getBoundingClientRect();
    var secVis = rect.top < window.innerHeight && rect.bottom > 0;
    if (secVis && particles.length < 130) spawn();

    for (var k = particles.length - 1; k >= 0; k--) {
      var p = particles[k];
      p.life += dt;
      var rawT = clamp01(p.life / p.max);
      if (rawT >= 1) { particles.splice(k, 1); continue; }

      /* física: el humo sube, se frena y se abre en penacho */
      p.x  += p.vx * dt;
      p.y  += p.vy * dt;
      p.vx += (Math.random() - 0.5) * 6 * dt;  /* turbulencia lateral */
      p.vx *= 0.97;
      p.vy *= 0.96;                              /* se frena al ascender */
      p.vy -= 7 * dt;                            /* flotabilidad continua */

      var t   = Math.max(0, rawT - p.delay);
      var r   = p.r0 + t * p.grow;
      /* opacidad: fade-in rápido, fade-out largo */
      var alp = Math.min(1, t / 0.12) * (1 - rawT) * 0.30;
      if (alp <= 0.005) continue;

      /* paleta: esmeralda (motor) → gris verdoso (humo disipado) */
      var cr2 = Math.round(54  + t * 100);   /* 54 → 154 */
      var cg  = Math.round(194 - t * 138);   /* 194 → 56  */
      var cb  = Math.round(94  - t * 58);    /* 94  → 36  */

      var g = ctx.createRadialGradient(p.x, p.y, r * 0.05, p.x, p.y, r);
      g.addColorStop(0,   'rgba(' + cr2 + ',' + cg + ',' + cb + ',' + (alp * 1.15).toFixed(3) + ')');
      g.addColorStop(0.45,'rgba(' + cr2 + ',' + cg + ',' + cb + ',' + alp.toFixed(3) + ')');
      g.addColorStop(1,   'rgba(' + cr2 + ',' + cg + ',' + cb + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, 6.2832);
      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  /* --- IntersectionObserver: pausa cuando no es visible --- */
  new IntersectionObserver(function (es) {
    var vis = es[0].isIntersecting;
    if (vis && !animActive) {
      animActive = true;
      resize();
      lastT = 0;
      requestAnimationFrame(draw);
    } else if (!vis) {
      animActive = false;
    }
  }, { threshold: 0 }).observe(section);

  window.addEventListener('resize', function () { if (animActive) resize(); });

  /* ============================================================
     2. ENTRADA SCROLL-DRIVEN
        La nave arranca 320 px por encima de su posición natural
        y desciende a 0 conforme el usuario llega a la sección.
        Al completarse, se devuelve la animación CSS de flotación.
     ============================================================ */
  if (reduce) return;

  var ENTRY_PX  = -320;
  var entryDone = false;

  /* desactivar animación float; colocar fuera de pantalla */
  rocketEl.style.animation = 'none';
  rocketEl.style.transform = 'translateY(' + ENTRY_PX + 'px)';

  function getProgress() {
    var r  = section.getBoundingClientRect();
    var vh = window.innerHeight;
    /* arranque: section.top = 90 % del viewport
       fin:      section.top = 20 % del viewport          */
    return clamp01((vh * 0.90 - r.top) / (vh * 0.70));
  }

  function onScroll() {
    if (entryDone) return;
    var prog = getProgress();
    var eased = easeOut3(prog);
    rocketEl.style.transform = 'translateY(' + (ENTRY_PX * (1 - eased)).toFixed(1) + 'px)';

    if (prog >= 1) {
      entryDone = true;
      /* transición suave al keyframe 0 % del float */
      rocketEl.style.transition = 'transform 0.75s cubic-bezier(0.22,1,0.36,1)';
      rocketEl.style.transform  = 'translateY(0) rotate(-1deg) scale(1)';
      setTimeout(function () {
        rocketEl.style.animation  = '';
        rocketEl.style.transform  = '';
        rocketEl.style.transition = '';
      }, 800);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); /* evaluar estado inicial (útil si se carga con scroll ya abajo) */
})();

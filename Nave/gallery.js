/* ============================================================
   Nave 33 — Galería 3D (galaxia de tarjetas)
   Tarjetas distribuidas en esfera (Fibonacci), siempre de cara
   a la cámara. Arrastra para orbitar · pellizco/botones para zoom
   · clic para abrir el detalle. Three.js (r150).
   Las tarjetas son marcadores listos para sustituir por fotos.
   ============================================================ */
(function () {
  'use strict';
  if (typeof THREE === 'undefined') return;

  var reduce     = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var container  = document.getElementById('gallery3d');
  var canvas     = document.getElementById('galaxyCanvas');
  if (!container || !canvas) return;

  /* modal refs */
  var gModal   = document.getElementById('gModal');
  var gImg     = document.getElementById('gModalImg');
  var gCat     = document.getElementById('gModalCat');
  var gTitle   = document.getElementById('gModalTitle');

  /* ---------- datos (placeholders; renómbralos / añade .img luego) ---------- */
  var CARDS = [
    { title: 'Señal Abierta',  cat: 'Podcast · 24 episodios' },
    { title: 'Campaña Aurora', cat: 'Reels · Marca' },
    { title: 'Voces de Marca', cat: 'Branded content' },
    { title: 'Tercer Turno',   cat: 'Serie documental' },
    { title: 'Órbita FM',      cat: 'Podcast · Piloto' },
    { title: 'Modo Avión',     cat: 'Spot · Marca' },
    { title: 'Frecuencia 33',  cat: 'Reels · Creador' },
    { title: 'Eco Profundo',   cat: 'Documental' },
    { title: 'Despegue',       cat: 'Branded content' },
    { title: 'Contraluz',      cat: 'Videoclip' },
    { title: 'Estática',       cat: 'Podcast · En producción' },
    { title: 'Apogeo',         cat: 'Campaña · Reels' },
    { title: 'Vuelo Nocturno', cat: 'Serie · En producción' },
    { title: 'Ingravidez',     cat: 'Spot' },
    { title: 'Telemetría',     cat: 'Branded content' }
  ];

  var renderer, scene, camera, group, starfield;
  var meshes = [];
  var raycaster = new THREE.Raycaster();
  var ndc = new THREE.Vector2();

  /* estado de cámara orbital */
  var azim = 0.5, polar = Math.PI * 0.46, dist = 32;
  var DMIN = 16, DMAX = 46;
  var hovered = null;
  var idleT = 0;
  var running = false, last = 0;

  /* ---------- textura placeholder de tarjeta ---------- */
  function drawCard(card, idx) {
    var W = 360, H = 480;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d');
    var izH = Math.round(H * 0.66);

    /* zona de imagen (rayada) */
    var g = x.createLinearGradient(0, 0, W, izH);
    g.addColorStop(0, '#121821'); g.addColorStop(1, '#0a0f15');
    x.fillStyle = g; x.fillRect(0, 0, W, izH);
    x.save(); x.beginPath(); x.rect(0, 0, W, izH); x.clip();
    x.strokeStyle = 'rgba(232,234,238,0.045)'; x.lineWidth = 2;
    for (var i = -izH; i < W; i += 13) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + izH, izH); x.stroke(); }
    x.strokeStyle = 'rgba(232,234,238,0.10)'; x.lineWidth = 1;
    x.beginPath();
    x.moveTo(W / 2, izH * 0.22); x.lineTo(W / 2, izH * 0.78);
    x.moveTo(W * 0.30, izH / 2); x.lineTo(W * 0.70, izH / 2);
    x.stroke();
    x.restore();

    /* índice marca de agua */
    x.fillStyle = 'rgba(54,194,94,0.10)';
    x.font = '700 88px "Space Grotesk", system-ui, sans-serif';
    x.fillText(('0' + (idx + 1)).slice(-2), 18, izH - 16);

    /* etiqueta de imagen pendiente */
    x.textAlign = 'center';
    x.fillStyle = 'rgba(145,153,164,0.92)';
    x.font = '400 13px "Space Mono", ui-monospace, monospace';
    x.fillText('FOTO · PORTAFOLIO', W / 2, izH / 2 - 3);
    x.fillStyle = 'rgba(145,153,164,0.5)';
    x.font = '400 11px "Space Mono", ui-monospace, monospace';
    x.fillText('PRÓXIMAMENTE', W / 2, izH / 2 + 19);
    x.textAlign = 'left';

    /* franja inferior */
    x.fillStyle = '#0e131a'; x.fillRect(0, izH, W, H - izH);
    x.fillStyle = 'rgba(232,234,238,0.10)'; x.fillRect(0, izH, W, 1);
    x.fillStyle = '#36c25e';
    x.font = '400 13px "Space Mono", ui-monospace, monospace';
    x.fillText(card.cat.toUpperCase(), 22, izH + 34);
    x.fillStyle = '#e8eaee';
    x.font = '600 29px "Space Grotesk", system-ui, sans-serif';
    x.fillText(card.title, 22, izH + 74);

    /* borde */
    x.strokeStyle = 'rgba(54,194,94,0.28)'; x.lineWidth = 2;
    x.strokeRect(1, 1, W - 2, H - 2);

    card._canvas = c;
    var t = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    if (renderer && renderer.capabilities.getMaxAnisotropy) {
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
    return t;
  }

  /* ---------- distribución Fibonacci en esfera ---------- */
  function fib(i, n) {
    var y = 1 - (i / (n - 1)) * 2;
    var rad = Math.sqrt(Math.max(0, 1 - y * y));
    var golden = Math.PI * (3 - Math.sqrt(5));
    var th = golden * i;
    return { x: Math.cos(th) * rad, y: y, z: Math.sin(th) * rad };
  }

  /* ---------- construcción de escena ---------- */
  function build() {
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    } catch (e) { return false; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
    group = new THREE.Group();
    scene.add(group);

    var N = CARDS.length;
    for (var i = 0; i < N; i++) {
      var tex = drawCard(CARDS[i], i);
      var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });
      var mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 4.4), mat);
      var p = fib(i, N);
      var layer = 11 + (i % 3) * 3.4;
      mesh.position.set(p.x * layer, p.y * layer, p.z * layer);
      mesh.userData = { card: CARDS[i], hover: 0 };
      group.add(mesh);
      meshes.push(mesh);
    }

    /* cáscara wireframe sutil (sensación de galaxia) */
    var shell = new THREE.Mesh(
      new THREE.SphereGeometry(20, 26, 26),
      new THREE.MeshBasicMaterial({ color: 0x36c25e, wireframe: true, transparent: true, opacity: 0.035 })
    );
    scene.add(shell);

    /* campo de estrellas de fondo */
    var SN = 1700, pos = new Float32Array(SN * 3);
    for (var s = 0; s < SN; s++) {
      var r = 60 + Math.random() * 130;
      var th = Math.random() * Math.PI * 2;
      var ph = Math.acos(2 * Math.random() - 1);
      pos[s * 3]     = r * Math.sin(ph) * Math.cos(th);
      pos[s * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      pos[s * 3 + 2] = r * Math.cos(ph);
    }
    var sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starfield = new THREE.Points(sg, new THREE.PointsMaterial({
      color: 0xcfd6e0, size: 0.55, sizeAttenuation: true, transparent: true, opacity: 0.85
    }));
    scene.add(starfield);

    resize();
    return true;
  }

  function resize() {
    if (!renderer) return;
    var w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function clampCam() {
    polar = Math.max(0.32, Math.min(Math.PI - 0.32, polar));
    dist  = Math.max(DMIN, Math.min(DMAX, dist));
  }
  function applyCam() {
    clampCam();
    camera.position.set(
      dist * Math.sin(polar) * Math.sin(azim),
      dist * Math.cos(polar),
      dist * Math.sin(polar) * Math.cos(azim)
    );
    camera.lookAt(0, 0, 0);
  }

  /* ---------- loop ---------- */
  function frame(now) {
    if (!running) return;
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;

    idleT += dt;
    if (!reduce && !dragging && pointers.size === 0 && !gModal.classList.contains('open') && idleT > 1.2) {
      azim += 0.05 * dt;   /* auto-órbita lenta tras inactividad */
    }
    applyCam();

    if (starfield && !reduce) starfield.rotation.y += 0.004 * dt;

    for (var i = 0; i < meshes.length; i++) {
      var m = meshes[i];
      m.lookAt(camera.position);
      var target = (m === hovered) ? 1 : 0;
      m.userData.hover += (target - m.userData.hover) * 0.18;
      var sc = 1 + m.userData.hover * 0.18;
      m.scale.set(sc, sc, sc);
    }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function play() { if (!running) { running = true; last = 0; requestAnimationFrame(frame); } }
  function stop() { running = false; }

  /* ---------- picking ---------- */
  function pick(cx, cy) {
    var r = canvas.getBoundingClientRect();
    ndc.x = ((cx - r.left) / r.width) * 2 - 1;
    ndc.y = -((cy - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    var hits = raycaster.intersectObjects(meshes, false);
    return hits.length ? hits[0].object : null;
  }

  /* ---------- interacción (pointer + pinch) ---------- */
  var pointers = new Map();
  var dragging = false, downX = 0, downY = 0, downT = 0, moved = 0, pinchPrev = 0;

  function pinchDist() {
    var a = []; pointers.forEach(function (v) { a.push(v); });
    if (a.length < 2) return 0;
    return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
  }

  canvas.addEventListener('pointerdown', function (e) {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    downX = e.clientX; downY = e.clientY; downT = performance.now(); moved = 0; idleT = 0;
    if (pointers.size === 2) pinchPrev = pinchDist();
    else dragging = true;
  });

  canvas.addEventListener('pointermove', function (e) {
    var prev = pointers.get(e.pointerId);
    if (prev) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 2) {
      var d = pinchDist();
      if (pinchPrev) { dist -= (d - pinchPrev) * 0.06; }
      pinchPrev = d; idleT = 0;
      return;
    }
    if (dragging && prev) {
      var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      azim -= dx * 0.005; polar -= dy * 0.005;
      moved += Math.abs(dx) + Math.abs(dy); idleT = 0;
    } else {
      hovered = pick(e.clientX, e.clientY);
      canvas.style.cursor = hovered ? 'pointer' : 'grab';
    }
  });

  function endPointer(e) {
    var wasTwo = pointers.size === 2;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchPrev = 0;
    if (pointers.size === 0) dragging = false;
    var dt = performance.now() - downT;
    if (!wasTwo && moved < 9 && dt < 450) {
      var hit = pick(e.clientX, e.clientY);
      if (hit) openModal(hit.userData.card);
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', function () { if (pointers.size === 0) { hovered = null; } });

  /* botones de zoom */
  container.querySelectorAll('.gz').forEach(function (b) {
    b.addEventListener('click', function () {
      dist += (b.getAttribute('data-z') === 'in' ? -4 : 4);
      idleT = 0;
    });
  });

  /* ---------- modal ---------- */
  function openModal(card) {
    if (card._canvas) gImg.src = card._canvas.toDataURL('image/png');
    gImg.alt = card.title;
    gCat.textContent = card.cat.toUpperCase();
    gTitle.textContent = card.title;
    gModal.classList.add('open');
    gModal.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    gModal.classList.remove('open');
    gModal.setAttribute('aria-hidden', 'true');
  }
  gModal.addEventListener('click', function (e) {
    if (e.target === gModal || e.target.closest('.g-close')) closeModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && gModal.classList.contains('open')) closeModal();
  });

  /* ---------- arranque ---------- */
  function start() {
    if (!build()) return;
    window.addEventListener('resize', resize);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) play(); else stop();
      }, { threshold: 0 }).observe(container);
    } else {
      play();
    }
  }

  /* esperar a las fuentes para que las texturas salgan nítidas */
  function boot() {
    if (document.fonts && document.fonts.ready) {
      Promise.race([
        document.fonts.ready,
        new Promise(function (r) { setTimeout(r, 1400); })
      ]).then(start);
    } else {
      start();
    }
  }
  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot, { once: true });
})();

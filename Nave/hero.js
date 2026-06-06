/* ============================================================
   Nave 33 — Hero cinético
   Fondo: shader aurora (Three.js) + estrellas en movimiento
   Cohete: entra desde la izquierda → centro → barrel roll →
           prueba social → giro hacia abajo (todo ligado al scroll)
   ============================================================ */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var hero    = document.querySelector('.hero');
  var stage   = document.getElementById('heroStage');
  var rocket  = document.getElementById('rocket');
  var layer   = document.getElementById('rocketLayer');
  var copy    = document.getElementById('heroCopy');
  var proof   = document.getElementById('heroProof');
  var shaderC = document.getElementById('shaderbg');
  var streakC = document.getElementById('streak');
  var smokeC  = document.getElementById('smoke');
  var anchor  = document.querySelector('.rocket-anchor');
  if (!hero || !stage) return;

  /* ---------- helpers ---------- */
  function clamp01(x){ return x < 0 ? 0 : (x > 1 ? 1 : x); }
  function easeOut(x){ return 1 - Math.pow(1 - x, 3); }
  function easeInOut(x){ return x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x+2,3)/2; }
  function easeIn(x){ return x*x*x; }
  function heroProgress(){
    var pin = hero.offsetHeight - window.innerHeight;
    if (pin <= 0) return 0;
    return clamp01(-hero.getBoundingClientRect().top / pin);
  }
  /* recorrido de la nave: bucle horario por toda la pantalla.
     offsets [t, xVW, yVH] respecto del centro de reposo (anchor) */
  var LOOP = [
    [0.00,   0,   0],   /* reposo: centro */
    [0.30,  30,  -2],   /* → derecha (flecha roja), arriba */
    [0.55,  20,  30],   /* baja por el lado derecho */
    [0.80,   2,  50],   /* abajo-centro */
    [1.00, -22,  46]    /* abajo-izquierda (hacia los botones) */
  ];
  function loopXY(r){
    for (var i = 0; i < LOOP.length - 1; i++){
      if (r <= LOOP[i+1][0]){
        var a = LOOP[i], b = LOOP[i+1];
        var seg = (r - a[0]) / (b[0] - a[0]);
        var e = seg*seg*(3 - 2*seg);              /* smoothstep */
        return [a[1] + (b[1]-a[1])*e, a[2] + (b[2]-a[2])*e];
      }
    }
    var L = LOOP[LOOP.length-1];
    return [L[1], L[2]];
  }

  /* ============================================================
     STAT COUNT-UP
     ============================================================ */
  var counted = false;
  function countStats(){
    if (counted) return; counted = true;
    document.querySelectorAll('#heroStats .num em').forEach(function (el) {
      var to = parseFloat(el.getAttribute('data-to'));
      var dec = el.getAttribute('data-dec') === '1';
      if (reduce){ el.textContent = dec ? to.toFixed(1) : to; return; }
      var dur = 1500, t0 = null;
      function step(t){
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / dur);
        var v = to * (1 - Math.pow(1 - p, 3));
        el.textContent = dec ? v.toFixed(1) : Math.round(v);
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = dec ? to.toFixed(1) : to;
      }
      requestAnimationFrame(step);
    });
  }

  /* ============================================================
     SHADER DE FONDO (aurora, retoneado a esmeralda / índigo)
     ============================================================ */
  var renderer, scene, camera, material, glOk = false;
  function initShader(){
    if (reduce && false) return;
    if (typeof THREE === 'undefined' || !shaderC) return;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: shaderC, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e){ return; }
    var DPR = Math.min(window.devicePixelRatio || 1, 1) * 0.7; /* render bajo + upscale: aurora suave */
    renderer.setPixelRatio(DPR);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    material = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        iTime: { value: 0 },
        iResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        uAngle: { value: 0 }
      },
      vertexShader: 'void main(){ gl_Position = vec4(position,1.0); }',
      fragmentShader: [
        'uniform float iTime;',
        'uniform vec2 iResolution;',
        'uniform float uAngle;',
        '#define NUM_OCTAVES 3',
        'float rand(vec2 n){ return fract(sin(dot(n, vec2(12.9898,4.1414)))*43758.5453); }',
        'float noise(vec2 p){ vec2 ip=floor(p); vec2 u=fract(p); u=u*u*(3.0-2.0*u);',
        '  float res=mix(mix(rand(ip),rand(ip+vec2(1.0,0.0)),u.x),mix(rand(ip+vec2(0.0,1.0)),rand(ip+vec2(1.0,1.0)),u.x),u.y); return res*res; }',
        'float fbm(vec2 x){ float v=0.0; float a=0.3; vec2 shift=vec2(100);',
        '  mat2 rot=mat2(cos(0.5),sin(0.5),-sin(0.5),cos(0.5));',
        '  for(int i=0;i<NUM_OCTAVES;++i){ v+=a*noise(x); x=rot*x*2.0+shift; a*=0.4; } return v; }',
        'void main(){',
        '  vec2 shake=vec2(sin(iTime*1.2)*0.004, cos(iTime*2.1)*0.004);',
        /* centrado en el cuadrante izquierdo (28% del ancho, 52% del alto) */
        '  vec2 center=vec2(iResolution.x*0.28, iResolution.y*0.52);',
        '  vec2 p=((gl_FragCoord.xy+shake*iResolution.xy)-center)/iResolution.y*mat2(7.2,0.0,0.0,7.2);',
        '  float ca=cos(uAngle), sa=sin(uAngle); p = mat2(ca,-sa,sa,ca)*p;',
        '  vec2 v; vec4 o=vec4(0.0);',
        '  float f=2.0+fbm(p+vec2(iTime*5.0,0.0))*0.5;',
        '  for(float i=0.0;i<28.0;i++){',
        '    v=p+cos(i*i+(iTime+p.x*0.08)*0.025+i*vec2(13.0,11.0))*3.5+vec2(sin(iTime*3.0+i)*0.003,cos(iTime*3.5-i)*0.003);',
        '    float tailNoise=fbm(v+vec2(iTime*0.5,i))*0.3*(1.0-(i/28.0));',
        /* paleta marca: verde esmeralda dominante + acentos índigo/teal */
        '    vec4 col=vec4(',
        '      0.10+0.18*sin(i*0.30+iTime*0.40),',
        '      0.34+0.42*cos(i*0.28+iTime*0.50),',
        '      0.26+0.40*sin(i*0.45+iTime*0.30),',
        '      1.0);',
        '    vec4 cc=col*exp(sin(i*i+iTime*0.8))/length(max(v,vec2(v.x*f*0.015,v.y*1.5)));',
        '    float thin=smoothstep(0.0,1.0,i/28.0)*0.55;',
        '    o+=cc*(1.0+tailNoise*0.8)*thin;',
        '  }',
        '  o=tanh(pow(o/100.0,vec4(1.6)));',
        '  float maskX = 1.0 - smoothstep(0.04, 0.72, gl_FragCoord.x / iResolution.x);',
        '  gl_FragColor=vec4(o.rgb*1.5*maskX, 1.0);',
        '}'
      ].join('\n')
    });
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2), material));
    glOk = true;
    onResize();
    if (reduce){ material.uniforms.iTime.value = 12.0; renderer.render(scene, camera); }
  }
  function onResize(){
    if (glOk){
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      material.uniforms.iResolution.value.set(window.innerWidth, window.innerHeight);
      if (reduce){ renderer.render(scene, camera); }
    }
    sizeStreak();
  }

  /* ============================================================
     ESTRELLAS EN MOVIMIENTO (sensación de velocidad)
     ============================================================ */
  var sctx, smctx, stars = [], smoke = [], sw = 0, sh = 0, sdpr = Math.min(window.devicePixelRatio || 1, 2);
  function sizeStreak(){
    if (!streakC) return;
    sw = window.innerWidth; sh = window.innerHeight;
    streakC.width = sw * sdpr; streakC.height = sh * sdpr;
    streakC.style.width = sw + 'px'; streakC.style.height = sh + 'px';
    sctx = streakC.getContext('2d'); sctx.setTransform(sdpr,0,0,sdpr,0,0);
    if (smokeC){
      smokeC.width = sw * sdpr; smokeC.height = sh * sdpr;
      smokeC.style.width = sw + 'px'; smokeC.style.height = sh + 'px';
      smctx = smokeC.getContext('2d'); smctx.setTransform(sdpr,0,0,sdpr,0,0);
    }
    var n = Math.min(170, Math.floor(sw * sh / 12000));
    stars = [];
    for (var i = 0; i < n; i++){
      stars.push({
        x: Math.random()*sw, y: Math.random()*sh,
        z: Math.random()*0.85 + 0.15,
        hue: Math.random() < 0.14 ? 'i' : (Math.random() < 0.2 ? 'e' : 'w')
      });
    }
  }
  function starColor(h, a){
    if (h === 'e') return 'rgba(54,194,94,'+a+')';
    if (h === 'i') return 'rgba(123,95,224,'+a+')';
    return 'rgba(232,234,238,'+a+')';
  }

  /* ============================================================
     CHOREOGRAFÍA
     ============================================================ */
  var entrance = 0;            /* 0→1 entrada por tiempo */
  var copyShown = false, proofShown = false;
  var lastScroll = window.scrollY, scrollVel = 0;
  window.addEventListener('scroll', function(){
    var y = window.scrollY; scrollVel = Math.min(1, Math.abs(y - lastScroll) / 60); lastScroll = y;
  }, { passive: true });

  var running = true, last = performance.now();

  function frame(now){
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var p = heroProgress();

    /* entrada por tiempo (se completa sola; si el usuario hace scroll, se fuerza) */
    if (!reduce){
      if (p > 0.012) entrance = 1;
      else entrance = Math.min(1, entrance + dt / 1.35);
    } else entrance = 1;

    var eIn = easeOut(clamp01((entrance - 0.05) / 0.95));

    /* ---- valores de coreografía (primero: el fondo y el humo se alinean al cohete) ---- */
    var tx = (1 - eIn) * -94;                             /* vw: entrada desde la izquierda */
    var rollP = easeInOut(clamp01(p / 0.62));             /* FASE A: bucle por toda la pantalla */
    var diveLin = clamp01((p - 0.62) / 0.38);
    var diveP = easeInOut(diveLin);                       /* FASE C: deslizamiento hacia abajo */
    var lp = loopXY(rollP);
    var traverseX = lp[0];                                /* vw: recorrido en X del bucle */
    var rot = rollP * 360 + diveP * 100;                  /* grados: vuelta completa + morro abajo */
    var ty = lp[1] + easeIn(diveLin) * 70;                /* vh: bucle + caída final */
    var bob = Math.sin(now / 1000 * 1.4) * 0.6 * (1 - rollP) * (1 - diveP) * eIn;
    var scE = 0.82 + 0.18 * eIn;
    var sc = scE * (1 - diveP * 0.30);
    var headRad = rot * Math.PI / 180;
    var hdx = Math.cos(headRad), hdy = Math.sin(headRad); /* dirección del morro (→ en rot=0) */

    /* --- shader ("meteoritos" de colores, sentido CONTRARIO a la nave, en el lado izquierdo) --- */
    if (glOk && !reduce){
      material.uniforms.iTime.value += dt;
      material.uniforms.uAngle.value = -headRad;  /* rotación opuesta */
      renderer.render(scene, camera);
    }

    /* --- estrellas (estelas alineadas con el eje del cohete) --- */
    if (sctx && !reduce){
      sctx.clearRect(0,0,sw,sh);
      var speed = (40 + (1 - eIn) * 520) + scrollVel * 360 + 40;
      scrollVel *= 0.9;
      /* el campo fluye en sentido OPUESTO al morro → sensación de avance */
      var fvx = -hdx * speed, fvy = -hdy * speed;
      for (var i = 0; i < stars.length; i++){
        var s = stars[i];
        s.x += fvx * s.z * dt; s.y += fvy * s.z * dt;
        /* wrap toroidal: reaparecen por el lado contrario en cualquier dirección */
        if (s.x < -60) s.x += sw + 120; else if (s.x > sw + 60) s.x -= sw + 120;
        if (s.y < -60) s.y += sh + 120; else if (s.y > sh + 60) s.y -= sh + 120;
        var len = Math.min(64, speed * s.z * 0.05);
        var a = (0.22 + s.z * 0.6);
        if (len > 2.4){
          sctx.strokeStyle = starColor(s.hue, (a*0.9).toFixed(3));
          sctx.lineWidth = s.z * 1.3;
          sctx.beginPath();
          sctx.moveTo(s.x, s.y);
          sctx.lineTo(s.x + hdx * len, s.y + hdy * len);  /* paralela al eje del cohete */
          sctx.stroke();
        } else {
          sctx.fillStyle = starColor(s.hue, a.toFixed(3));
          sctx.beginPath(); sctx.arc(s.x, s.y, s.z*1.2, 0, 6.2832); sctx.fill();
        }
      }
    }

    /* --- humo (detrás del fuego verde: pequeño ≈ tamaño del fuego, alargado en horizontal) --- */
    if (smctx && !reduce){
      smctx.clearRect(0,0,sw,sh);
      if (anchor && rocket){
        var rr = rocket.getBoundingClientRect();
        var cx = rr.left + rr.width/2, cy = rr.top + rr.height/2;
        var aw = anchor.offsetWidth * sc;
        var tailX = cx - hdx * aw * 0.40;   /* cola: justo detrás del fuego */
        var tailY = cy - hdy * aw * 0.40;
        var ppx = -hdy, ppy = hdx;          /* perpendicular al eje (dispersión) */
        if (eIn > 0.25 && smoke.length < 130){
          for (var e = 0; e < 2; e++){
            var back = 70 + Math.random() * 70;
            var perp = (Math.random() - 0.5) * 20;  /* poca dispersión → estela fina */
            smoke.push({
              x: tailX + (Math.random()-0.5)*6,
              y: tailY + (Math.random()-0.5)*6,
              vx: -hdx * back + ppx * perp,
              vy: -hdy * back + ppy * perp,
              ang: headRad, elong: 2.5 + Math.random()*0.7,  /* alargado a lo largo del eje */
              life: 0, max: 0.85 + Math.random() * 0.7,
              r0: aw * 0.035 + Math.random() * aw * 0.02,
              grow: aw * 0.06
            });
          }
        }
      }
      for (var k = smoke.length - 1; k >= 0; k--){
        var sp = smoke[k];
        sp.life += dt;
        var t = sp.life / sp.max;
        if (t >= 1){ smoke.splice(k,1); continue; }
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        sp.vx *= 0.95; sp.vy *= 0.95;
        var r = sp.r0 + t * sp.grow;
        var a2 = Math.sin(Math.min(1,t) * Math.PI) * 0.17;   /* sube y se desvanece */
        var cr = Math.round(130 + t*22);                     /* verde (fuego) → gris */
        var cg = Math.round(212 - t*72);
        var cb = Math.round(160 - t*8);
        smctx.save();
        smctx.translate(sp.x, sp.y);
        smctx.rotate(sp.ang);
        smctx.scale(sp.elong, 1);                            /* elipse: más larga en el eje */
        var g = smctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, 'rgba('+cr+','+cg+','+cb+','+a2.toFixed(3)+')');
        g.addColorStop(1, 'rgba('+cr+','+cg+','+cb+',0)');
        smctx.fillStyle = g;
        smctx.beginPath(); smctx.arc(0, 0, r, 0, 6.2832); smctx.fill();
        smctx.restore();
      }
    }

    /* --- cohete: aplicar transform --- */
    if (!reduce){
      if (rocket) rocket.style.transform = 'translateX(' + tx.toFixed(2) + 'vw)';
      if (layer) layer.style.transform =
        'translate(' + traverseX.toFixed(2) + 'vw, ' + (ty + bob).toFixed(2) + 'vh) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';

      /* --- titular (overlay 1) — se va al empezar el scroll --- */
      var copyReveal = clamp01((entrance - 0.55) / 0.45);
      if (!copyShown && copyReveal > 0.02){ copyShown = true; copy.classList.add('in'); }
      var copyOp = copyReveal * (1 - clamp01(p / 0.10));
      if (copy){ copy.style.opacity = copyOp.toFixed(3); copy.style.pointerEvents = copyOp > 0.5 ? 'auto' : 'none'; }

      /* --- prueba social (overlay 2) — aparece MIENTRAS la nave se desplaza --- */
      var proofIn  = clamp01((p - 0.10) / 0.16);
      var proofOut = 1 - clamp01((p - 0.52) / 0.12);
      var proofOp  = proofIn * proofOut;
      if (!proofShown && proofOp > 0.05){ proofShown = true; proof.classList.add('in'); }
      if (proofOp > 0.25) countStats();
      if (proof){ proof.style.opacity = proofOp.toFixed(3); proof.style.pointerEvents = proofOp > 0.5 ? 'auto' : 'none'; }
    }

    if (running) requestAnimationFrame(frame);
  }

  /* ---------- arranque ---------- */
  function boot(){
    initShader();
    sizeStreak();
    window.addEventListener('resize', onResize);

    if (reduce){
      /* sin animación: cohete centrado, todo visible y accesible */
      if (rocket) rocket.style.transform = 'none';
      if (layer) layer.style.transform = 'none';
      if (copy){ copy.classList.add('in'); copy.style.opacity = 1; }
      if (proof){ proof.classList.add('in'); proof.style.opacity = 1; }
      countStats();
      return;
    }

    /* perf: pausa el bucle cuando el hero queda fuera de pantalla */
    if ('IntersectionObserver' in window){
      new IntersectionObserver(function(es){
        var vis = es[0].isIntersecting;
        if (vis && !running){ running = true; last = performance.now(); requestAnimationFrame(frame); }
        else if (!vis){ running = false; }
      }, { threshold: 0 }).observe(hero);
    }
    requestAnimationFrame(frame);
  }

  var booted = false;
  function safeBoot(){ if (booted) return; booted = true; boot(); }
  if (rocket && !rocket.complete){
    rocket.addEventListener('load', safeBoot, { once: true });
    rocket.addEventListener('error', safeBoot, { once: true });
    setTimeout(safeBoot, 1500); /* failsafe */
  } else {
    safeBoot();
  }
})();

/* ============================================================
   Nave 33 — interacciones
   ============================================================ */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- NAV scroll state ---------- */
  var nav = document.querySelector('.nav');
  function onScroll() {
    if (window.scrollY > 40) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var mobile = document.querySelector('.nav-mobile');
  if (toggle && mobile) {
    toggle.addEventListener('click', function () {
      var open = mobile.classList.toggle('open');
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    mobile.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mobile.classList.remove('open');
        toggle.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal, .line-rise').forEach(function (el) { io.observe(el); });

  /* ---------- Story narrative (sticky) ---------- */
  var story = document.querySelector('.story');
  if (story) {
    var lines = Array.prototype.slice.call(story.querySelectorAll('.story-line'));
    var dots = Array.prototype.slice.call(story.querySelectorAll('.story-prog i'));
    function storyScroll() {
      var rect = story.getBoundingClientRect();
      var total = story.offsetHeight - window.innerHeight;
      var prog = Math.min(1, Math.max(0, -rect.top / total));
      var active = Math.min(lines.length - 1, Math.floor(prog * lines.length * 0.999));
      lines.forEach(function (l, i) {
        l.classList.toggle('on', i === active);
        l.classList.toggle('is-prev', i < active);
        l.classList.toggle('is-next', i > active);
      });
      dots.forEach(function (d, i) { d.classList.toggle('on', i === active); });
    }
    window.addEventListener('scroll', storyScroll, { passive: true });
    storyScroll();
  }

  /* ---------- Year ---------- */
  var yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Smooth anchor offset ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var el = document.querySelector(id);
      if (el) { e.preventDefault(); var top = el.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' }); }
    });
  });
})();

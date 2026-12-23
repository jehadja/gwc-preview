// Grand Welcome Company — page behaviour.
// Libraries (vendored, no CDN): GSAP + ScrollTrigger, Lenis, Three.js, cannon-es.
(() => {
  'use strict';
  const { gsap, ScrollTrigger, Lenis } = window;
  if (!gsap || !ScrollTrigger || typeof gwcCopy === 'undefined') return;
  const { EN, AR_LINES, AR_UI } = gwcCopy;
  gsap.registerPlugin(ScrollTrigger);

  const html = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 760px)').matches;

  // Local files cannot import the 3D modules. Keep all five stations readable.
  function supports3D() {
    if (location.protocol === 'file:' || !HTMLScriptElement.supports?.('importmap')) return false;
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  }
  const use3D = supports3D();
  $('#journey').classList.toggle('static', !use3D);
  $('#stack').hidden = !use3D;

  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  /* ------------------------------------------------------------------ language */
  const nodes = $$('[data-i18n]');
  const AR = { ...AR_UI };
  nodes.forEach((n) => { AR[n.dataset.i18n] = n.textContent.trim(); });
  Object.assign(AR, AR_LINES);
  let lang = 'ar';
  const t = (k) => (lang === 'ar' ? AR : EN)[k] ?? AR[k] ?? k;

  function paint() {
    nodes.forEach((n) => {
      const s = t(n.dataset.i18n);
      if (n.hasAttribute('data-lines')) {
        n.innerHTML = s.split('|').map((l) => `<span class="ln"><span>${esc(l)}</span></span>`).join('');
        n.setAttribute('aria-label', s.replace(/\|/g, ' '));
      } else if (n.hasAttribute('data-words')) {
        n.innerHTML = s.split(/\s+/).map((w) => `<span class="w">${esc(w)}</span>`).join(' ');
      } else n.textContent = s;
    });
  }

  let sayTween;
  function buildSay() {
    if (reduce) return;
    sayTween?.scrollTrigger?.kill(); sayTween?.kill();
    sayTween = gsap.to('#about .say .w', {
      opacity: 1, ease: 'none', stagger: 0.12,
      scrollTrigger: { trigger: '#about .say', start: 'top 82%', end: 'bottom 48%', scrub: true },
    });
  }

  function setLang(l, first) {
    lang = l;
    html.lang = l; html.dir = l === 'ar' ? 'rtl' : 'ltr';
    document.title = l === 'ar' ? 'شركة الترحيب الكبرى | Grand Welcome Company' : 'Grand Welcome Company | شركة الترحيب الكبرى';
    $$('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
    $$('.logo img, footer img').forEach((i) => { i.alt = t('title'); });
    paint();
    const status = $('#contactForm .status');
    if (status.dataset.key) status.textContent = t(status.dataset.key);
    buildSay();
    try { localStorage.setItem('gwc-lang', l); } catch (e) { /* storage unavailable */ }
    if (!first) { ScrollTrigger.refresh(); }
  }
  $$('.lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
  let saved = null;
  try { saved = localStorage.getItem('gwc-lang'); } catch (e) { /* storage unavailable */ }
  const asked = new URLSearchParams(location.search).get('lang');
  html.classList.remove('no-js');
  setLang(['ar', 'en'].includes(asked) ? asked : (saved === 'en' ? 'en' : 'ar'), true);

  /* ------------------------------------------------------------ smooth scroll */
  let lenis = null;
  if (!reduce && Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { duration: 1.4 }); else target.scrollIntoView();
  }));

  /* ---------------------------------------------------------------------- nav */
  const nav = $('.nav');
  const menu = $('.menu', nav);
  function closeMenu() { menu.setAttribute('aria-expanded', 'false'); }
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
  });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu(); menu.focus();
    }
  });
  nav.addEventListener('focusout', (e) => { if (!nav.contains(e.relatedTarget)) closeMenu(); });
  matchMedia('(max-width: 980px)').addEventListener('change', closeMenu);
  let lastY = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate(self) {
      const y = self.scroll();
      nav.classList.toggle('solid', y > 60);
      const away = y > innerHeight * 0.9 && y > lastY;
      if (away) closeMenu();
      nav.classList.toggle('away', away);
      lastY = y;
    },
  });

  /* -------------------------------------------------------------------- video */
  function arm(video) {
    if (video.dataset.armed) return;
    video.dataset.armed = '1';
    const src = small && video.dataset.srcSm ? video.dataset.srcSm : video.dataset.src;
    video.src = src;
    video.play().catch(() => {});
  }
  const heroVideo = $('#hero video');
  if (!reduce) arm(heroVideo);
  const lazyVideos = new IntersectionObserver((entries) => entries.forEach((en) => {
    const v = en.target;
    if (en.isIntersecting) { if (!reduce) { arm(v); v.play().catch(() => {}); } } else if (v.dataset.armed) v.pause();
  }), { rootMargin: '40% 0px' });
  $$('video[data-lazy]').forEach((v) => lazyVideos.observe(v));
  new IntersectionObserver(([en]) => { if (heroVideo.dataset.armed) en.isIntersecting ? heroVideo.play().catch(() => {}) : heroVideo.pause(); }).observe(heroVideo);
  gsap.to('#about .frame video', { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '#about .frame', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ----------------------------------------- hero: the mark's lines, in motion */
  (function rain() {
    const c = $('#rain'); const ctx = c.getContext('2d');
    const LEAN = 0.532; // tan(28deg), same lean as the bars in the logo
    let w = 0; let h = 0; let on = true; let drops = [];
    const cols = ['#ea983e', '#e16e41', '#b0508a', '#6f308b'];
    function size() {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.round(w / 46);
      drops = Array.from({ length: n }, (_, i) => ({
        x: (i / n) * (w + h * LEAN) - h * LEAN, y: Math.random() * h,
        len: 50 + Math.random() * 190, wd: 2 + Math.random() * 5, v: 40 + Math.random() * 130, a: 0.08 + Math.random() * 0.3,
      }));
    }
    function draw(dt) {
      ctx.clearRect(0, 0, w, h); ctx.lineCap = 'round';
      for (const d of drops) {
        d.y += d.v * dt; if (d.y - d.len > h) { d.y = -d.len * Math.random(); }
        const x0 = d.x + d.y * LEAN; const x1 = d.x + (d.y - d.len) * LEAN;
        ctx.globalAlpha = d.a; ctx.lineWidth = d.wd;
        ctx.strokeStyle = cols[Math.min(3, Math.max(0, Math.floor(((x0 / w) * 4))))];
        ctx.beginPath(); ctx.moveTo(x1, d.y - d.len); ctx.lineTo(x0, d.y); ctx.stroke();
      }
    }
    size(); addEventListener('resize', size);
    draw(0);
    if (reduce) return;
    new IntersectionObserver(([en]) => { on = en.isIntersecting; }).observe(c);
    let last = performance.now();
    gsap.ticker.add(() => { const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (on) draw(dt); });
  }());

  /* ------------------------------------------------------------------- loader */
  function intro() {
    const loader = $('#loader'); const pct = $('.pct', loader); const bars = $$('.shutters i');
    const lines = () => $$('#hero h1 .ln > span');
    if (reduce) { loader.remove(); $('.shutters').remove(); return; }
    const state = { v: 0 };
    gsap.set(lines(), { yPercent: 115 });
    gsap.set(['#hero .row', '#hero .where'], { opacity: 0, y: 24 });
    const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
    tl.to('#loader .mark path', { strokeDashoffset: 0, duration: 1.5, stagger: 0.12, ease: 'power2.inOut' }, 0)
      .to(state, { v: 100, duration: 1.7, ease: 'power1.inOut', onUpdate() { pct.textContent = Math.round(state.v); } }, 0)
      .to('#loader .mark path', { fillOpacity: 1, duration: 0.4, ease: 'power1.out' }, 1.35)
      .to('#loader .mark', { scale: 0.92, opacity: 0, duration: 0.5 }, 1.75)
      .to(pct, { opacity: 0, duration: 0.3 }, 1.75)
      .set(loader, { display: 'none' }, 2.1)
      .to(bars, { yPercent: -140, duration: 1.1, stagger: { each: 0.07, from: lang === 'ar' ? 'end' : 'start' } }, 2.05)
      .to(lines(), { yPercent: 0, duration: 1.1, stagger: 0.1, ease: 'power4.out' }, 2.35)
      .to(['#hero .row', '#hero .where'], { opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: 'power2.out' }, 2.8)
      .set('.shutters', { display: 'none' });
  }
  intro();

  /* --------------------------------------------- headings: uncovered at a lean */
  $$('.wipe').forEach((el) => {
    if (reduce) { el.style.clipPath = 'none'; return; }
    const s = { x: 0 };
    const apply = () => {
      const x = s.x;
      el.style.clipPath = html.dir === 'rtl'
        ? `polygon(100% 0, ${100 - x}% 0, ${100 - x + 22}% 100%, 100% 100%)`
        : `polygon(0 0, ${x}% 0, ${x - 22}% 100%, 0 100%)`;
    };
    apply();
    gsap.to(s, { x: 124, duration: 1.25, ease: 'power3.out', onUpdate: apply, onComplete() { el.style.clipPath = 'none'; },
      scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
  });

  /* ----------------------------------------------------------- lazy 3D scenes */
  function observeScene(canvas, create, fallback, rootMargin) {
    let scene; let loading = false; let visible = false;
    const observer = new IntersectionObserver(async ([entry]) => {
      visible = entry.isIntersecting;
      if (scene) { scene.setVisible(visible); return; }
      if (!visible || loading) return;
      loading = true;
      try {
        scene = await create();
        // The user may already have scrolled past while the module loaded.
        scene.setVisible(visible);
      } catch (err) {
        observer.disconnect();
        console.warn('Unable to start 3D scene:', canvas.id, err);
        fallback();
        ScrollTrigger.refresh();
      }
    }, { rootMargin });
    observer.observe(canvas);
  }

  /* ---------------------------------------------------------- journey (WebGL) */
  (function journey() {
    if (!use3D) return;
    const stage = $('#journey .stage'); const canvas = $('#yard');
    const items = $$('.stations li'); const clock = $('.clock .t'); const rail = $('.rail i');
    let yard = null; let p = 0; let idx = 0;
    const cuts = [0.2, 0.42, 0.64, 0.84];
    function hud(progress) {
      const i = cuts.filter((c) => progress >= c).length;
      if (i !== idx) { items[idx].classList.remove('on'); items[i].classList.add('on'); idx = i; }
      const m = Math.round(progress * 120);
      clock.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      rail.style.transform = `scaleX(${progress})`;
    }
    const pin = ScrollTrigger.create({
      trigger: stage, start: 'top top', end: '+=420%', pin: true, scrub: 0.5, anticipatePin: 1,
      onUpdate(self) { p = self.progress; yard?.setProgress(p); },
    });
    observeScene(canvas, async () => {
      const { createYard } = await import('./yard.js');
      yard = await createYard(canvas, { lite: small, onProgress: hud });
      yard.setProgress(p);
      window.__yard = yard;
      return yard;
    }, () => {
      pin.kill();
      $('#journey').classList.add('static');
    }, '60% 0px');
  }());

  /* ------------------------------------------------- film: scroll plays frames */
  (function film() {
    const sec = $('#film'); const canvas = $('canvas', sec); const ctx = canvas.getContext('2d');
    const n = +canvas.dataset.frames; const base = canvas.dataset.seq; const ext = canvas.dataset.ext;
    const frames = new Array(n); let shown = -1; let want = 0; let started = false;
    const url = (i) => `${base}${String(i + 1).padStart(3, '0')}${ext}`;
    function draw() {
      let i = want; while (i >= 0 && !(frames[i] && frames[i].ok)) i -= 1; // nearest frame already loaded
      if (i < 0 || i === shown) return;
      ctx.drawImage(frames[i], 0, 0, canvas.width, canvas.height); shown = i;
    }
    function load(i) {
      if (frames[i]) return; const im = new Image(); frames[i] = im; im.decoding = 'async';
      im.onload = () => { im.ok = true; draw(); }; im.src = url(i);
    }
    function loadAll() { if (started) return; started = true; for (let k = 0; k < n; k += 8) load(k); for (let k = 0; k < n; k += 1) load(k); }
    load(0);
    new IntersectionObserver(([en]) => { if (en.isIntersecting) loadAll(); }, { rootMargin: '150% 0px' }).observe(sec);

    const caps = $$('.cap', sec);
    const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: '+=300%', pin: true, scrub: 0.4,
      onUpdate(self) { want = Math.min(n - 1, Math.round(self.progress * (n - 1))); draw(); } } });
    caps.forEach((c, i) => {
      tl.fromTo(c, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.14, ease: 'power2.out' }, i * 0.33 + 0.02)
        .to(c, { opacity: 0, y: -50, duration: 0.12, ease: 'power2.in' }, i * 0.33 + (i === caps.length - 1 ? 0.27 : 0.2));
    });
    tl.to({}, { duration: 0.01 }, 1);
  }());

  /* ----------------------------------------------------------------- services */
  if (matchMedia('(hover:hover)').matches && !reduce) {
    $$('.svc article').forEach((card) => {
      const rx = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3.out' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3.out' });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 7); rx(-((e.clientY - r.top) / r.height - 0.5) * 7);
      });
      card.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }

  /* ------------------------------------------------------------------ numbers */
  $$('#numbers [data-count]').forEach((el) => {
    const end = +el.dataset.count; const dec = +(el.dataset.dec || 0); const plus = el.hasAttribute('data-plus');
    const fmt = (v) => v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (plus ? '+' : '');
    if (reduce) { el.textContent = fmt(end); return; }
    const s = { v: 0 }; el.textContent = fmt(0);
    gsap.to(s, { v: end, duration: 2, ease: 'power3.out', onUpdate() { el.textContent = fmt(s.v); },
      scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  /* ----------------------------------------------------------------- timeline */
  gsap.to('.line', { '--p': 1, ease: 'none', scrollTrigger: { trigger: '.line', start: 'top 80%', end: 'top 35%', scrub: true } });

  /* ------------------------------------------------------------ physics yard */
  (function pile() {
    if (!use3D) return;
    const canvas = $('#pile');
    const drop = $('#pileDrop'), reset = $('#pileReset'), view = $('#pileView');
    function label(el, state) {
      el.dataset.i18n = 'stack.' + state;
      el.textContent = t(el.dataset.i18n);
    }
    observeScene(canvas, async () => {
      const { createPile } = await import('./pile.js');
      const api = await createPile(canvas, {
        reduce,
        onCount(c) { $('#pileCount').textContent = c; },
        onView(overhead) { label($('span', view), overhead ? 'side' : 'overhead'); },
        onStatus(state, bay, busy, full) {
          label($('#pileStatus'), state);
          $('#pileBay').textContent = bay;
          drop.disabled = busy || full;
        },
      });
      reset.disabled = false; view.disabled = false;
      drop.addEventListener('click', api.drop);
      reset.addEventListener('click', api.reset);
      view.addEventListener('click', api.toggleView);
      window.__pile = api;
      return api;
    }, () => { $('#stack').hidden = true; }, '30% 0px');
  }());

  /* ------------------------------------------------------------------ contact */
  (function contact() {
    const form = $('#contactForm'); const status = $('.status', form);
    function report(key) { status.dataset.key = key; status.textContent = t(key); }
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const ok = data.name.trim() && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email) && data.message.trim();
      if (!ok) { report('ct.err'); return; }
      const endpoint = form.dataset.endpoint; // set data-endpoint on the form to the company's mail handler
      if (!endpoint) { report('ct.off'); return; }
      try {
        const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        if (!res.ok) throw new Error(res.status);
        report('ct.ok'); form.reset();
      } catch (err) { report('ct.fail'); }
    });
  }());

  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();

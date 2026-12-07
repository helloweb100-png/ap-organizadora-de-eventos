/* =========================================================
   AP Organizadora de Eventos — «Gala de oro»
   Vanilla JS, sin librerías externas.
   ========================================================= */

/* Número de WhatsApp (único lugar donde vive). Formato: 52 + 10 dígitos.
   Si queda vacío, se ocultan el botón flotante, los CTA de WhatsApp y el envío del formulario. */
const WHATSAPP_NUMERO = "523314888870";

(() => {
  'use strict';

  /* ---------- utilidades ---------- */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const root = document.documentElement;
  const REDUCE = root.classList.contains('reduce');
  const PIN = root.classList.contains('pin');
  const FINE = window.matchMedia('(pointer:fine)').matches;
  const S = { y: window.scrollY, v: 0, vh: window.innerHeight, vw: window.innerWidth };
  const HAS_WA = /^\d{10,15}$/.test(WHATSAPP_NUMERO);
  const waUrl = (t) => 'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(t || '');

  if (!HAS_WA) root.classList.add('no-wa');
  if (FINE) root.classList.add('has-pointer');

  /* enlaces de WhatsApp */
  if (HAS_WA) {
    $$('[data-wa]').forEach((a) => {
      a.href = waUrl(a.dataset.msg || 'Hola, quiero información para organizar un evento');
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* =========================================================
     CARGADOR
     ========================================================= */
  const loader = $('#loader');
  if (loader) {
    const n = $('#loader-n');
    const t0 = performance.now();
    (function tick(now) {
      const p = clamp((now - t0) / 1400, 0, 1);
      if (n) n.textContent = Math.round(p * 100);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
    setTimeout(() => { loader.classList.add('open'); root.classList.add('is-ready'); }, 1500);
    setTimeout(() => { loader.remove(); }, 2300);
  } else {
    root.classList.add('is-ready');
  }

  /* =========================================================
     REVELADOS (IntersectionObserver + respaldo por geometría)
     ========================================================= */
  const rvs = $$('.rv');
  const counters = $$('[data-count]').map((el) => ({ el, done: false, to: parseInt(el.dataset.count, 10) || 0 }));

  function countUp(c) {
    if (c.done) return;
    c.done = true;
    if (REDUCE) { c.el.textContent = c.to; return; }
    const t0 = performance.now();
    const d = 1300;
    (function step(now) {
      const p = clamp((now - t0) / d, 0, 1);
      const e = 1 - Math.pow(1 - p, 3);
      c.el.textContent = Math.round(c.to * e);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  function geo() {
    const vh = window.innerHeight;
    rvs.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) el.classList.add('is-in');
    });
    counters.forEach((c) => {
      if (c.done) return;
      const r = c.el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) countUp(c);
    });
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    rvs.forEach((el) => io.observe(el));
    const ioc = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          const c = counters.find((x) => x.el === en.target);
          if (c) countUp(c);
          ioc.unobserve(en.target);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach((c) => ioc.observe(c.el));
  } else {
    rvs.forEach((el) => el.classList.add('is-in'));
    counters.forEach(countUp);
  }

  let geoTick = false;
  const geoRaf = () => {
    if (geoTick) return;
    geoTick = true;
    requestAnimationFrame(() => { geoTick = false; geo(); });
  };
  window.addEventListener('scroll', geoRaf, { passive: true });
  window.addEventListener('resize', geoRaf);
  geo();
  setTimeout(geo, 2000);

  /* =========================================================
     MANIFIESTO: scrub de palabras
     ========================================================= */
  const frase = $('[data-scrub]');
  let palabras = [];
  if (frase) {
    const walk = (node) => {
      Array.from(node.childNodes).forEach((ch) => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.append(p); return; }
            const s = document.createElement('span');
            s.className = 's-w';
            s.textContent = p;
            frag.append(s);
            palabras.push(s);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch);
      });
    };
    walk(frase);
  }
  const manifiesto = $('#manifiesto');
  const mono = $('#mono');
  function tareaManifiesto() {
    if (!manifiesto) return;
    const r = manifiesto.getBoundingClientRect();
    if (r.bottom < -100 || r.top > S.vh + 100) return;
    if (frase && palabras.length) {
      const fr = frase.getBoundingClientRect();
      const q = REDUCE ? 1 : clamp((S.vh * 0.85 - fr.top) / (S.vh * 0.5), 0, 1);
      const idx = q * palabras.length;
      palabras.forEach((w, i) => w.classList.toggle('on', i < idx));
    }
    if (mono && !REDUCE) {
      const p = clamp((S.vh - r.top) / (S.vh + r.height), 0, 1);
      mono.style.transform = 'translate(-50%,' + (-50 + lerp(-12, 12, p)) + '%)';
    }
  }

  /* =========================================================
     CUATRO MUNDOS (escena fijada)
     ========================================================= */
  const mu = $('#mundos');
  const muStage = $('#mundos-stage');
  const paneles = mu ? $$('.mundo', mu) : [];
  const dots = mu ? $$('.mundos__dots button', mu) : [];
  const mN = $('#m-n');
  let curM = -1;
  function setMundo(i) {
    curM = i;
    paneles.forEach((p, k) => {
      p.classList.toggle('is-active', k === i);
      p.classList.toggle('is-prev', k < i);
    });
    dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
    if (mN) mN.textContent = '0' + (i + 1);
    if (muStage) muStage.dataset.a = i;
  }
  dots.forEach((d, k) => d.addEventListener('click', () => {
    if (!mu) return;
    const r = mu.getBoundingClientRect();
    const total = r.height - S.vh;
    window.scrollTo({ top: window.scrollY + r.top + total * ((k + 0.5) / 4), behavior: REDUCE ? 'auto' : 'smooth' });
  }));
  function tareaMundos() {
    if (!PIN || !mu) return;
    const r = mu.getBoundingClientRect();
    if (r.bottom < -50 || r.top > S.vh + 50) return;
    const p = clamp(-r.top / (r.height - S.vh), 0, 1);
    const i = Math.min(3, Math.floor(p * 4));
    if (i !== curM) setMundo(i);
  }

  /* =========================================================
     CINE: expansión
     ========================================================= */
  const cine = $('#cine');
  const cineFrame = $('#cine-frame');
  const cT1 = $('#cine-t1'), cT2 = $('#cine-t2'), cChips = $('#cine-chips'), cCta = $('#cine-cta');
  function tareaCine() {
    if (!PIN || !cine || !cineFrame) return;
    const r = cine.getBoundingClientRect();
    if (r.bottom < -50 || r.top > S.vh + 50) return;
    const p = clamp(-r.top / (r.height - S.vh), 0, 1);
    const m = S.vw < 640;
    const cy0 = m ? 18 : 24, cx0 = m ? 6 : 14, cr0 = m ? 22 : 28;
    const t = clamp(p / 0.6, 0, 1);
    const e = t * t * (3 - 2 * t);
    cineFrame.style.setProperty('--cy', lerp(cy0, 0, e) + '%');
    cineFrame.style.setProperty('--cx', lerp(cx0, 0, e) + '%');
    cineFrame.style.setProperty('--cr', lerp(cr0, 0, e) + 'px');
    cineFrame.style.setProperty('--sc', lerp(1.2, 1, e));
    cT1 && cT1.classList.toggle('on', p > 0.15);
    cT2 && cT2.classList.toggle('on', p > 0.55);
    cChips && cChips.classList.toggle('on', p > 0.8);
    cCta && cCta.classList.toggle('on', p > 0.8);
  }

  /* =========================================================
     PARALLAX de fotos del bento
     ========================================================= */
  const parImgs = $$('img[data-par]').map((img) => ({ img, box: img.closest('.card') }));
  function tareaParallax() {
    if (REDUCE) return;
    parImgs.forEach(({ img, box }) => {
      const r = box.getBoundingClientRect();
      if (r.bottom < -40 || r.top > S.vh + 40) return;
      const c = ((r.top + r.height / 2) - S.vh / 2) / (S.vh / 2 + r.height / 2);
      img.style.transform = 'translate3d(0,' + (-clamp(c, -1, 1) * 7).toFixed(2) + '%,0)';
    });
  }

  /* =========================================================
     MARQUESINA: velocidad ligada al scroll
     ========================================================= */
  let pr = 1;
  const trackAnims = [];
  function initMarquee() {
    $$('.cinta__track').forEach((t) => {
      if (t.getAnimations) { const a = t.getAnimations()[0]; if (a) trackAnims.push(a); }
    });
  }
  function tareaMarquee() {
    if (!trackAnims.length || REDUCE) return;
    const target = 1 + Math.min(Math.abs(S.v) * 0.5, 6);
    pr = lerp(pr, target, 0.1);
    trackAnims.forEach((a) => { a.playbackRate = pr; });
  }

  /* =========================================================
     EL HILO DE ORO
     ========================================================= */
  const hilo = $('#hilo');
  const hSvg = $('#hilo-svg');
  const hPath = $('#hilo-path');
  const hBase = $('#hilo-base');
  const hNodos = $('#hilo-nodos');
  const bf = $('#bf');
  let hL = 0;
  let nodos = [];
  const SVGNS = 'http://www.w3.org/2000/svg';

  function buildHilo() {
    if (!hilo || !hSvg || !hPath) return;
    const W = hilo.offsetWidth, H = hilo.offsetHeight;
    if (!W || !H) return;
    hSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    const desk = window.innerWidth >= 1024;
    const lista = $('.pasos', hilo);
    const pts = $$('.paso', hilo).map((p, i) => ({
      x: desk ? W / 2 + (i % 2 ? 38 : -38) : (i % 2 ? 40 : 18),
      y: lista.offsetTop + p.offsetTop + 38
    }));
    if (!pts.length) return;
    const all = [{ x: pts[0].x, y: 0 }, ...pts, { x: pts[pts.length - 1].x, y: H }];
    let d = 'M' + all[0].x + ' ' + all[0].y;
    for (let i = 1; i < all.length; i++) {
      const a = all[i - 1], b = all[i], m = (b.y - a.y) / 2;
      d += ' C' + a.x + ' ' + (a.y + m) + ' ' + b.x + ' ' + (b.y - m) + ' ' + b.x + ' ' + b.y;
    }
    hPath.setAttribute('d', d);
    hBase.setAttribute('d', d);
    hL = hPath.getTotalLength();
    hPath.style.strokeDasharray = hL;
    hPath.style.strokeDashoffset = hL;
    hNodos.innerHTML = '';
    nodos = pts.map((p) => {
      const g = document.createElementNS(SVGNS, 'g');
      const ring = document.createElementNS(SVGNS, 'circle');
      ring.setAttribute('class', 'nodo-p'); ring.setAttribute('cx', p.x); ring.setAttribute('cy', p.y); ring.setAttribute('r', 8);
      const c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('class', 'nodo'); c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 8);
      g.append(ring, c);
      hNodos.append(g);
      let lo = 0, hi = hL;
      for (let k = 0; k < 24; k++) {
        const mid = (lo + hi) / 2;
        if (hPath.getPointAtLength(mid).y < p.y) lo = mid; else hi = mid;
      }
      return { ring, c, len: lo };
    });
    tareaHilo(true);
  }
  function tareaHilo(force) {
    if (!hilo || !hL) return;
    const r = hilo.getBoundingClientRect();
    if (!force && (r.bottom < -80 || r.top > S.vh + 80)) return;
    const q = clamp((S.vh * 0.6 - r.top) / r.height, 0, 1);
    const len = q * hL;
    hPath.style.strokeDashoffset = hL - len;
    const p1 = hPath.getPointAtLength(len);
    const p2 = hPath.getPointAtLength(Math.min(hL, len + 2));
    const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI + 90;
    if (bf) {
      bf.setAttribute('transform', 'translate(' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
      bf.classList.toggle('on', q > 0.004 && q < 0.999);
    }
    nodos.forEach((n) => {
      const on = len >= n.len - 2;
      n.c.classList.toggle('on', on);
      n.ring.classList.toggle('on', on);
    });
  }

  /* =========================================================
     ANILLO 3D
     ========================================================= */
  const scene = $('#anillo-scene');
  const ringEl = $('#anillo-ring');
  const aCards = ringEl ? $$('.a-card', ringEl) : [];
  let rot = 0, inert = 0, dragging = false, lastX = 0, hoverR = false, speedF = 1, lastT = performance.now();
  if (scene) {
    scene.addEventListener('pointerdown', (e) => {
      dragging = true; lastX = e.clientX; inert = 0;
      scene.classList.add('is-drag');
      try { scene.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
    });
    scene.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      rot += dx * 0.35;
      inert = dx * 0.35;
    });
    const fin = () => { dragging = false; scene.classList.remove('is-drag'); };
    scene.addEventListener('pointerup', fin);
    scene.addEventListener('pointercancel', fin);
    if (FINE) {
      scene.addEventListener('pointerenter', () => { hoverR = true; });
      scene.addEventListener('pointerleave', () => { hoverR = false; });
    }
  }
  function tareaAnillo(dt) {
    if (!scene || !ringEl) return;
    const r = scene.getBoundingClientRect();
    if (r.bottom < -100 || r.top > S.vh + 100) return;
    speedF = lerp(speedF, hoverR ? 0.15 : 1, 0.06);
    if (!dragging) {
      if (!REDUCE) rot += 7.5 * speedF * dt + S.v * 0.12;
      rot += inert;
      inert *= 0.94;
      if (Math.abs(inert) < 0.001) inert = 0;
    }
    ringEl.style.transform = 'rotateY(' + rot.toFixed(2) + 'deg)';
    aCards.forEach((c, k) => {
      const a = ((k * 45 + rot) % 360 + 360) % 360;
      const facing = Math.cos(a * Math.PI / 180);
      c.style.setProperty('--sh', ((1 - clamp((facing + 0.2) / 1.2, 0, 1)) * 0.65).toFixed(2));
    });
  }

  /* =========================================================
     HERO: inclinación 3D, cierre: escala
     ========================================================= */
  const hero = $('#inicio');
  const tilt = $('#escena-tilt');
  const tg = { x: 0, y: 0 }, tc = { x: 0, y: 0 };
  if (hero && FINE && !REDUCE) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      tg.y = ((e.clientX - r.left) / r.width - 0.5) * 16;
      tg.x = -((e.clientY - r.top) / r.height - 0.5) * 16;
    });
    hero.addEventListener('pointerleave', () => { tg.x = 0; tg.y = 0; });
  }
  function tareaHero() {
    if (!hero || !tilt || !FINE || REDUCE) return;
    const r = hero.getBoundingClientRect();
    if (r.bottom < 0) return;
    tc.x = lerp(tc.x, clamp(tg.x, -8, 8), 0.08);
    tc.y = lerp(tc.y, clamp(tg.y, -8, 8), 0.08);
    tilt.style.transform = 'rotateX(' + tc.x.toFixed(2) + 'deg) rotateY(' + tc.y.toFixed(2) + 'deg)';
  }
  const cierre = $('#contacto');
  const cierreEm = $('#cierre-em');
  function tareaCierre() {
    if (!cierre || !cierreEm) return;
    const r = cierre.getBoundingClientRect();
    if (r.bottom < 0 || r.top > S.vh) return;
    const q = REDUCE ? 1 : clamp((S.vh - r.top) / S.vh, 0, 1);
    cierreEm.style.setProperty('--k', lerp(0.8, 1, q).toFixed(3));
  }

  /* =========================================================
     HEADER, PROGRESO, MENÚ
     ========================================================= */
  const hdr = $('#hdr');
  const prog = $('#progress');
  const nativeProg = window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll(root)');
  const burger = $('#burger');
  const menu = $('#menu');
  let menuOpen = false;
  function setMenu(o) {
    menuOpen = o;
    if (!menu || !burger) return;
    menu.classList.toggle('is-open', o);
    menu.setAttribute('aria-hidden', String(!o));
    burger.setAttribute('aria-expanded', String(o));
    burger.setAttribute('aria-label', o ? 'Cerrar menú' : 'Abrir menú');
    root.classList.toggle('menu-open', o);
    if (o && hdr) hdr.classList.remove('is-hidden');
  }
  if (burger) burger.addEventListener('click', () => setMenu(!menuOpen));
  if (menu) $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) setMenu(false); });

  function tareaHeader(y, dv) {
    if (hdr) {
      hdr.classList.toggle('is-solid', y > 40);
      if (!menuOpen) {
        if (y > 220 && dv > 6) hdr.classList.add('is-hidden');
        else if (dv < -4 || y <= 220) hdr.classList.remove('is-hidden');
      }
    }
    if (prog && !nativeProg) {
      const max = document.documentElement.scrollHeight - S.vh;
      prog.style.setProperty('--prog', max > 0 ? clamp(y / max, 0, 1).toFixed(4) : 0);
    }
  }

  /* =========================================================
     CURSOR (halo), MAGNÉTICOS, TILT DE TARJETAS
     ========================================================= */
  const halo = $('.halo');
  const hp = { x: S.vw / 2, y: S.vh / 2, tx: S.vw / 2, ty: S.vh / 2 };
  if (FINE) {
    window.addEventListener('pointermove', (e) => { hp.tx = e.clientX; hp.ty = e.clientY; }, { passive: true });
    $$('.mag').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) / r.width * 16, -8, 8);
        const dy = clamp((e.clientY - (r.top + r.height / 2)) / r.height * 16, -8, 8);
        el.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        if (!REDUCE) el.style.transform = 'perspective(1000px) rotateX(' + (-(py - 0.5) * 14).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * 14).toFixed(2) + 'deg)';
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }
  function tareaHalo() {
    if (!halo || !FINE) return;
    hp.x = lerp(hp.x, hp.tx, 0.12);
    hp.y = lerp(hp.y, hp.ty, 0.12);
    halo.style.transform = 'translate3d(' + hp.x.toFixed(1) + 'px,' + hp.y.toFixed(1) + 'px,0)';
  }

  /* =========================================================
     PARTÍCULAS (canvas)
     ========================================================= */
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  (() => {
    const g = sprite.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,240,190,1)');
    gr.addColorStop(0.25, 'rgba(244,222,158,.55)');
    gr.addColorStop(1, 'rgba(212,166,74,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  })();

  function Particulas(cv, n, conf) {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let W = 0, H = 0, vis = false, raf = 0, last = performance.now();
    let P = [];
    const ptr = { x: -9999, y: -9999 };

    function size() {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.max(1, Math.round(W * dpr));
      cv.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function mk(t) {
      const o = { t, x: Math.random() * W, y: Math.random() * H, ph: Math.random() * 6.28 };
      if (t === 'd') { o.r = 0.8 + Math.random() * 2.2; o.vy = -(0.12 + Math.random() * 0.4); o.vx = (Math.random() - 0.5) * 0.2; o.a = 0.3 + Math.random() * 0.6; }
      else if (t === 's') { o.r = 4 + Math.random() * 5; o.vy = -(0.05 + Math.random() * 0.2); o.vx = 0; o.a = 1; }
      else { o.w = 3; o.h = 10 + Math.random() * 6; o.vy = -(0.2 + Math.random() * 0.4); o.vx = (Math.random() - 0.5) * 0.3; o.rot = Math.random() * 6.28; o.vr = (Math.random() - 0.5) * 0.05; o.a = 0.8; }
      return o;
    }
    function init() {
      P = [];
      for (let i = 0; i < n; i++) P.push(mk('d'));
      for (let i = 0; i < Math.round(n / 6); i++) P.push(mk('s'));
      if (conf) for (let i = 0; i < 6; i++) P.push(mk('c'));
    }
    function draw(now) {
      const dt = Math.min(3, (now - last) / 16.7 || 1);
      last = now;
      ctx.clearRect(0, 0, W, H);
      for (const p of P) {
        p.ph += 0.03 * dt;
        p.y += p.vy * dt - S.v * 0.12 * (p.t === 'd' ? p.r * 0.5 : 1);
        p.x += p.vx * dt;
        const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < 14400 && d2 > 1) {
          const d = Math.sqrt(d2), f = (1 - d / 120) * 2.2 * dt;
          p.x += dx / d * f; p.y += dy / d * f;
        }
        if (p.y < -24) { p.y = H + 24; p.x = Math.random() * W; }
        if (p.y > H + 40) p.y = -20;
        if (p.x < -24) p.x = W + 20; else if (p.x > W + 24) p.x = -20;
        if (p.t === 'd') {
          ctx.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(p.ph));
          ctx.drawImage(sprite, p.x - p.r * 4, p.y - p.r * 4, p.r * 8, p.r * 8);
        } else if (p.t === 's') {
          const r = p.r * (0.5 + 0.5 * Math.abs(Math.sin(p.ph)));
          ctx.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(p.ph));
          ctx.fillStyle = '#F4DE9E';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - r);
          ctx.quadraticCurveTo(p.x, p.y, p.x + r, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + r);
          ctx.quadraticCurveTo(p.x, p.y, p.x - r, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - r);
          ctx.fill();
        } else {
          p.rot += p.vr * dt;
          ctx.globalAlpha = p.a;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = '#D4A64A';
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    }
    function loop(now) {
      if (!vis || document.hidden) { raf = 0; return; }
      draw(now);
      raf = requestAnimationFrame(loop);
    }
    function start() { if (!raf && vis && !REDUCE) { last = performance.now(); raf = requestAnimationFrame(loop); } }

    size(); init();
    if (REDUCE) draw(performance.now());
    let rz;
    window.addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(() => { size(); init(); if (REDUCE) draw(performance.now()); }, 200);
    });
    const sec = cv.closest('section');
    if (sec && FINE) {
      sec.addEventListener('pointermove', (e) => {
        const r = cv.getBoundingClientRect();
        ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top;
      });
      sec.addEventListener('pointerleave', () => { ptr.x = ptr.y = -9999; });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => { vis = en[0].isIntersecting; if (vis) start(); }).observe(cv);
    } else { vis = true; start(); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  }
  Particulas($('#cv-hero'), S.vw < 640 ? 40 : 90, true);
  Particulas($('#cv-cierre'), 30, false);

  /* confeti dorado al enviar */
  function confeti(origen) {
    if (REDUCE) return;
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9998;pointer-events:none';
    document.body.append(cv);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth, H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ox = origen ? origen.left + origen.width / 2 : W / 2;
    const oy = origen ? origen.top + origen.height / 2 : H / 2;
    const cols = ['#F7E4A6', '#D4A64A', '#F4DE9E', '#E8B4A0', '#9C6F1E'];
    const ps = Array.from({ length: 140 }, () => {
      const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9;
      return { x: ox, y: oy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4, w: 4 + Math.random() * 5, h: 8 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[(Math.random() * cols.length) | 0] };
    });
    const t0 = performance.now();
    (function f(now) {
      const t = now - t0;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = clamp(1 - (t - 600) / 500, 0, 1);
      ps.forEach((p) => {
        p.vy += 0.3; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (t < 1150) requestAnimationFrame(f); else cv.remove();
    })(t0);
  }

  /* =========================================================
     ROTADOR del hero
     ========================================================= */
  const rotEl = $('#rot');
  const rotWords = ['bautizos', 'cumpleaños', 'revelaciones de género', 'bienvenidas escolares', 'eventos empresariales', 'aniversarios'];
  let rw = 0;
  if (rotEl && rotEl.animate && !REDUCE) {
    setInterval(() => {
      if (document.hidden) return;
      const out = rotEl.animate(
        [{ transform: 'translateY(0)', opacity: 1, filter: 'blur(0px)' }, { transform: 'translateY(-60%)', opacity: 0, filter: 'blur(6px)' }],
        { duration: 350, easing: 'ease-in', fill: 'forwards' });
      out.onfinish = () => {
        rw = (rw + 1) % rotWords.length;
        rotEl.textContent = rotWords[rw];
        rotEl.animate(
          [{ transform: 'translateY(60%)', opacity: 0, filter: 'blur(6px)' }, { transform: 'translateY(0)', opacity: 1, filter: 'blur(0px)' }],
          { duration: 450, easing: 'cubic-bezier(.2,.7,.1,1)' });
        out.cancel();
      };
    }, 2400);
  }

  /* =========================================================
     WHATSAPP FLOTANTE: globo
     ========================================================= */
  const wafab = $('#wafab');
  if (wafab && HAS_WA) {
    setTimeout(() => {
      wafab.classList.add('show-tip');
      setTimeout(() => wafab.classList.remove('show-tip'), 6000);
    }, 6500);
  }

  /* =========================================================
     FAQ animado
     ========================================================= */
  $$('.faq details').forEach((d) => {
    const s = $('summary', d);
    if (!s) return;
    s.addEventListener('click', (e) => {
      e.preventDefault();
      if (d.classList.contains('is-open')) {
        d.classList.remove('is-open');
        setTimeout(() => { if (!d.classList.contains('is-open')) d.open = false; }, 520);
      } else {
        d.open = true;
        requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
      }
    });
  });

  /* =========================================================
     ARMA TU EVENTO (asistente de 3 pasos)
     ========================================================= */
  const form = $('#wiz');
  if (form) {
    const steps = $$('.step', form);
    const bar = $('#wiz-bar'), nTxt = $('#wiz-n'), msg = $('#wiz-msg');
    const prev = $('#wiz-prev'), next = $('#wiz-next'), send = $('#wiz-send');
    const bubble = $('#bubble');
    const fNombre = $('#f-nombre'), fFecha = $('#f-fecha'), fInv = $('#f-inv'), fMsg = $('#f-msg');
    let cur = 1;

    if (!HAS_WA) {
      const nowa = $('#wiz-nowa');
      if (nowa) nowa.hidden = false;
      if (send) { send.disabled = true; send.style.opacity = '.5'; send.style.pointerEvents = 'none'; }
      $$('input,textarea', form).forEach((el) => { el.disabled = true; });
      if (next) next.disabled = true;
    }

    const tipo = () => { const c = form.querySelector('input[name="tipo"]:checked'); return c ? c.value : ''; };
    const necs = () => $$('input[name="nec"]:checked', form).map((i) => i.value);

    function fechaBonita(v) {
      if (!v) return '';
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
      return m ? m[3] + '/' + m[2] + '/' + m[1] : v;
    }
    function armar(preview) {
      const nombre = fNombre.value.trim() || (preview ? '[tu nombre]' : '');
      const t = tipo();
      const lines = [];
      lines.push('Hola, soy ' + nombre + '. ' + (t ? 'Quiero organizar un evento ' + t.toLowerCase() + '.' : 'Quiero información para organizar un evento.'));
      const ns = necs();
      if (ns.length) lines.push('Necesito: ' + ns.join(', ') + '.');
      if (fFecha.value) lines.push('Fecha aproximada: ' + fechaBonita(fFecha.value) + '.');
      if (fInv.value) lines.push('Invitados aprox.: ' + fInv.value + '.');
      if (fMsg.value.trim()) lines.push('Detalles: ' + fMsg.value.trim());
      return lines.join('\n');
    }

    let typeId = 0;
    function typeTo(text) {
      if (!bubble) return;
      if (REDUCE) { bubble.textContent = text; return; }
      const id = ++typeId;
      const old = bubble.textContent;
      let i = 0;
      while (i < old.length && i < text.length && old[i] === text[i]) i++;
      const total = Math.min(700, Math.max(150, (text.length - i) * 14));
      const t0 = performance.now();
      bubble.classList.add('typing');
      (function step(now) {
        if (id !== typeId) return;
        const p = clamp((now - t0) / total, 0, 1);
        bubble.textContent = text.slice(0, i + Math.round((text.length - i) * p));
        if (p < 1) requestAnimationFrame(step); else bubble.classList.remove('typing');
      })(t0);
    }
    const refresh = () => typeTo(armar(true));

    function show(n, back) {
      cur = n;
      steps.forEach((s) => {
        const on = Number(s.dataset.step) === n;
        s.classList.toggle('is-on', on);
        s.classList.toggle('back', !!back && on);
      });
      if (bar) bar.style.width = (n / 3 * 100) + '%';
      if (nTxt) nTxt.textContent = n;
      if (prev) prev.hidden = n === 1;
      if (next) next.hidden = n === 3;
      if (send) send.hidden = n !== 3;
      if (msg) msg.textContent = '';
    }

    if (next) next.addEventListener('click', () => {
      if (cur === 1 && !tipo()) { msg.textContent = 'Elige qué vas a celebrar para continuar.'; return; }
      if (cur === 2 && !necs().length) { msg.textContent = 'Elige al menos una opción para continuar.'; return; }
      show(Math.min(3, cur + 1), false);
    });
    if (prev) prev.addEventListener('click', () => show(Math.max(1, cur - 1), true));
    form.addEventListener('change', refresh);
    form.addEventListener('input', () => { fNombre.classList.remove('err'); refresh(); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!HAS_WA) { msg.textContent = 'El envío por WhatsApp no está disponible por ahora.'; return; }
      if (!fNombre.value.trim()) {
        fNombre.classList.add('err');
        msg.textContent = 'Cuéntanos tu nombre para poder responderte.';
        fNombre.focus();
        return;
      }
      msg.textContent = '¡Listo! Abriendo WhatsApp con tu idea…';
      confeti(send.getBoundingClientRect());
      const w = window.open(waUrl(armar(false)), '_blank');
      if (w) { try { w.opener = null; } catch (_) { /* noop */ } } else { window.location.href = waUrl(armar(false)); }
    });

    /* preselección desde otros CTA */
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('[data-evento],[data-servicio]');
      if (!a || !HAS_WA) return;
      if (a.dataset.evento) {
        const r = form.querySelector('input[name="tipo"][value="' + a.dataset.evento + '"]');
        if (r) r.checked = true;
      }
      if (a.dataset.servicio) {
        const c = form.querySelector('input[name="nec"][value="' + a.dataset.servicio + '"]');
        if (c) c.checked = true;
      }
      show(tipo() ? 2 : 1, false);
      refresh();
    });

    show(1, false);
    refresh();
  }

  /* =========================================================
     BUCLE ÚNICO DE SCROLL (rAF)
     ========================================================= */
  let lastY = window.scrollY;
  let lastNow = performance.now();
  function frame(now) {
    const y = window.scrollY;
    const dv = y - lastY;
    lastY = y;
    S.y = y;
    S.v = lerp(S.v, dv, 0.18);
    if (Math.abs(S.v) < 0.01) S.v = 0;
    const dt = Math.min(0.05, (now - lastNow) / 1000 || 0.016);
    lastNow = now;

    tareaHeader(y, dv);
    tareaManifiesto();
    tareaMundos();
    tareaCine();
    tareaParallax();
    tareaMarquee();
    tareaHilo(false);
    tareaAnillo(dt);
    tareaHero();
    tareaCierre();
    tareaHalo();
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', () => {
    S.vh = window.innerHeight;
    S.vw = window.innerWidth;
    buildHilo();
  });

  /* el bucle arranca una sola vez; el hilo y la marquesina se calculan al cargar */
  requestAnimationFrame(frame);
  initMarquee();
  buildHilo();
  window.addEventListener('load', () => { initMarquee(); buildHilo(); geo(); setTimeout(buildHilo, 600); });
  setTimeout(() => { if (!hL) buildHilo(); }, 2500);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildHilo);
})();

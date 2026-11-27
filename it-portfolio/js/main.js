/* main.js — nav, typing, star canvas, contact form */

/* ---- NAV SCROLL ---- */
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 10);
}, { passive: true });

/* ---- MOBILE NAV ---- */
const toggle   = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

toggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  nav.classList.toggle('menu-open', open);
});
navLinks.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    navLinks.classList.remove('open');
    nav.classList.remove('menu-open');
  });
});

/* ---- TYPING EFFECT ---- */
const rolesByLang = {
  en: ['Full-stack Web Developer', 'Next.js · TypeScript · Python', 'Bilingual EN / 日本語', 'IT Student in Osaka, Japan'],
  ja: ['フルスタックWeb開発者', 'Next.js · TypeScript · Python', '日本語 / English 対応', '大阪のIT学生'],
};
const currentRoles = () => rolesByLang[document.documentElement.lang === 'ja' ? 'ja' : 'en'];
let ri = 0, ci = 0, del = false;
const roleEl = document.getElementById('typedText');

function type() {
  const roles = currentRoles();
  if (ri >= roles.length) ri = 0;
  const cur = roles[ri];
  if (!roleEl) return;
  roleEl.textContent = del ? cur.slice(0, ci - 1) : cur.slice(0, ci + 1);
  del ? ci-- : ci++;

  let wait = del ? 50 : 90;
  if (!del && ci === cur.length)  { wait = 2500; del = true; }
  else if (del && ci === 0)        { del = false; ri = (ri + 1) % roles.length; wait = 350; }
  setTimeout(type, wait);
}
/* Called from animations.js after hero entrance */
window._startTyping = type;

/* ---- HERO SHOWCASE (live projects carousel) ---- */
(function initStage() {
  const stage = document.querySelector('.hero-stage');
  if (!stage) return;
  const slides = [...stage.querySelectorAll('.stage-slide')];
  const tabs = [...stage.querySelectorAll('.stage-tab')];
  const INTERVAL = 6000;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0, timer = null, hovering = false;
  stage.style.setProperty('--stage-interval', INTERVAL + 'ms');
  if (reduce) stage.classList.add('is-static');

  function show(next) {
    next = (next + slides.length) % slides.length;
    if (next === current) return;
    const prev = slides[current];
    prev.classList.add('is-leaving');
    setTimeout(() => prev.classList.remove('is-leaving'), 900);
    slides.forEach((s, i) => {
      const on = i === next;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', String(!on));
      s.querySelectorAll('a').forEach(a => { a.tabIndex = on ? 0 : -1; });
      tabs[i].classList.toggle('is-active', on);
      tabs[i].setAttribute('aria-selected', String(on));
    });
    current = next;
  }
  function stop() { clearInterval(timer); timer = null; }
  function start() {
    stop();
    if (reduce || document.hidden || hovering) return;
    timer = setInterval(() => show(current + 1), INTERVAL);
  }
  /* restart the active progress bar after a pause */
  function replayBar() {
    const bar = tabs[current];
    bar.classList.remove('is-active'); void bar.offsetWidth; bar.classList.add('is-active');
  }

  slides.forEach((s, i) => s.querySelectorAll('a').forEach(a => { a.tabIndex = i === 0 ? 0 : -1; }));
  tabs.forEach((tab, i) => tab.addEventListener('click', () => { show(i); replayBar(); start(); }));
  stage.querySelector('.stage-tabs').addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    show(current + (e.key === 'ArrowRight' ? 1 : -1));
    tabs[current].focus(); replayBar(); start();
  });
  stage.addEventListener('mouseenter', () => { hovering = true; stage.classList.add('is-paused'); stop(); });
  stage.addEventListener('mouseleave', () => { hovering = false; stage.classList.remove('is-paused'); replayBar(); start(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) replayBar(); start(); });
  let sx = null;
  stage.addEventListener('touchstart', e => { sx = e.changedTouches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) { show(current + (dx < 0 ? 1 : -1)); replayBar(); start(); }
  }, { passive: true });
  /* Hidden slides are lazy; once the page has loaded, fetch them so each one is ready before it slides in. */
  const warm = () => stage.querySelectorAll('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
  if (document.readyState === 'complete') warm(); else window.addEventListener('load', warm, { once: true });
  requestAnimationFrame(replayBar);
  start();
})();

/* ---- STAR CANVAS (Space Game card) ---- */
(function initStars() {
  const canvas = document.getElementById('starsCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let stars = [], raf;

  function resize() {
    canvas.width  = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    stars = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.1 + 0.2,
      s: Math.random() * 0.28 + 0.04,
      a: Math.random() * 0.55 + 0.2,
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    stars.forEach(s => {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${s.a})`;
      ctx.fill();
      s.x -= s.s;
      if (s.x < 0) { s.x = canvas.width; s.y = Math.random() * canvas.height; }
    });
    raf = requestAnimationFrame(draw);
  }

  resize();
  draw();
  window.addEventListener('resize', resize, { passive: true });

  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { if (!raf) draw(); }
    else { cancelAnimationFrame(raf); raf = null; }
  }, { threshold: 0.1 }).observe(canvas);
})();

/* ---- LANGUAGE TOGGLE ---- */
function applyItLanguage(lang) {
  document.querySelectorAll('[data-en]').forEach(el => {
    el.innerHTML = lang === 'en' ? el.dataset.en : el.dataset.jp;
  });
  document.querySelectorAll('[data-label-en]').forEach(el => {
    el.setAttribute('aria-label', lang === 'en' ? el.dataset.labelEn : el.dataset.labelJp);
  });
  const btn = document.getElementById('itLangToggle');
  if (btn) btn.textContent = lang === 'en' ? '日本語' : 'English';
  document.documentElement.lang = lang === 'en' ? 'en' : 'ja';
}

let itCurrentLang = localStorage.getItem('itLang') || 'en';
applyItLanguage(itCurrentLang);

function toggleItLang() {
  itCurrentLang = itCurrentLang === 'en' ? 'jp' : 'en';
  localStorage.setItem('itLang', itCurrentLang);
  applyItLanguage(itCurrentLang);
}

const itLangToggle = document.getElementById('itLangToggle');
if (itLangToggle) itLangToggle.addEventListener('click', toggleItLang);

/* ---- CONTACT FORM (Formspree AJAX) ---- */
const form    = document.getElementById('contactForm');
const submitB = document.getElementById('submitBtn');
const status  = document.getElementById('formStatus');

if (form) {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    submitB.textContent = 'Sending…';
    submitB.disabled    = true;
    status.textContent  = '';
    status.className    = 'form-status';

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        status.textContent = "Sent! I'll get back to you soon.";
        status.className   = 'form-status ok';
        form.reset();
      } else throw new Error();
    } catch {
      status.textContent = 'Something went wrong. Email me directly: prashant.captures.photo@gmail.com';
      status.className   = 'form-status err';
    } finally {
      submitB.textContent = 'Send Message';
      submitB.disabled    = false;
    }
  });
}

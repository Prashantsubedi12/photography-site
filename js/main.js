/* Shared photography navigation, language controls and homepage slideshow. */
const navbar = document.querySelector('.navbar');
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');
const mobileNav = window.matchMedia('(max-width: 1200px)');

function setMenu(open, restoreFocus = false) {
  navLinks.classList.toggle('nav-open', open);
  hamburger.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('menu-open', open);
  if (open) navLinks.querySelector('a').focus();
  if (restoreFocus) hamburger.focus();
}

hamburger.addEventListener('click', () => setMenu(!navLinks.classList.contains('nav-open')));
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
mobileNav.addEventListener('change', () => setMenu(false));

document.addEventListener('keydown', event => {
  if (!navLinks.classList.contains('nav-open')) return;
  if (event.key === 'Escape') {
    setMenu(false, true);
  } else if (event.key === 'Tab') {
    const controls = [document.getElementById('langFloat'), hamburger, ...navLinks.querySelectorAll('a')];
    const current = controls.indexOf(document.activeElement);
    const next = current + (event.shiftKey ? -1 : 1);
    event.preventDefault();
    controls[(next + controls.length) % controls.length].focus();
  }
});

const langButtons = [document.getElementById('langToggle'), document.getElementById('langFloat')].filter(Boolean);
const defaultLang = document.documentElement.lang === 'ja' ? 'jp' : 'en';

function storedLanguage() {
  try { return localStorage.getItem('lang'); } catch { return null; }
}

function storeLanguage(lang) {
  try { localStorage.setItem('lang', lang); } catch { /* Language still works for this page. */ }
}

const urlLang = new URLSearchParams(location.search).get('lang');
let currentLang = urlLang === 'ja' ? 'jp' : urlLang === 'en' ? 'en' : storedLanguage();
if (currentLang !== 'en' && currentLang !== 'jp') currentLang = defaultLang;
if (urlLang === 'ja' || urlLang === 'en') storeLanguage(currentLang);

function applyLanguage(lang) {
  document.documentElement.lang = lang === 'jp' ? 'ja' : 'en';
  document.querySelectorAll('[data-en][data-jp]').forEach(el => {
    el.textContent = el.dataset[lang];
  });
  const suffix = lang === 'jp' ? 'Jp' : 'En';
  document.querySelectorAll('[data-placeholder-en]').forEach(el => {
    el.placeholder = el.dataset['placeholder' + suffix];
  });
  document.querySelectorAll('[data-label-en]').forEach(el => {
    el.setAttribute('aria-label', el.dataset['label' + suffix]);
  });
  document.querySelectorAll('[data-href-en]').forEach(el => {
    el.href = el.dataset['href' + suffix];
  });
  langButtons.forEach(button => {
    button.textContent = lang === 'jp' ? 'EN' : '日本語';
    button.lang = lang === 'jp' ? 'en' : 'ja';
    button.setAttribute('aria-label', lang === 'jp' ? 'Read in English' : '日本語で読む');
  });
  document.dispatchEvent(new Event('site:language'));
}

hamburger.setAttribute('aria-controls', navLinks.id);
hamburger.setAttribute('aria-expanded', 'false');
hamburger.dataset.labelEn = 'Menu';
hamburger.dataset.labelJp = 'メニュー';
navbar.querySelectorAll('a.active').forEach(link => {
  if (new URL(link.href).pathname === location.pathname) link.setAttribute('aria-current', 'page');
});

applyLanguage(currentLang);
langButtons.forEach(button => button.addEventListener('click', () => {
  currentLang = currentLang === 'en' ? 'jp' : 'en';
  storeLanguage(currentLang);
  if (urlLang === 'ja' || urlLang === 'en') {
    const url = new URL(location.href);
    url.searchParams.set('lang', currentLang === 'jp' ? 'ja' : 'en');
    history.replaceState(null, '', url);
  }
  applyLanguage(currentLang);
}));

(() => {
  const hero = document.getElementById('hero');
  if (!hero) return;
  const slides = [...hero.querySelectorAll('.hero-slide')];
  const dots = [...hero.querySelectorAll('.hero-dot')];
  let current = 0;

  function select(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('active', i === current);
      slide.setAttribute('aria-hidden', String(i !== current));
      if (i === current) slide.querySelector('img').hidden = false;
      dots[i].classList.toggle('active', i === current);
      dots[i].setAttribute('aria-pressed', String(i === current));
    });
  }

  dots.forEach((dot, index) => dot.addEventListener('click', () => select(index)));
  hero.querySelector('.hero-dots').addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    select(current + (event.key === 'ArrowRight' ? 1 : -1));
    dots[current].focus();
  });

  let start;
  hero.addEventListener('touchstart', event => { start = event.changedTouches[0]; }, { passive: true });
  hero.addEventListener('touchend', event => {
    if (!start) return;
    const touch = event.changedTouches[0];
    const x = touch.clientX - start.clientX;
    const y = touch.clientY - start.clientY;
    if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y)) select(current + (x < 0 ? 1 : -1));
    start = undefined;
  }, { passive: true });
  select(0);
})();

/* Short editorial transitions with a static fallback. */
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const title = document.querySelector('.hero-title');
    if (title) gsap.from(title, { y: 14, duration: 0.6, ease: 'power2.out', clearProps: 'transform' });

    document.querySelectorAll('.featured-grid, .about-snippet-img, .portfolio-grid').forEach(element => {
      gsap.from(element, {
        y: 16,
        duration: 0.55,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: element, start: 'top 90%', once: true },
      });
    });
  });
})();

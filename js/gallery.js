/* Responsive photo viewer shared by the three photography galleries. */
(() => {
  const dialog = document.getElementById('lightbox');
  if (!dialog?.showModal) return;

  const image = document.getElementById('lightboxImg');
  const counter = document.getElementById('lightboxCounter');
  const items = [...document.querySelectorAll('.masonry-item')];
  let current = 0;
  let trigger;
  let touchStart;

  function show(index) {
    current = (index + items.length) % items.length;
    const thumbnail = items[current].querySelector('img');
    const ratio = Number(thumbnail.getAttribute('width')) / Number(thumbnail.getAttribute('height'));
    image.sizes = `min(92vw, ${85 * ratio}vh)`;
    image.srcset = thumbnail.srcset;
    image.src = items[current].href;
    image.alt = thumbnail.alt;
    counter.textContent = `${current + 1} / ${items.length}`;
  }

  items.forEach((item, index) => {
    item.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = item;
      dialog.showModal();
      document.body.classList.add('lightbox-open');
      show(index);
    });
  });

  dialog.addEventListener('close', () => {
    document.body.classList.remove('lightbox-open');
    trigger?.focus({ preventScroll: true });
  });

  document.getElementById('lightboxClose').addEventListener('click', () => dialog.close());
  document.getElementById('lightboxPrev').addEventListener('click', () => show(current - 1));
  document.getElementById('lightboxNext').addEventListener('click', () => show(current + 1));
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(current + (event.key === 'ArrowRight' ? 1 : -1));
  });

  image.addEventListener('touchstart', event => { touchStart = event.changedTouches[0]; }, { passive: true });
  image.addEventListener('touchend', event => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const x = touch.clientX - touchStart.clientX;
    const y = touch.clientY - touchStart.clientY;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y)) show(current + (x < 0 ? 1 : -1));
    touchStart = undefined;
  }, { passive: true });
})();

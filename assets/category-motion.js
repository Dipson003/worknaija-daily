(() => {
  const grid = document.getElementById('categoryGrid');
  if (!grid) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const indexCards = () => [...grid.querySelectorAll('.cat')].forEach((card, i) => card.style.setProperty('--cat-i', Math.min(i, 11)));
  indexCards();
  new MutationObserver(indexCards).observe(grid, { childList: true });
  if (reduced || !('IntersectionObserver' in window)) {
    grid.classList.add('catMotionIn');
    return;
  }
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      grid.classList.add('catMotionIn');
      observer.disconnect();
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  observer.observe(grid);
})();

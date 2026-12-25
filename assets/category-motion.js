(() => {
  const grid = document.getElementById('categoryGrid');
  if (!grid) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let revealed = false;

  const wrapCount = card => {
    const count = card.querySelector('.catCount');
    if (!count || count.querySelector('.catNum')) return;
    const match = count.textContent.match(/^(\d+)(.*)$/s);
    if (!match) return;
    count.innerHTML = '<span class="catNum">' + match[1] + '</span>' + match[2];
  };

  const animateCount = card => {
    const num = card.querySelector('.catNum');
    if (!num || reduced || num.dataset.counted) return;
    const target = parseInt(num.textContent, 10);
    if (!Number.isFinite(target) || target <= 0) return;
    num.dataset.counted = '1';
    const start = performance.now(), duration = 520;
    const tick = now => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      num.textContent = String(Math.max(1, Math.round(target * eased)));
      if (p < 1) requestAnimationFrame(tick); else num.textContent = String(target);
    };
    requestAnimationFrame(tick);
  };

  const prepare = () => {
    const cards = [...grid.querySelectorAll('.cat')];
    const cols = window.innerWidth <= 760 ? 2 : window.innerWidth <= 1000 ? 3 : 4;
    cards.forEach((card, i) => {
      card.style.setProperty('--cat-i', Math.min(i, 11));
      card.style.setProperty('--cat-col', i % cols);
      wrapCount(card);
      if (revealed) animateCount(card);
      if (card.dataset.motionBound) return;
      card.dataset.motionBound = '1';
      if (finePointer && !reduced) {
        card.addEventListener('pointermove', event => {
          const r = card.getBoundingClientRect();
          const x = (event.clientX - r.left) / r.width;
          const y = (event.clientY - r.top) / r.height;
          card.style.setProperty('--glow-x', (x * 100) + '%');
          card.style.setProperty('--glow-y', (y * 100) + '%');
          card.style.setProperty('--tilt-y', ((x - .5) * 5).toFixed(2) + 'deg');
          card.style.setProperty('--tilt-x', ((.5 - y) * 5).toFixed(2) + 'deg');
        });
        card.addEventListener('pointerleave', () => {
          card.style.setProperty('--tilt-x', '0deg');
          card.style.setProperty('--tilt-y', '0deg');
        });
      }
      if (!reduced) {
        card.addEventListener('pointerdown', event => {
          const r = card.getBoundingClientRect();
          const ripple = document.createElement('span');
          ripple.className = 'catRipple';
          ripple.style.left = (event.clientX - r.left) + 'px';
          ripple.style.top = (event.clientY - r.top) + 'px';
          card.appendChild(ripple);
          setTimeout(() => ripple.remove(), 600);
        });
      }
    });
  };

  prepare();
  new MutationObserver(prepare).observe(grid, { childList: true });
  window.addEventListener('resize', prepare, { passive: true });

  const reveal = () => {
    revealed = true;
    grid.classList.add('catMotionIn');
    [...grid.querySelectorAll('.cat')].forEach((card, i) => {
      setTimeout(() => animateCount(card), reduced ? 0 : i * 58 + 160);
    });
  };
  if (reduced || !('IntersectionObserver' in window)) { reveal(); return; }
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) { reveal(); observer.disconnect(); }
  }, { threshold: 0.10, rootMargin: '0px 0px -4% 0px' });
  observer.observe(grid);
})();

/* ===== Scroll reveals: transform and opacity only, so nothing shifts layout ===== */
(function () {
  const CC = window.CC;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let io = null;

  const SELECTOR = '.sec-head, .case, .bonus, .stats, .hero-actions, .card';

  function observe(el) {
    if (reduce.matches) { el.classList.add('reveal', 'in'); return; }
    el.classList.add('reveal');
    if (io) io.observe(el);
  }

  function refresh() {
    if (!('IntersectionObserver' in window)) return;
    if (!io) {
      io = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    }
    const view = document.querySelector('.view.active');
    if (!view) return;
    view.querySelectorAll(SELECTOR).forEach((el) => {
      if (!el.classList.contains('reveal')) observe(el);
      else if (!el.classList.contains('in') && el.getBoundingClientRect().top < window.innerHeight * 0.9) el.classList.add('in');
    });
  }

  CC.reveal = { refresh };
})();

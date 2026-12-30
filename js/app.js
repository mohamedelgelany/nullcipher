/* ===== الهيكل: التنقل وتحميل الأقسام ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;

  const NAV = [
    { id: 'home', label: 'Overview' },
    { id: 'caesar', label: 'Caesar' },
    { id: 'playfair', label: 'Playfair' },
    { id: 'hill', label: 'Hill' },
    { id: 'des', label: 'DES' },
    { id: 'rsa', label: 'RSA' },
    { id: 'aes', label: 'AES' },
    { id: 'hash', label: 'Hashing' },
    { id: 'cracking', label: 'Cracking' },
    { id: 'tools', label: 'Lab tools' },
    { id: 'game', label: 'Game' },
    { id: 'world', label: 'Cyber City' }
  ];

  CC.start = function () {
  const nav = document.getElementById('nav');
  if (!nav || nav.dataset.started) return;
  nav.dataset.started = '1';
  NAV.forEach(item => {
    const a = document.createElement('a');
    a.href = '#' + item.id;
    a.textContent = item.label;
    a.dataset.id = item.id;
    nav.appendChild(a);
  });

  const rendered = {};
  function show(id) {
    const view = document.getElementById(id) ? id : 'home';
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === view));
    nav.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.dataset.id === view));
    if (!rendered[view] && CC.views[view]) {
      CC.views[view](document.getElementById(view));
      rendered[view] = true;
    }
    const dock = document.getElementById('dock');
    if (dock) dock.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.dataset.dock === view));
    if (CC.reveal) CC.reveal.refresh();
    document.title = view === 'home'
      ? 'Null Cipher — Seven Ciphers and the Attacks That Break Them'
      : (((NAV.find(n => n.id === view) || { label: view === 'video' ? 'Video' : 'Contact' }).label) + ' — Null Cipher');
  }

  function route() { show((location.hash || '#home').slice(1)); }
  window.addEventListener('hashchange', route);
  route();

  // direct navigation that does not depend on hash changes (also works inside a sandboxed frame)
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    if (!document.getElementById(id) || !CC.views[id]) return;
    e.preventDefault();
    show(id);
    try { if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id); } catch (err) {}
    const jump = a.getAttribute('data-jump');
    if (jump) {
      const target = document.getElementById(jump);
      if (target) {
        const y = target.getBoundingClientRect().top + window.scrollY - (window.innerWidth < 640 ? 122 : 78);
        window.scrollTo({ top: Math.max(0, y), behavior: reduce.matches ? 'auto' : 'smooth' });
        target.classList.add('spotlight');
        setTimeout(() => target.classList.remove('spotlight'), 2400);
      }
    }
  });

  // occasional glitch pulse on section headings
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  setInterval(() => {
    if (reduce.matches) return;
    const active = document.querySelector('.view.active .sec-title');
    if (!active || active.classList.contains('glitch')) return;
    active.classList.add('glitch');
    setTimeout(() => active.classList.remove('glitch'), 700);
  }, 7000);

  // the dock retracts while you scroll down through dense panels, and returns on scroll up or when you stop
  const dockEl = document.getElementById('dock');
  if (dockEl) {
    // a dock resting on top of a paragraph gets in the way of reading: fade it until the pointer comes back
    const dockGhost = () => {
      if (dockEl.classList.contains('hidden')) { dockEl.classList.remove('ghost'); return; }
      const r = dockEl.getBoundingClientRect();
      const sel = ['p', 'li', 'h1', 'h2', 'h3', 'h4', 'b', 'strong', 'span', 'button', 'a', 'pre', 'code', 'td', 'th', 'label', 'summary', 'input', 'textarea', 'figcaption', 'small']
        .map(t => '.view.active ' + t).join(',');
      let over = false;
      document.querySelectorAll(sel).forEach(el => {
        if (over) return;
        if (!el.textContent.trim() && el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') return;
        const b = el.getBoundingClientRect();
        if (b.width < 4 || b.height < 4) return;
        if (b.bottom > r.top + 2 && b.top < r.bottom - 2 && b.right > r.left && b.left < r.right) over = true;
      });
      dockEl.classList.toggle('ghost', over);
    };
    let lastY = window.scrollY || 0;
    let idle = null;
    window.addEventListener('scroll', () => {
      const y = window.scrollY || 0;
      if (y > lastY + 8 && y > 260) { dockEl.classList.add('hidden'); dockEl.classList.remove('ghost'); }
      else if (y < lastY - 8) { dockEl.classList.remove('hidden'); dockEl.classList.remove('ghost'); }
      lastY = y;
      clearTimeout(idle);
      idle = setTimeout(() => { dockEl.classList.remove('hidden'); dockGhost(); }, 900);
    }, { passive: true });
    dockEl.addEventListener('pointerenter', () => dockEl.classList.remove('ghost'));
    dockEl.addEventListener('pointerleave', dockGhost);
    window.addEventListener('resize', () => setTimeout(dockGhost, 260), { passive: true });
    document.addEventListener('click', () => setTimeout(dockGhost, 420));
    window.addEventListener('hashchange', () => setTimeout(dockGhost, 420));
    setTimeout(dockGhost, 900);
  }

  // motion toggle: pauses the background, the hero particles and the section pulse
  const btn = document.getElementById('motion-toggle');
  if (btn) btn.addEventListener('click', () => {
    const paused = CC.bg && CC.bg.toggle();
    if (CC.heroFx) CC.heroFx.toggle();
    btn.classList.toggle('paused', !!paused);
    btn.title = paused ? 'Animation paused, click to resume' : 'Pause the animation';
    if (CC.ui && CC.ui.toast) CC.ui.toast(paused ? 'Motion paused' : 'Motion on');
  });
  };

  if (document.getElementById('nav')) CC.start();
})();

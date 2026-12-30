/* ===== Hero effects: drifting lime streaks, soft smoke ===== */
(function () {
  const CC = window.CC;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  let canvas = null, ctx = null, raf = null, last = 0, t = 0, paused = false;
  let W = 0, H = 0, DPR = 1;
  let streaks = [], smoke = [], built = false;

  function build() {
    streaks = [];
    for (let i = 0; i < 5; i++) {
      streaks.push({
        y: Math.random() * H,
        x: -W * 0.4 + Math.random() * W,
        len: W * (0.22 + Math.random() * 0.35),
        speed: 8 + Math.random() * 16,
        alpha: 0.10 + Math.random() * 0.16,
        width: 1 + Math.random() * 1.4
      });
    }
    smoke = [];
    for (let i = 0; i < 3; i++) {
      smoke.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.min(W, H) * (0.35 + Math.random() * 0.35),
        vx: (Math.random() - 0.5) * 6,
        vy: -2 - Math.random() * 4,
        phase: Math.random() * Math.PI * 2
      });
    }
    built = true;
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(320, Math.round(rect.width));
    H = Math.max(280, Math.round(rect.height));
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    built = false;
  }

  function frame(ts) {
    raf = requestAnimationFrame(frame);
    if (!canvas) return;
    if (!last) last = ts;
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    if (paused) return;
    if (!built) build();
    t += dt;

    ctx.clearRect(0, 0, W, H);

    // soft smoke
    for (const s of smoke) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y + s.r < 0) { s.y = H + s.r; s.x = Math.random() * W; }
      if (s.x < -s.r) s.x = W + s.r;
      if (s.x > W + s.r) s.x = -s.r;
      const wobble = 1 + Math.sin(t * 0.25 + s.phase) * 0.06;
      const grd = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * wobble);
      grd.addColorStop(0, 'rgba(163,255,18,0.055)');
      grd.addColorStop(0.55, 'rgba(124,252,0,0.022)');
      grd.addColorStop(1, 'rgba(7,7,7,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * wobble, 0, Math.PI * 2);
      ctx.fill();
    }

    // drifting light streaks
    for (const st of streaks) {
      st.x += st.speed * dt;
      if (st.x > W + st.len) { st.x = -st.len - Math.random() * W * 0.3; st.y = Math.random() * H; }
      const grd = ctx.createLinearGradient(st.x, st.y, st.x + st.len, st.y);
      grd.addColorStop(0, 'rgba(163,255,18,0)');
      grd.addColorStop(0.5, 'rgba(163,255,18,' + st.alpha.toFixed(3) + ')');
      grd.addColorStop(1, 'rgba(163,255,18,0)');
      ctx.strokeStyle = grd;
      ctx.lineWidth = st.width;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x + st.len, st.y + Math.sin(t * 0.3 + st.y) * 6);
      ctx.stroke();
    }

  }

  function mount(host) {
    const el = host.querySelector('#hero-fx');
    if (!el) return;
    canvas = el;
    ctx = canvas.getContext('2d');
    resize();
    window.removeEventListener('resize', resize);
    window.addEventListener('resize', resize);
    if (raf) cancelAnimationFrame(raf);
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  CC.heroFx = {
    mount,
    toggle() {
      paused = !paused;
      if (!paused) last = 0;
      return paused;
    }
  };
})();

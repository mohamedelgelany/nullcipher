/* ===== Animated background: globe, arcs, attacks, code stream =====
   Frame-rate independent: every position is a function of elapsed time,
   interpolated on requestAnimationFrame with a delta-time clock. */
(function () {
  const CC = window.CC;
  let canvas = null, ctx = null;
  // the falling-code layer is drawn on its own canvas at ~20fps and composited every frame,
  // so text rasterisation never sits on the 60fps path
  let rainCanvas = null, rainCtx = null, rainAccum = 0;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  let W = 0, H = 0, DPR = 1, R = 0, cx = 0, cy = 0;
  let paused = false, raf = null, lastTs = 0, t = 0;
  let rot = 0, glow = null;

  const M = Math.PI / 180;
  const CITIES = [
    [30.0, 31.2], [51.5, -0.1], [40.7, -74.0], [35.7, 139.7], [48.9, 2.35],
    [25.2, 55.3], [37.8, -122.4], [-23.5, -46.6], [1.35, 103.8], [55.75, 37.6],
    [28.6, 77.2], [-33.9, 151.2], [19.4, -99.1], [52.5, 13.4], [41.0, 28.98],
    [24.7, 46.7], [31.2, 121.5], [-1.3, 36.8], [33.9, -6.8], [43.2, 76.9]
  ];

  // Pre-computed sphere samples: [lat, lon] pairs per latitude / longitude line
  let latLines = [], lonLines = [];
  let arcs = [], attacks = [], rain = [];
  let px = new Float32Array(0), py = new Float32Array(0), pz = new Float32Array(0);

  const isSmall = () => W < 720;
  const easeInOutSine = (x) => -(Math.cos(Math.PI * x) - 1) / 2;
  const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

  // ---- performance meter (rolling FPS) ----
  let fpsAvg = 60, frames = 0, fpsWindow = 0;

  function buildGeometry() {
    latLines = []; lonLines = [];
    const latStep = isSmall() ? 30 : 20;
    const lonStep = isSmall() ? 36 : 24;
    const latSample = isSmall() ? 12 : 8;
    const lonSample = isSmall() ? 12 : 8;
    for (let lat = -60; lat <= 60; lat += latStep) {
      const pts = [];
      for (let lon = -180; lon <= 180; lon += latSample) pts.push([lat, lon]);
      latLines.push(pts);
    }
    for (let lon = -180; lon < 180; lon += lonStep) {
      const pts = [];
      for (let lat = -88; lat <= 88; lat += lonSample) pts.push([lat, lon]);
      lonLines.push(pts);
    }
    const maxPts = latLines.reduce((n, l) => n + l.length, 0) + lonLines.reduce((n, l) => n + l.length, 0);
    px = new Float32Array(maxPts); py = new Float32Array(maxPts); pz = new Float32Array(maxPts);
  }

  function buildRain() {
    rain = [];
    const cols = Math.min(isSmall() ? 8 : 14, Math.floor(W / 56));
    for (let i = 0; i < cols; i++) {
      rain.push({
        x: Math.random() * W,
        y: Math.random() * H,
        speed: 22 + Math.random() * 34,
        len: 7 + Math.floor(Math.random() * 10),
        seed: Math.random() * 100
      });
    }
  }

  function buildArcs() {
    arcs = [];
    const n = isSmall() ? 4 : 8;
    for (let i = 0; i < n; i++) {
      const a = Math.floor(Math.random() * CITIES.length);
      let b = Math.floor(Math.random() * CITIES.length);
      if (b === a) b = (a + 3) % CITIES.length;
      arcs.push({ a, b, phase: Math.random(), speed: 0.10 + Math.random() * 0.12, cool: i > 4 });
    }
    attacks = [];
    for (let i = 0; i < 1; i++) attacks.push(newAttack(true));
  }

  function newAttack(first) {
    return {
      target: Math.floor(Math.random() * CITIES.length),
      start: first ? -Math.random() * 4 : 0,
      dur: 0.85 + Math.random() * 0.6,
      hold: 1.6 + Math.random() * 4,
      angle: Math.random() * Math.PI * 2
    };
  }

  function setup() {
    if (!canvas) return;
    DPR = Math.min(window.devicePixelRatio || 1, 1.25);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    R = Math.min(W, H) * (isSmall() ? 0.36 : 0.38);
    cx = W * (isSmall() ? 0.5 : 0.68);
    cy = H * 0.42;
    glow = ctx.createRadialGradient(cx, cy, R * 0.15, cx, cy, R * 1.3);
    glow.addColorStop(0, 'rgba(163,255,18,0.07)');
    glow.addColorStop(0.65, 'rgba(124,252,0,0.10)');
    glow.addColorStop(1, 'rgba(7,7,7,0)');
    buildGeometry();
    buildRain();
    buildRainLayer();
    buildArcs();
  }

  // project one sphere point with the current rotation, writing into the shared buffers
  function project(i, lat, lon, rad) {
    const la = lat * M, lo = lon * M + rot;
    const cl = Math.cos(la);
    px[i] = cx + Math.cos(lo) * cl * rad;
    py[i] = cy - Math.sin(la) * rad;
    pz[i] = Math.cos(lo) * cl;
  }

  function drawGlobe() {
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 1;
    let idx = 0;
    for (const line of latLines) {
      ctx.beginPath();
      let started = false;
      for (const [lat, lon] of line) {
        project(idx, lat, lon, R);
        if (pz[idx] < -0.05) { started = false; idx++; continue; }
        if (!started) { ctx.moveTo(px[idx], py[idx]); started = true; }
        else ctx.lineTo(px[idx], py[idx]);
        idx++;
      }
      ctx.strokeStyle = 'rgba(163,255,18,0.10)';
      ctx.stroke();
    }
    for (const line of lonLines) {
      ctx.beginPath();
      let started = false;
      for (const [lat, lon] of line) {
        project(idx, lat, lon, R);
        if (pz[idx] < -0.05) { started = false; idx++; continue; }
        if (!started) { ctx.moveTo(px[idx], py[idx]); started = true; }
        else ctx.lineTo(px[idx], py[idx]);
        idx++;
      }
      ctx.strokeStyle = 'rgba(163,255,18,0.07)';
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(163,255,18,0.13)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(163,255,18,0.55)';
    for (const [lat, lon] of CITIES) {
      project(0, lat, lon, R);
      if (pz[0] < 0.02) continue;
      ctx.beginPath();
      ctx.arc(px[0], py[0], 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawArcs(dt) {
    const trail = 5;
    for (const arc of arcs) {
      const A = CITIES[arc.a], B = CITIES[arc.b];
      project(0, A[0], A[1], R);
      const ax = px[0], ay = py[0], az = pz[0];
      project(1, B[0], B[1], R);
      const bx = px[1], by = py[1], bz = pz[1];
      if (az < -0.1 || bz < -0.1) continue;
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      const dx = mx - cx, dy = my - cy;
      const lift = 1 + 0.5 * Math.min(1, Math.hypot(dx, dy) / R);
      const qx = cx + dx * lift, qy = cy + dy * lift;

      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(qx, qy, bx, by);
      ctx.strokeStyle = 'rgba(163,255,18,0.09)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // packet travels with a sine ease in/out, with a fading trail behind it
      arc.phase = (arc.phase + arc.speed * dt) % 1;
      const travel = easeInOutSine(arc.phase);
      for (let k = trail; k >= 0; k--) {
        const tt = Math.max(0, travel - k * 0.022);
        const u = 1 - tt;
        const X = u * u * ax + 2 * u * tt * qx + tt * tt * bx;
        const Y = u * u * ay + 2 * u * tt * qy + tt * tt * by;
        const alpha = (1 - k / (trail + 1)) * 0.75;
        ctx.fillStyle = k === 0 ? 'rgba(163,255,18,' + (alpha * 0.9) + ')' : 'rgba(124,252,0,' + alpha * 0.45 + ')';
        ctx.beginPath();
        ctx.arc(X, Y, k === 0 ? 2.1 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawAttacks(dt) {
    for (const at of attacks) {
      if (at.start < 0) { at.start = Math.min(0, at.start + dt); continue; }
      if (at.hold > 0 && at.dur >= 1) {
        // waiting between strikes
        at.hold -= dt;
        if (at.hold > 0) continue;
        at.dur = 0;
      }
      at.dur += dt / (0.9 + 0.5);
      const p = Math.min(1, at.dur);
      const [lat, lon] = CITIES[at.target];
      project(0, lat, lon, R);
      const tx = px[0], ty = py[0];
      const sx = cx + Math.cos(at.angle) * R * 2.2;
      const sy = cy + Math.sin(at.angle) * R * 2.2;
      const e = easeOutCubic(p);
      const hx = sx + (tx - sx) * e, hy = sy + (ty - sy) * e;

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(hx, hy);
      ctx.strokeStyle = 'rgba(163,255,18,' + (0.22 * (1 - p * 0.45)) + ')';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = 'rgba(163,255,18,0.85)';
      ctx.beginPath();
      ctx.arc(hx, hy, 2.4, 0, Math.PI * 2);
      ctx.fill();

      if (p >= 1) {
        const k = Math.min(1, (at.dur - 1) * 3);
        if (k < 1) {
          ctx.beginPath();
          ctx.arc(tx, ty, 4 + k * 16, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(163,255,18,' + (0.30 * (1 - k)) + ')';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else {
          Object.assign(at, newAttack(false), { hold: 2 + Math.random() * 4 });
        }
      }
    }
  }

  function buildRainLayer() {
    rainCanvas = document.createElement('canvas');
    rainCanvas.width = Math.round(W * DPR);
    rainCanvas.height = Math.round(H * DPR);
    rainCtx = rainCanvas.getContext('2d');
    rainCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    rainCtx.font = '13px "JetBrains Mono",Consolas,monospace';
    rainAccum = 1;
  }

  function drawRain(dt) {
    for (const col of rain) {
      col.y += col.speed * dt;
      if (col.y - col.len * 15 > H) { col.y = -Math.random() * 220; col.x = Math.random() * W; }
      for (let i = 0; i < col.len; i++) {
        const y = col.y - i * 15;
        if (y < -18 || y > H + 18) continue;
        const code = 48 + ((Math.floor(y / 15) + i * 7 + col.seed * 13) % 42);
        const a = i === 0 ? 0.40 : 0.18 * (1 - i / col.len);
        rainCtx.fillStyle = i === 0 ? 'rgba(163,255,18,' + (a * 0.75) + ')' : 'rgba(255,255,255,' + (a * 0.45) + ')';
        rainCtx.fillText(String.fromCharCode(code), col.x, y);
      }
    }
  }

  function updateRainLayer(dt) {
    if (!rainCtx) return;
    rainAccum += dt;
    if (rainAccum < 0.05) return;      // ~20 updates per second is plenty for a slow stream
    rainCtx.clearRect(0, 0, W, H);
    drawRain(rainAccum);
    rainAccum = 0;
  }

  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    updateRainLayer(dt);
    if (rainCanvas) ctx.drawImage(rainCanvas, 0, 0, W, H);
    drawGlobe();
    drawArcs(dt);
    drawAttacks(dt);
  }

  function loop(ts) {
    raf = requestAnimationFrame(loop);
    if (!lastTs) lastTs = ts;
    let dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (!(dt > 0)) dt = 1 / 60;
    dt = Math.min(dt, 1 / 20);          // clamp so a stall never jumps the scene
    t += dt;
    rot += dt * 0.075;
    draw(dt);

    // rolling fps
    frames++;
    fpsWindow += dt;
    if (fpsWindow >= 0.5) { fpsAvg = frames / fpsWindow; frames = 0; fpsWindow = 0; }
  }

  function start() {
    if (raf || reduce.matches) return;
    lastTs = 0;
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  CC.startBg = function () {
    canvas = document.getElementById('bg');
    if (!canvas || canvas.dataset.started) return;
    canvas.dataset.started = '1';
    ctx = canvas.getContext('2d', { alpha: true });
    setup();
    window.addEventListener('resize', () => { setup(); if (reduce.matches || paused) draw(1 / 60); }, { passive: true });
    if (reduce.matches) draw(1 / 60);
    else start();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (!paused) start();
    });
  };

  CC.bg = {
    toggle() {
      paused = !paused;
      if (paused) stop();
      else start();
      return paused;
    },
    isPaused: () => paused,
    fps: () => Math.round(fpsAvg)
  };

  if (document.getElementById('bg')) CC.startBg();
})();

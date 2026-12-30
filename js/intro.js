/* ===== مقدمة: مفتاح يدخل القفل ويفتحه ثم تنفتح الواجهة + ميلان العنوان ثلاثي الأبعاد ===== */
(function () {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) return;

  // no intro for automated tests, or when opening an inner section directly
  if (navigator.webdriver || (location.hash && location.hash !== '#home')) return;

  const el = document.createElement('div');
  el.className = 'intro';
  el.innerHTML = `
    <div class="intro-door left"></div><div class="intro-door right"></div>
    <div class="intro-stage" aria-hidden="true">
      <svg viewBox="0 0 320 260">
        <defs><clipPath id="intro-clip"><rect x="-200" y="0" width="420" height="260"/></clipPath></defs>
        <path class="shackle" d="M180 122V80a40 40 0 0 1 80 0v42"/>
        <rect class="body" x="150" y="112" width="140" height="124" rx="20"/>
        <g class="hole"><circle cx="220" cy="166" r="14"/><rect x="214" y="170" width="12" height="32" rx="3"/></g>
        <g clip-path="url(#intro-clip)"><g class="key-slide"><g class="key-turn">
          <circle cx="86" cy="170" r="27"/>
          <path d="M113 170H226M190 170v18M207 170v13"/>
        </g></g></g>
      </svg>
      <p class="intro-status"><span>Locked</span><span>Unlocked</span></p>
    </div>
    <button type="button" class="intro-skip">Skip intro</button>`;
  // fill both doors with random ciphertext
  const chars = '0123456789ABCDEF#$%&*+=<>?';
  el.querySelectorAll('.intro-door').forEach(door => {
    const code = document.createElement('pre');
    code.className = 'intro-code';
    code.setAttribute('aria-hidden', 'true');
    code.textContent = Array.from({ length: 110 }, () =>
      Array.from({ length: 140 }, (_, i) => i % 9 === 8 ? ' ' : chars[Math.random() * chars.length | 0]).join('')
    ).join('\n');
    door.appendChild(code);
  });
  document.body.prepend(el);
  document.documentElement.classList.add('intro-lock');

  let done = false;
  const timers = [];
  function finish() {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    document.documentElement.classList.remove('intro-lock');
    document.removeEventListener('keydown', onKey);
    el.remove();
  }
  function onKey(e) { if (e.key === 'Escape') finish(); }
  document.addEventListener('keydown', onKey);
  el.querySelector('.intro-skip').addEventListener('click', finish);
  timers.push(setTimeout(() => el.classList.add('open'), 3000), setTimeout(finish, 4100));
})();

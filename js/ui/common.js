/* ===== أدوات الواجهة المشتركة ===== */
(function () {
  const CC = window.CC;
  CC.views = CC.views || {};

  const esc = (s) => CC.util.escapeHtml(s == null ? '' : s);

  function html(str) {
    const t = document.createElement('template');
    t.innerHTML = str.trim();
    return t.content.firstElementChild;
  }

  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
  }

  function copy(text) {
    const done = () => toast('Copied');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
    function fallback() {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch (e) { toast('Copying is blocked in this browser'); }
    }
  }

  // output panel with a copy button
  function outBox(label, value, opts) {
    opts = opts || {};
    const wrap = html(`<div class="out"><span class="lbl">${esc(label)}</span>
      <div class="val ${opts.arabic ? 'ar' : ''}"></div>
      <button class="btn ghost small copy" type="button">Copy</button></div>`);
    const val = wrap.querySelector('.val');
    if (opts.hex) {
      const box = document.createElement('div');
      box.className = 'hexgroup';
      String(value).match(/.{1,8}/g).forEach(g => {
        const s = document.createElement('span');
        s.textContent = g;
        box.appendChild(s);
      });
      val.appendChild(box);
    } else {
      val.textContent = value;
    }
    wrap.querySelector('.copy').addEventListener('click', () => copy(String(value)));
    return wrap;
  }

  // simple bar chart
  function bars(items, opts) {
    opts = opts || {};
    const max = Math.max(1, ...items.map(i => i.value));
    const wrap = document.createElement('div');
    wrap.className = 'bars';
    items.forEach(it => {
      const row = html(`<div class="bar"><span class="lbl"></span><span class="fill ${opts.violet ? 'v' : ''}" style="width:${(it.value / max) * 100}%"></span><span class="num"></span></div>`);
      row.querySelector('.lbl').textContent = it.label;
      row.querySelector('.num').textContent = it.value;
      wrap.appendChild(row);
    });
    return wrap;
  }

  // letter frequencies (used by the Caesar breaker)
  function letterFrequency(text, lang) {
    const alphabet = lang === 'ar' ? CC.util.ARABIC36 : CC.util.LATIN;
    const counts = {};
    let total = 0;
    for (const ch of Array.from(text)) {
      const c = lang === 'ar' ? ch : ch.toUpperCase();
      if (alphabet.includes(c)) { counts[c] = (counts[c] || 0) + 1; total++; }
    }
    return Object.entries(counts).map(([label, value]) => ({ label, value, pct: total ? (value / total) * 100 : 0 }))
      .sort((a, b) => b.value - a.value);
  }

  // most common letters per language, used to score shift candidates
  const COMMON = { en: 'ETAOIN SHRDLU', ar: 'اليمونرتبسعك' };

  function chiSquaredScore(text, lang) {
    const freq = letterFrequency(text, lang);
    if (!freq.length) return Infinity;
    const common = COMMON[lang];
    let score = 0;
    freq.forEach((f, i) => {
      const weight = common.indexOf(f.label);
      score += f.value * (weight === -1 ? 30 : weight);
    });
    return score;
  }

  function bestShift(text, lang) {
    const results = CC.Caesar.bruteForce(text);
    let best = null;
    for (const r of results) {
      const score = chiSquaredScore(r.text, lang);
      if (!best || score < best.score) best = { shift: r.shift, text: r.text, score };
    }
    return best;
  }

  // Decrypt button: if the box still holds the text we just encrypted, decrypt that ciphertext.
  // If the person pasted or edited something else, decrypt what is in the box.
  function cipherMemory() {
    let last = null;
    return {
      save: (input, output) => { last = { input, output }; },
      pick: (input) => (last && last.input === input ? last.output : input)
    };
  }

  CC.ui = { cipherMemory, esc, html, toast, copy, outBox, bars, letterFrequency, bestShift, chiSquaredScore, COMMON };
})();

/* ===== Cracking section: password storage attack + hands-on Caesar challenge ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;
  const esc = ui.esc;
  const A = CC.Attack;

  const ITER = A.SLOW_ITERATIONS;

  function fmtDur(ms) {
    if (!isFinite(ms)) return 'n/a';
    if (ms < 0.001) return (ms * 1e6).toFixed(0) + ' ns';
    if (ms < 1) return (ms * 1000).toFixed(ms * 1000 < 10 ? 1 : 0) + ' µs';
    if (ms < 1000) return ms.toFixed(ms < 10 ? 2 : 0) + ' ms';
    const s = ms / 1000;
    if (s < 60) return s.toFixed(2) + ' s';
    if (s < 3600) return (s / 60).toFixed(1) + ' min';
    if (s < 86400) return (s / 3600).toFixed(1) + ' hours';
    if (s < 31557600) return (s / 86400).toFixed(1) + ' days';
    const y = s / 31557600;
    if (y < 1000) return y.toFixed(1) + ' years';
    if (y < 1e6) return Math.round(y).toLocaleString('en-US') + ' years';
    if (y < 1e9) return (y / 1e6).toFixed(1) + ' million years';
    if (y < 1e12) return (y / 1e9).toFixed(1) + ' billion years';
    return (y / 1e12).toFixed(1) + ' trillion years';
  }
  const fmtNum = (n) => Number(n).toLocaleString('en-US');

  // ---------------- password cracking ----------------
  function initPassword(root) {
    const pwEl = root.querySelector('#pw-input');
    const storeEl = root.querySelector('#pw-store');
    const resEl = root.querySelector('#pw-results');
    const saltEl = root.querySelector('#pw-salt');
    const extrapEl = root.querySelector('#pw-extrap');
    let salt = A.randomSaltHex(8);
    let fast = '';
    let slow = '';

    function renderSalt(pw) {
      const s1 = A.randomSaltHex(8);
      const s2 = A.randomSaltHex(8);
      const plain = CC.Hash.sha256(pw).hex;
      saltEl.innerHTML = '<div class="salt-row"><span>No salt, user A</span><code class="mono">' + esc(plain) + '</code></div>'
        + '<div class="salt-row"><span>No salt, user B</span><code class="mono">' + esc(plain) + '</code></div>'
        + '<div class="salt-row good"><span>Salt ' + esc(s1) + ', user A</span><code class="mono">' + esc(CC.Hash.sha256(s1 + '|' + pw).hex) + '</code></div>'
        + '<div class="salt-row good"><span>Salt ' + esc(s2) + ', user B</span><code class="mono">' + esc(CC.Hash.sha256(s2 + '|' + pw).hex) + '</code></div>'
        + '<p class="case-note">Two users with the same password share one hash when there is no salt, so one precomputed table cracks both at once. A salt per user makes every entry unique, so the table has to be rebuilt for each one.</p>';
    }

    function recompute() {
      const pw = pwEl.value || '';
      salt = A.randomSaltHex(8);
      fast = CC.Hash.sha256(pw).hex;
      slow = A.iteratedHash(pw, salt, ITER);
      storeEl.innerHTML = '<div class="store-card"><span class="store-tag">Stored the careless way</span>'
        + '<code class="mono">' + esc(fast) + '</code>'
        + '<span class="store-note">SHA-256 of the password, nothing else. Identical for every user who picks the same password.</span></div>'
        + '<div class="store-card good"><span class="store-tag">Stored the careful way</span>'
        + '<code class="mono">' + esc(slow) + '</code>'
        + '<span class="store-note">salt <b class="mono">' + esc(salt) + '</b> plus ' + fmtNum(ITER) + ' iterations of SHA-256. The salt is stored next to the hash, and it is different for every user.</span></div>';
      resEl.innerHTML = '<div class="case-note">Press "Run both attacks" to measure the cost of each.</div>';
      renderSalt(pw);
      extrapEl.innerHTML = '<div class="case-note">Run the attacks to get measured numbers.</div>';
    }

    function runAttacks() {
      const btn = root.querySelector('#pw-run');
      btn.disabled = true;
      resEl.innerHTML = '<div class="case-note">Measuring the hash rate of this browser, then running both attacks…</div>';
      setTimeout(() => {
        const rate = A.measureHashRate(3000);
        const f = A.attackFast(fast);
        const s = A.attackSlow(slow, salt, ITER);
        const perFast = f.ms / f.guesses;
        const perSlow = s.ms / s.guesses;
        const listSize = 10000000;

        const row = (name, r, per, hashes) => '<tr>'
          + '<td><b>' + name + '</b></td>'
          + '<td class="mono">' + (r.found ? fmtNum(r.guesses) : 'not found') + '</td>'
          + '<td class="mono">' + fmtDur(r.ms) + '</td>'
          + '<td class="mono">' + fmtDur(per) + '</td>'
          + '<td class="mono">' + fmtNum(hashes) + '</td>'
          + '</tr>';

        resEl.innerHTML = '<div class="tbl-wrap"><table class="tbl">'
          + '<thead><tr><th>Storage</th><th>Guesses used</th><th>Measured time</th><th>Cost per guess</th><th>Hashes computed</th></tr></thead>'
          + '<tbody>' + row('Single SHA-256', f, perFast, f.guesses) + row(fmtNum(ITER) + ' iterations + salt', s, perSlow, s.guesses * ITER) + '</tbody>'
          + '</table></div>'
          + '<p class="case-note" style="margin-top:8px">Dictionary: ' + fmtNum(A.DICTIONARY.length) + ' entries, searched in order. The password was found at guess ' + (f.found ? fmtNum(f.guesses) : '—') + '. Measured SHA-256 rate in this browser: <b class="mono">' + fmtNum(Math.round(rate.perSecond)) + ' hashes/s</b>.</p>'
          + (f.found ? '' : '<p class="case-note">This password is not in the built-in list, so the attack ran the whole dictionary and failed. That is the honest result: a bigger wordlist is what a real attacker uses next.</p>');

        const fastList = (listSize / rate.perSecond) * 1000;
        const slowList = ((listSize * ITER) / rate.perSecond) * 1000;
        extrapEl.innerHTML = '<div class="ex-row"><span>Single SHA-256</span><b class="mono">' + fmtDur(fastList) + '</b></div>'
          + '<div class="ex-row"><span>' + fmtNum(ITER) + ' iterations + salt</span><b class="mono">' + fmtDur(slowList) + '</b></div>'
          + '<p class="case-note">Arithmetic: 10,000,000 guesses ÷ ' + fmtNum(Math.round(rate.perSecond)) + ' hashes/s = ' + fmtDur(fastList) + '; the slow scheme multiplies that by ' + fmtNum(ITER) + ' because every guess costs ' + fmtNum(ITER) + ' hashes. The salt adds nothing to a single guess, it only makes each user\'s work separate.</p>';
        btn.disabled = false;
      }, 30);
    }

    pwEl.addEventListener('input', recompute);
    root.querySelector('#pw-run').addEventListener('click', runAttacks);
    root.querySelector('#pw-sample').addEventListener('click', () => {
      const early = A.DICTIONARY.slice(0, 22);
      pwEl.value = early[Math.floor(Math.random() * early.length)];
      recompute();
    });
    recompute();
  }

  // ---------------- Caesar challenge ----------------
  const CHALLENGES = [
    {
      level: 'Easy',
      lang: 'en',
      shift: 7,
      strip: false,
      plain: 'Cryptography is the practice of writing and solving codes. A cipher turns a readable message into an unreadable one, and the key is the small piece of secret that makes the transformation reversible.',
      hint: 'Spaces are still here, so word shapes help. The tallest bar should be E in English.'
    },
    {
      level: 'Harder',
      lang: 'en',
      shift: 19,
      strip: true,
      plain: 'Attackers rarely break the cipher itself; they attack the way it is used, which is why a long key and a fresh salt matter more than a clever alphabet.',
      hint: 'The spaces are gone and the text is short, so the bars are noisier. Start from the most frequent letter.'
    },
    {
      level: 'Arabic',
      lang: 'ar',
      shift: 9,
      strip: false,
      plain: 'الأمن المعلوماتي لا يبدأ من الجهاز بل من فهمك للتهديدات التي تحيط بالبيانات، والحماية الحقيقية تقوم على مفاتيح طويلة وملح مختلف لكل مستخدم.',
      hint: 'Arabic, so the alphabet has 36 symbols. The most common Arabic letters are ا, then ل and ي.'
    }
  ];

  function initChallenge(root) {
    const badge = root.querySelector('#ch-badge');
    const cipherEl = root.querySelector('#ch-cipher');
    const shiftEl = root.querySelector('#ch-shift');
    const shiftVal = root.querySelector('#ch-shiftval');
    const plainEl = root.querySelector('#ch-plain');
    const statusEl = root.querySelector('#ch-status');
    const freqEl = root.querySelector('#ch-freq');
    const scoreEl = root.querySelector('#ch-score');
    const solvedEl = root.querySelector('#ch-solved');
    const hintEl = root.querySelector('#ch-hint');

    let index = 0;
    let cipher = '';
    let solved = false;

    function setup(i) {
      index = i;
      solved = false;
      const c = CHALLENGES[i];
      const plain = c.strip ? c.plain.replace(/\s+/g, '') : c.plain;
      cipher = CC.Caesar.encrypt(plain, c.shift, c.lang).output;
      const n = A.alphabetFor(c.lang).length;
      shiftEl.max = String(n - 1);
      shiftEl.value = '0';
      badge.textContent = 'Challenge ' + (i + 1) + ' of ' + CHALLENGES.length + ' · ' + c.level;
      cipherEl.innerHTML = '<span class="ch-label">Ciphertext</span><code class="mono" dir="' + (c.lang === 'ar' ? 'rtl' : 'ltr') + '">' + esc(cipher) + '</code>';
      hintEl.textContent = c.hint;
      solvedEl.hidden = true;
      solvedEl.innerHTML = '';
      update();
    }

    function update() {
      const c = CHALLENGES[index];
      const s = Number(shiftEl.value);
      shiftVal.textContent = 'shift ' + s;
      const plain = CC.Caesar.decrypt(cipher, s, c.lang).output;
      plainEl.innerHTML = '<span class="lbl">Decrypted with shift ' + s + '</span><div class="val ' + (c.lang === 'ar' ? 'ar' : '') + '">' + esc(plain) + '</div>';

      const obs = A.observed(cipher, c.lang).filter(o => o.count > 0).sort((a, b) => b.pct - a.pct).slice(0, 14);
      const maxPct = Math.max(1, ...obs.map(o => o.pct));
      const ref = A.referenceFor(c.lang);
      const alphabet = A.alphabetFor(c.lang);
      freqEl.innerHTML = obs.map(o => {
        const plainLetter = CC.Caesar.shiftChar(o.letter, -s, alphabet);
        const exp = ref[plainLetter] || 0;
        const left = Math.min(100, (exp / maxPct) * 100);
        return '<div class="ch-row"><span class="ch-letter">' + esc(o.letter) + '</span>'
          + '<span class="ch-track"><i class="ch-fill" style="width:' + ((o.pct / maxPct) * 100).toFixed(1) + '%"></i>'
          + '<i class="ch-mark" style="left:' + left.toFixed(1) + '%" title="' + esc(plainLetter) + ' expected ' + exp.toFixed(1) + '%"></i></span>'
          + '<span class="ch-num mono">' + o.pct.toFixed(1) + '%</span></div>';
      }).join('');

      const score = A.chiSquared(plain, c.lang);
      scoreEl.innerHTML = 'mismatch <b class="mono">' + (isFinite(score) ? Math.round(score).toLocaleString('en-US') : '—') + '</b>';

      const target = c.strip ? c.plain.replace(/\s+/g, '') : c.plain;
      const isRight = plain === target;
      statusEl.className = 'ch-status' + (isRight ? ' ok' : '');
      statusEl.innerHTML = isRight
        ? '<b>That reads as plain text.</b> The bars line up with the reference marks, which is the moment the shift is right.'
        : '<b>Not yet.</b> Read the output: if it is not plain language, the shift is wrong. Watch the tallest bar and the tick above it: the tick is where that letter would sit if the current shift were correct.';

      if (isRight && !solved) {
        solved = true;
        const top = A.observed(cipher, c.lang).filter(o => o.count > 0).sort((a, b) => b.pct - a.pct)[0];
        const mapped = CC.Caesar.shiftChar(top.letter, -s, alphabet);
        const otherScores = [];
        for (let k = 0; k < alphabet.length; k++) {
          if (k === s) continue;
          otherScores.push(A.chiSquared(CC.Caesar.decrypt(cipher, k, c.lang).output, c.lang));
        }
        const avg = otherScores.reduce((x, y) => x + y, 0) / otherScores.length;
        solvedEl.hidden = false;
        solvedEl.innerHTML = '<div class="solved-head"><span class="solved-mark">Solved</span><b>Shift ' + s + ' on the ' + (c.lang === 'ar' ? '36-symbol Arabic' : '26-letter Latin') + ' alphabet.</b></div>'
          + '<p>The most common letter in the ciphertext was <b class="mono">' + esc(top.letter) + '</b> at ' + top.pct.toFixed(1) + '% of all letters. Under a shift of ' + s + ' that letter decrypts to <b class="mono">' + esc(mapped) + '</b>, and ' + esc(mapped) + ' is the most common letter in ' + (c.lang === 'ar' ? 'Arabic' : 'English') + ' (' + (ref[mapped] || 0).toFixed(1) + '%). That single match already names the key, because a Caesar shift moves every letter by the same amount.</p>'
          + '<p>The mismatch score backs it up: <b class="mono">' + Math.round(A.chiSquared(target, c.lang)).toLocaleString('en-US') + '</b> at shift ' + s + ', against an average of <b class="mono">' + Math.round(avg).toLocaleString('en-US') + '</b> over the other shifts. The score is a chi-squared distance from the language\'s letter frequencies, so lower means "looks more like real text".</p>'
          + '<div class="row" style="margin-top:6px"><button class="btn" id="ch-next" type="button">' + (index + 1 < CHALLENGES.length ? 'Next challenge' : 'Back to the first challenge') + '</button><span class="case-note">Cracked by frequency analysis, not by guessing.</span></div>';
        solvedEl.querySelector('#ch-next').addEventListener('click', () => setup((index + 1) % CHALLENGES.length));
      } else if (!isRight && solved) {
        solved = false;
        solvedEl.hidden = true;
        solvedEl.innerHTML = '';
      }
    }

    shiftEl.addEventListener('input', update);
    setup(0);
  }

  CC.views.cracking = function (root) {
    root.innerHTML = '<div class="sec-head">'
      + '<span class="eyebrow">Section 08 — what actually breaks</span>'
      + '<h2 class="sec-title">Cracking: the maths is usually not what fails</h2>'
      + '<p class="sec-sub">Two attacks you can run yourself. The first shows why a fast unsalted hash is a password leak waiting to happen, and why a salt and a slow hash change the economics. The second hands you a real Caesar ciphertext and the tools to break it: a shift slider, a live frequency chart, and the language\'s own letter statistics to compare against.</p>'
      + '<div class="tagrow"><span class="tag on">Dictionary attack</span><span class="tag">Salt and iterations</span><span class="tag">Frequency analysis</span><span class="tag">Arabic and English</span></div>'
      + '</div>'
      + '<div class="case" id="pw-crack">'
      + '<div class="case-head"><h3>The same password, stored two ways</h3><span class="badge warn">a real dictionary attack, timed here</span></div>'
      + '<p class="lede">A password database gets stolen and the attacker has the hashes. How long the password survives depends on two choices the site made: whether the hash is salted, and how slow the hash is. Change the password, then run the attack on both storage schemes.</p>'
      + '<div class="field"><label for="pw-input"><span>Password</span><span class="hint">type one, or pick from the list</span></label><input type="text" id="pw-input" dir="ltr" value="letmein" autocomplete="off"></div>'
      + '<div class="row" style="margin-bottom:16px"><button class="btn" id="pw-run" type="button">Run both attacks</button><button class="btn ghost small" id="pw-sample" type="button">Pick a common password</button></div>'
      + '<div class="pw-store" id="pw-store"></div>'
      + '<div id="pw-results" style="margin-top:16px"><div class="case-note">Press "Run both attacks" to measure the cost of each.</div></div>'
      + '<div class="grid2" style="margin-top:16px">'
      + '<div class="viz"><div class="viz-title"><span>Salt: one password, two users</span><span>computed live</span></div><div id="pw-salt"></div></div>'
      + '<div class="viz"><div class="viz-title"><span>Extrapolation to a real wordlist</span><span>10 million entries</span></div><div id="pw-extrap"><div class="case-note">Run the attacks to get measured numbers.</div></div></div>'
      + '</div>'
      + '<div class="honest"><h4>What these numbers are, and what they are not</h4><ul>'
      + '<li><b>Measured here:</b> the guesses, the elapsed time and the hash rate all come from this browser on this machine, over the ' + fmtNum(A.DICTIONARY.length) + '-word list built into the page.</li>'
      + '<li><b>Estimated, not measured:</b> the 10-million-entry figures are arithmetic from that measured rate, and they assume the attacker hashes at the same speed as this browser. A GPU does billions of SHA-256 per second, so a real attacker is far faster and these times are an upper bound on their difficulty.</li>'
      + '<li><b>Why a salt is not slowing this down:</b> the salt does not make one guess harder. It makes every user\'s hash different, so a precomputed table cannot be reused and the work cannot be shared between users.</li>'
      + '<li><b>Why iterations are:</b> ' + fmtNum(ITER) + ' iterations means each guess costs ' + fmtNum(ITER) + ' hashes instead of one. The defender picks that number, and the cost multiplies.</li>'
      + '</ul></div>'
      + '</div>'
      + '<div class="case" id="challenge">'
      + '<div class="case-head"><h3>Break a Caesar cipher yourself</h3><span class="badge info" id="ch-badge">Challenge 1 of 3</span></div>'
      + '<p class="lede">No answer button and no auto-solve: move the shift until the text becomes readable. The chart beside the output shows the ciphertext\'s letter frequencies as bars, and a tick where each letter would sit if the current shift were right. When the ticks land on the bars, you have the key.</p>'
      + '<div class="ch-cipher" id="ch-cipher"></div>'
      + '<p class="case-note" id="ch-hint"></p>'
      + '<div class="field"><label for="ch-shift"><span>Try a shift</span><span class="hint mono" id="ch-shiftval">shift 0</span></label><input class="slider" type="range" id="ch-shift" min="0" max="25" value="0" step="1"></div>'
      + '<div class="grid2"><div><div class="out" id="ch-plain"></div><div class="ch-status" id="ch-status"></div></div>'
      + '<div class="viz"><div class="viz-title"><span>Ciphertext letters vs language</span><span id="ch-score"></span></div><div class="ch-freq" id="ch-freq"></div>'
      + '<div class="legend"><span><i class="sw-fill"></i>in the ciphertext</span><span><i class="sw-mark"></i>where it should sit</span></div></div></div>'
      + '<div class="ch-solved" id="ch-solved" hidden></div>'
      + '</div>';
    initPassword(root);
    initChallenge(root);
  };
})();

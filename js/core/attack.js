/* ===== Attack helpers: letter frequencies, chi-squared, dictionary, slow hashing ===== */
(function () {
  const CC = (window.CC = window.CC || {});
  const U = CC.util;

  // Standard English letter frequencies in percent (published counts over written English).
  const EN = {
    A: 8.167, B: 1.492, C: 2.782, D: 4.253, E: 12.702, F: 2.228, G: 2.015, H: 6.094,
    I: 6.966, J: 0.153, K: 0.772, L: 4.025, M: 2.406, N: 6.749, O: 7.507, P: 1.929,
    Q: 0.095, R: 5.987, S: 6.327, T: 9.056, U: 2.758, V: 0.978, W: 2.360, X: 0.150,
    Y: 1.974, Z: 0.074
  };

  // Approximate frequencies in modern written Arabic, in percent (rounded from published corpus counts).
  // The last eight symbols are the hamza and ta-marbuta forms the Caesar alphabet carries.
  const AR = {
    'ا': 11.6, 'ل': 9.1, 'ي': 8.0, 'م': 7.1, 'و': 6.5, 'ن': 6.2, 'ر': 5.4, 'ت': 5.0,
    'ب': 4.9, 'ه': 4.6, 'ع': 4.0, 'د': 3.6, 'س': 3.5, 'ف': 3.0, 'ق': 2.9, 'ك': 2.6,
    'ح': 2.5, 'ج': 2.3, 'ش': 2.0, 'ص': 1.9, 'ط': 1.6, 'خ': 1.5, 'ز': 1.3, 'ث': 1.2,
    'ذ': 1.1, 'ض': 0.9, 'ظ': 0.5, 'غ': 0.7,
    'أ': 0.2, 'إ': 0.1, 'آ': 0.05, 'ة': 0.3, 'ى': 0.2, 'ؤ': 0.05, 'ئ': 0.05, 'ء': 0.05
  };

  function alphabetFor(lang) { return lang === 'ar' ? U.ARABIC36 : U.LATIN; }
  function referenceFor(lang) { return lang === 'ar' ? AR : EN; }

  // counts of each alphabet letter in the text
  function counts(text, lang) {
    const alphabet = alphabetFor(lang);
    const map = {};
    alphabet.split('').forEach(ch => { map[ch] = 0; });
    let total = 0;
    for (const ch of Array.from(text)) {
      const c = lang === 'ar' ? ch : ch.toUpperCase();
      if (map[c] !== undefined) { map[c]++; total++; }
    }
    return { map, total };
  }

  // observed percent per letter, alphabet order
  function observed(text, lang) {
    const alphabet = alphabetFor(lang);
    const { map, total } = counts(text, lang);
    return alphabet.split('').map(ch => ({
      letter: ch,
      count: map[ch],
      pct: total ? (map[ch] / total) * 100 : 0
    }));
  }

  // chi-squared distance from the language reference: lower means "more like real text"
  function chiSquared(text, lang) {
    const { map, total } = counts(text, lang);
    if (!total) return Infinity;
    const ref = referenceFor(lang);
    let score = 0;
    for (const ch of alphabetFor(lang).split('')) {
      const expected = ((ref[ch] || 0) / 100) * total;
      const diff = map[ch] - expected;
      if (expected > 0) score += (diff * diff) / expected;
      else if (map[ch] > 0) score += map[ch] * 10;
    }
    return score;
  }

  // best Caesar shift by chi-squared, trying every shift of the alphabet
  function bestShift(text, lang) {
    const n = alphabetFor(lang).length;
    let best = null;
    for (let s = 1; s < n; s++) {
      const plain = CC.Caesar.decrypt(text, s, lang).output;
      const score = chiSquared(plain, lang);
      if (!best || score < best.score) best = { shift: s, text: plain, score };
    }
    return best;
  }

  // ---- password demo pieces ----
  const DICTIONARY = ('123456 password 12345678 qwerty 123456789 12345 1234 111111 1234567 dragon '
    + '123123 baseball abc123 football monkey letmein shadow master 666666 qwertyuiop 123321 '
    + 'mustang 1234567890 michael 654321 superman 1qaz2wsx 7777777 121212 000000 qazwsx 123qwe '
    + 'killer trustno1 jordan jennifer zxcvbnm asdfgh hunter buster soccer harley batman andrew '
    + 'tigger sunshine iloveyou 2000 charlie robert thomas hockey ranger daniel starwars 112233 '
    + 'george computer michelle jessica pepper 1111 zxcvbn 555555 freedom 777777 maggie 159753 '
    + 'aaaaaa ginger princess joshua cheese amanda summer ashley nicole chelsea biteme matthew '
    + 'access yankees 987654321 dallas austin thunder taylor matrix welcome admin login guest').split(' ');

  const FAST = 'single SHA-256, no salt';
  const SLOW_ITERATIONS = 5000;

  // iterated SHA-256: H(H(H(...H(salt || password)))) - a PBKDF2-shaped construction, not PBKDF2 itself
  function iteratedHash(password, saltHex, iterations) {
    let value = CC.Hash.sha256(saltHex + '|' + password).hex;
    for (let i = 1; i < iterations; i++) value = CC.Hash.sha256(value).hex;
    return value;
  }

  function randomSaltHex(bytes) {
    const n = bytes || 8;
    const arr = new Uint8Array(n);
    (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(arr) : arr.forEach((_, i) => (arr[i] = Math.floor(Math.random() * 256)));
    return U.bytesToHex(arr);
  }

  // measured hashes per second of the site's own SHA-256 on this machine
  function measureHashRate(samples) {
    const n = samples || 4000;
    const t0 = performance.now();
    let sink = 0;
    for (let i = 0; i < n; i++) sink += CC.Hash.sha256('calibration' + i).hex.length;
    const ms = performance.now() - t0;
    return { perSecond: n / (ms / 1000), ms, n, sink };
  }

  // dictionary attack against a fast, unsalted single hash
  function attackFast(targetHex) {
    // warm the JIT first, so the measured time is the attack and not the first-call cost
    for (let i = 0; i < 400; i++) CC.Hash.sha256('warmup' + i);
    const t0 = performance.now();
    let guesses = 0;
    let found = null;
    for (const word of DICTIONARY) {
      guesses++;
      if (CC.Hash.sha256(word).hex === targetHex) { found = word; break; }
    }
    return { found, guesses, ms: performance.now() - t0, scanned: guesses, size: DICTIONARY.length };
  }

  // dictionary attack against a salted, iterated hash
  function attackSlow(targetHex, saltHex, iterations) {
    const t0 = performance.now();
    let guesses = 0;
    let found = null;
    for (const word of DICTIONARY) {
      guesses++;
      if (iteratedHash(word, saltHex, iterations) === targetHex) { found = word; break; }
    }
    return { found, guesses, ms: performance.now() - t0, scanned: guesses, size: DICTIONARY.length, iterations };
  }

  CC.Attack = {
    EN, AR, DICTIONARY, SLOW_ITERATIONS,
    alphabetFor, referenceFor, counts, observed, chiSquared, bestShift,
    iteratedHash, randomSaltHex, measureHashRate, attackFast, attackSlow, FAST
  };
})();

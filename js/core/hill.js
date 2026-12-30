/* ===== شيفرة هيل (ضرب المصفوفات) ===== */
(function () {
  const CC = (window.CC = window.CC || {});
  const U = CC.util;

  // العربية: 28 حرفًا + الهمزة = 29 رمزًا، والمقياس 29 عدد أولي
  const ALPHA = { en: U.LATIN, ar: U.ARABIC + 'ء' };

  // يقرأ مصفوفة من نص مثل "6 24 1; 13 16 10; 20 17 15"
  function parseMatrix(str) {
    const rows = String(str).trim().split(/[;\n]+/).map(r => r.trim()).filter(Boolean)
      .map(r => r.split(/[\s,]+/).filter(Boolean).map(Number));
    if (!rows.length || rows.some(r => r.length !== rows.length)) throw new Error('the matrix must be square (2x2 or 3x3)');
    if (rows.some(r => r.some(n => !Number.isFinite(n)))) throw new Error('the matrix contains a value that is not a number');
    if (rows.length < 2 || rows.length > 3) throw new Error('only 2x2 and 3x3 are supported');
    return rows;
  }

  function det2(m) { return m[0][0] * m[1][1] - m[0][1] * m[1][0]; }
  function det3(m) {
    return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
         - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
         + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  }
  function determinant(m) { return m.length === 2 ? det2(m) : det3(m); }

  function adjugate(m) {
    if (m.length === 2) return [[m[1][1], -m[0][1]], [-m[1][0], m[0][0]]];
    const c = (r, col) => {
      const sub = m.filter((_, i) => i !== r).map(row => row.filter((_, j) => j !== col));
      return ((r + col) % 2 ? -1 : 1) * det2(sub);
    };
    return [
      [c(0, 0), c(1, 0), c(2, 0)],
      [c(0, 1), c(1, 1), c(2, 1)],
      [c(0, 2), c(1, 2), c(2, 2)]
    ];
  }

  function inverse(m, mod) {
    const d = U.mod(determinant(m), mod);
    const inv = U.modInverse(d, mod);
    if (inv === null) return null;
    return adjugate(m).map(row => row.map(v => U.mod(v * inv, mod)));
  }

  function lettersOnly(text, lang) {
    const alphabet = ALPHA[lang];
    const src = lang === 'ar'
      ? String(text).replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىی]/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      : String(text).toUpperCase();
    let out = '';
    for (const ch of src) {
      const c = lang === 'ar' ? ch : ch.toUpperCase();
      if (alphabet.includes(c)) out += c;
    }
    return out;
  }

  function run(text, matrix, dir, lang) {
    lang = lang || U.detectLang(text);
    const alphabet = ALPHA[lang];
    const m = U.mod(determinant(matrix), alphabet.length);
    const key = dir === 'dec' ? inverse(matrix, alphabet.length) : matrix;
    if (!key) throw new Error('this matrix has no inverse (determinant ' + m + ' is not coprime with ' + alphabet.length + '), try another one');
    const n = matrix.length;
    const filler = lang === 'ar' ? 'ء' : 'X';
    // نحافظ على المسافات: كل كلمة تُعالج وحدها وتُحشى حتى تصلح لمقاس المصفوفة
    const src = lang === 'ar'
      ? String(text).replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىی]/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      : String(text).toUpperCase();
    const segs = [];
    let buffer = '';
    for (const raw of Array.from(src)) {
      const c = lang === 'ar' ? raw : raw.toUpperCase();
      if (alphabet.includes(c)) buffer += c;
      else { segs.push({ letters: buffer, sep: raw }); buffer = ''; }
    }
    segs.push({ letters: buffer, sep: '' });

    let out = '';
    const steps = [];
    let clean = '';
    for (const seg of segs) {
      let word = seg.letters;
      while (word.length % n) word += filler;
      clean += word;
      for (let i = 0; i < word.length; i += n) {
        const block = word.substr(i, n).split('').map(ch => alphabet.indexOf(ch));
        const product = key.map(row => U.mod(row.reduce((s2, v, j) => s2 + v * block[j], 0), alphabet.length));
        const outBlock = product.map(v => alphabet[v]).join('');
        out += outBlock;
        steps.push({ block: word.substr(i, n), blockIdx: block, product, out: outBlock });
      }
      out += seg.sep;
    }
    return { output: out, steps, clean, key, size: n, det: determinant(matrix) };
  }

  function encrypt(text, matrixStr, lang) { return run(text, parseMatrix(matrixStr), 'enc', lang); }
  function decrypt(text, matrixStr, lang) { return run(text, parseMatrix(matrixStr), 'dec', lang); }

  CC.Hill = { encrypt, decrypt, parseMatrix, determinant, inverse, run };
})();

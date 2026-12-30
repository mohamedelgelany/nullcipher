/* ===== شيفرة بلايفير ===== */
(function () {
  const CC = (window.CC = window.CC || {});
  const U = CC.util;

  const LANG = {
    en: { alphabet: U.LATIN, size: 5, filler: 'X', merge: { J: 'I' }, upper: true },
    // العربية: 36 رمزًا (28 حرفًا + أ إ آ ة ى ؤ ئ ء) تحتاج مربعًا 6×6
    ar: { alphabet: U.ARABIC36, size: 6, filler: 'ء', merge: {}, upper: false }
  };

  function normalizeChar(ch, cfg) {
    let c = cfg.upper ? ch.toUpperCase() : ch;
    if (cfg.merge[c]) c = cfg.merge[c];
    return c;
  }

  function buildSquare(key, lang) {
    const cfg = LANG[lang];
    const symbols = [];
    const push = (ch) => { if (ch && cfg.alphabet.includes(ch) && !symbols.includes(ch)) symbols.push(ch); };
    for (const ch of Array.from(key || '')) push(normalizeChar(ch, cfg));
    for (const ch of Array.from(cfg.alphabet)) push(cfg.merge[ch] || ch);
    const size = cfg.size;
    const square = [];
    for (let r = 0; r < size; r++) square.push(symbols.slice(r * size, r * size + size));
    const pos = {};
    square.forEach((row, r) => row.forEach((ch, c) => (pos[ch] = { r, c })));
    return { square, pos, size, cfg };
  }

  // يقسّم النص إلى أزواج، مع إبقاء المسافات والعلامات كما هي
  function segments(text, lang) {
    const cfg = LANG[lang];
    const out = [];
    let buffer = '';
    for (const raw of Array.from(String(text))) {
      const c = normalizeChar(raw, cfg);
      if (cfg.alphabet.includes(c)) buffer += c;
      else { out.push({ letters: buffer, sep: raw }); buffer = ''; }
    }
    out.push({ letters: buffer, sep: '' });
    return out;
  }

  function pairsOf(word, cfg) {
    const pairs = [];
    for (let i = 0; i < word.length; ) {
      const a = word[i], b = word[i + 1];
      if (b === undefined) { pairs.push([a, cfg.filler]); i += 1; }
      else if (a === b) { pairs.push([a, cfg.filler]); i += 1; }
      else { pairs.push([a, b]); i += 2; }
    }
    return pairs;
  }

  function transform(text, key, dir, lang) {
    lang = lang || U.detectLang(text);
    const { square, pos, size, cfg } = buildSquare(key, lang);
    const segs = segments(text, lang);
    const steps = [];
    let out = '';
    for (const seg of segs) {
      for (const [a, b] of pairsOf(seg.letters, cfg)) {
        const pa = pos[a], pb = pos[b];
        let oa, ob, rule;
        if (pa.r === pb.r) {
          rule = 'same-row';
          oa = square[pa.r][U.mod(pa.c + dir, size)];
          ob = square[pb.r][U.mod(pb.c + dir, size)];
        } else if (pa.c === pb.c) {
          rule = 'same-col';
          oa = square[U.mod(pa.r + dir, size)][pa.c];
          ob = square[U.mod(pb.r + dir, size)][pb.c];
        } else {
          rule = 'rect';
          oa = square[pa.r][pb.c];
          ob = square[pb.r][pa.c];
        }
        out += oa + ob;
        steps.push({ a, b, pa, pb, oa, ob, rule });
      }
      out += seg.sep;
    }
    return { output: out, steps, square, size };
  }

  function encrypt(text, key, lang) { return transform(text, key, 1, lang); }
  function decrypt(text, key, lang) { return transform(text, key, -1, lang); }

  function digraphStats(text) {
    const counts = {};
    for (let i = 0; i + 1 < text.length; i += 2) {
      const g = text.substr(i, 2);
      counts[g] = (counts[g] || 0) + 1;
    }
    return Object.entries(counts).sort((x, y) => y[1] - x[1]).slice(0, 12);
  }

  CC.Playfair = { encrypt, decrypt, buildSquare, pairsOf, digraphStats, LANG };
})();

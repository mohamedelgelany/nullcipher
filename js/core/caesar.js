/* ===== شيفرة قيصر ===== */
(function () {
  const CC = (window.CC = window.CC || {});
  const U = CC.util;

  // العربية: 36 رمزًا حتى تُزاح الحروف بأشكالها (أ إ آ ة ى ؤ ئ ء) دون فقدان
  function alphabetFor(lang) { return lang === 'ar' ? U.ARABIC36 : U.LATIN; }

  // يحوّل حرفًا واحدًا بمقدار shift داخل أبجديته
  function shiftChar(ch, shift, alphabet) {
    const upper = ch.toUpperCase();
    let idx = alphabet.indexOf(upper);
    if (idx === -1) return ch; // ليس حرفًا من الأبجدية: يبقى كما هو
    const n = alphabet.length;
    const out = alphabet[U.mod(idx + shift, n)];
    return ch === upper ? out : out.toLowerCase();
  }

  function run(text, shift, dir, lang) {
    lang = lang || U.detectLang(text);
    const alphabet = alphabetFor(lang);
    const k = dir === 'dec' ? -shift : shift;
    let out = '';
    const steps = [];
    for (const ch of text) {
      const shifted = shiftChar(ch, k, alphabet);
      if (shifted !== ch || alphabet.includes(ch.toUpperCase())) {
        steps.push({ from: ch, to: shifted, idx: alphabet.indexOf(ch.toUpperCase()) });
      }
      out += shifted;
    }
    return { output: out, steps, alphabet, shift: U.mod(k, alphabet.length) };
  }

  function encrypt(text, shift, lang) { return run(text, shift, 'enc', lang); }
  function decrypt(text, shift, lang) { return run(text, shift, 'dec', lang); }

  // يكسر الشيفرة بكل الإزاحات الممكنة (25 للإنجليزية، 27 للعربية)
  function bruteForce(text) {
    const lang = U.detectLang(text);
    const alphabet = alphabetFor(lang);
    const results = [];
    for (let s = 1; s < alphabet.length; s++) {
      results.push({ shift: s, text: decrypt(text, s, lang).output });
    }
    return results;
  }

  CC.Caesar = { encrypt, decrypt, bruteForce, shiftChar, alphabetFor };
})();

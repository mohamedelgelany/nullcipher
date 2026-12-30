/* ===== أدوات مشتركة ===== */
(function () {
  const CC = (window.CC = window.CC || {});

  const LATIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const ARABIC = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'; // 28 حرفًا بالترتيب الهجائي
  // 36 رمزًا عربيًا (28 حرفًا + 8 صور للهمزة والتاء المربوطة والألف المقصورة والألف بأشكالها)
  const ARABIC36 = ARABIC + 'أإآةىؤئء';

  function detectLang(text) {
    return /[\u0621-\u064A]/.test(text) ? 'ar' : 'en';
  }

  function normalizeArabic(text) {
    // توحيد صور الحروف لتطابق الأبجدية ذات الـ28 حرفًا
    return text
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/[ىی]/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ء/g, '');
  }

  function mod(a, m) { return ((a % m) + m) % m; }

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; }

  // معكوس a بالنسبة للمقياس m (خوارزمية إقليدس الممتدة)
  function modInverse(a, m) {
    a = mod(a, m);
    let [old_r, r] = [a, m], [old_s, s] = [1, 0];
    while (r !== 0) {
      const q = Math.floor(old_r / r);
      [old_r, r] = [r, old_r - q * r];
      [old_s, s] = [s, old_s - q * s];
    }
    if (old_r !== 1) return null;
    return mod(old_s, m);
  }

  // رفع لقوة مع مقياس بأعداد كبيرة (BigInt)
  function powmod(base, exp, modB) {
    base = BigInt(base); exp = BigInt(exp); modB = BigInt(modB);
    if (modB === 1n) return 0n;
    let result = 1n;
    base = ((base % modB) + modB) % modB;
    while (exp > 0n) {
      if (exp & 1n) result = (result * base) % modB;
      base = (base * base) % modB;
      exp >>= 1n;
    }
    return result;
  }

  function isPrime(n) {
    n = Number(n);
    if (n < 2) return false;
    if (n % 2 === 0) return n === 2;
    for (let i = 3; i * i <= n; i += 2) if (n % i === 0) return false;
    return true;
  }

  function utf8Bytes(str) { return Array.from(new TextEncoder().encode(str)); }
  function bytesToHex(bytes) { return bytes.map(b => b.toString(16).padStart(2, '0')).join(''); }
  function hexToBytes(hex) {
    const clean = hex.replace(/[^0-9a-fA-F]/g, '');
    const out = [];
    for (let i = 0; i + 1 < clean.length; i += 2) out.push(parseInt(clean.substr(i, 2), 16));
    return out;
  }
  function bytesToUtf8(bytes) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes)); }
    catch (e) { return null; }
  }
  function bytesToBase64(bytes) {
    let s = '';
    bytes.forEach(b => (s += String.fromCharCode(b)));
    return btoa(s);
  }
  function base64ToBytes(b64) {
    const s = atob(b64.replace(/\s+/g, ''));
    return Array.from(s, c => c.charCodeAt(0));
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function modInverseBig(a, m) {
    a = ((a % m) + m) % m;
    let [oldR, r] = [a, m], [oldS, s] = [1n, 0n];
    while (r !== 0n) {
      const q = oldR / r;
      [oldR, r] = [r, oldR - q * r];
      [oldS, s] = [s, oldS - q * s];
    }
    if (oldR !== 1n) return null;
    return ((oldS % m) + m) % m;
  }

  function randomBigBits(bits) {
    let hex = '';
    const bytes = Math.ceil(bits / 8);
    for (let i = 0; i < bytes; i++) hex += Math.floor(Math.random() * 256).toString(16).padStart(2, '0');
    let v = BigInt('0x' + hex);
    v |= 1n;                                   // odd
    v |= (1n << BigInt(bits - 1));             // exact bit length
    return v & ((1n << BigInt(bits)) - 1n);
  }

  function isProbablePrime(n, rounds) {
    n = BigInt(n);
    if (n < 2n) return false;
    for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) {
      if (n === p) return true;
      if (n % p === 0n) return false;
    }
    let d = n - 1n, r = 0n;
    while (d % 2n === 0n) { d /= 2n; r++; }
    const bases = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n].slice(0, rounds || 8);
    for (const a of bases) {
      let x = powmod(a, d, n);
      if (x === 1n || x === n - 1n) continue;
      let ok = false;
      for (let i = 1n; i < r; i++) {
        x = (x * x) % n;
        if (x === n - 1n) { ok = true; break; }
      }
      if (!ok) return false;
    }
    return true;
  }

  function randomBigPrime(bits) {
    for (let i = 0; i < 4000; i++) {
      const candidate = randomBigBits(bits);
      if (isProbablePrime(candidate)) return candidate;
    }
    return null;
  }

  CC.util = { modInverseBig, randomBigPrime, isProbablePrime, randomBigBits,
    LATIN, ARABIC, ARABIC36, detectLang, normalizeArabic, mod, gcd, modInverse, powmod, isPrime,
    utf8Bytes, bytesToHex, hexToBytes, bytesToUtf8, bytesToBase64, base64ToBytes, escapeHtml
  };
})();

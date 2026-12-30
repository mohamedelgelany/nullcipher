/* ===== RSA ===== */
(function () {
  const CC = (window.CC = window.CC || {});
  const U = CC.util;

  function randomPrime(min, max) {
    for (let tries = 0; tries < 5000; tries++) {
      const n = min + Math.floor(Math.random() * (max - min));
      if (U.isPrime(n)) return n;
    }
    return 1019;
  }

  function generateKeys(bits) {
    bits = bits || 20;
    const half = Math.max(6, Math.floor(bits / 2));
    const min = Math.pow(2, half - 1), max = Math.pow(2, half);
    let p = randomPrime(min, max), q = randomPrime(min, max);
    let guard = 0;
    while (q === p && guard++ < 50) q = randomPrime(min, max);
    const n = p * q;
    const phi = (p - 1) * (q - 1);
    let e = 65537;
    if (phi <= e || U.gcd(e, phi) !== 1) {
      e = 3;
      while (U.gcd(e, phi) !== 1) e += 2;
    }
    const d = U.modInverse(e, phi);
    return { p, q, n, phi, e, d };
  }

  function encryptNumber(m, key) { return U.powmod(BigInt(m), BigInt(key.e), BigInt(key.n)); }
  function decryptNumber(c, key) { return U.powmod(BigInt(c), BigInt(key.d), BigInt(key.n)); }

  function blockBytes(n) {
    let size = 1;
    while (Math.pow(256, size + 1) < n) size++;
    return Math.max(1, size);
  }

  // حشو بنمط PKCS#7 بمقاس الكتلة حتى تُفكّ الكتلة الأخيرة بدقة
  function padBytes(bytes, k) {
    const n = k - (bytes.length % k) || k;
    const out = bytes.slice();
    for (let i = 0; i < n; i++) out.push(n);
    return out;
  }
  function unpadBytes(bytes, k) {
    const n = bytes[bytes.length - 1];
    if (n >= 1 && n <= k && bytes.length >= n) return bytes.slice(0, bytes.length - n);
    return bytes;
  }

  function encryptText(text, key) {
    const bytes = padBytes(U.utf8Bytes(text), blockBytes(key.n));
    const k = blockBytes(key.n);
    const blocks = [];
    for (let i = 0; i < bytes.length; i += k) {
      const chunk = bytes.slice(i, i + k);
      let m = 0;
      for (const b of chunk) m = m * 256 + b;
      const c = encryptNumber(m, key);
      blocks.push({ m, c, chunk });
    }
    return { output: blocks.map(b => b.c.toString()).join(' '), blocks, blockSize: k };
  }

  function decryptText(cipher, key) {
    const nums = String(cipher).trim().split(/[^0-9]+/).filter(Boolean).map(BigInt);
    if (!nums.length) throw new Error('paste the ciphertext numbers, separated by spaces');
    const k = blockBytes(key.n);
    const bytes = [];
    const blocks = [];
    for (const c of nums) {
      const m = decryptNumber(c, key);
      let v = Number(m);
      const chunk = [];
      for (let i = 0; i < k; i++) { chunk.unshift(v % 256); v = Math.floor(v / 256); }
      bytes.push(...chunk);
      blocks.push({ c: c.toString(), m: m.toString(), chunk });
    }
    const text = U.bytesToUtf8(unpadBytes(bytes, k));
    if (text === null) throw new Error('that is not valid text: check the private key d');
    return { output: text, blocks, blockSize: k };
  }

  function fromPrimes(p, q, e) {
    p = Number(p); q = Number(q); e = Number(e) || 65537;
    if (!U.isPrime(p) || !U.isPrime(q)) throw new Error('p and q must both be prime');
    if (p === q) throw new Error('p and q must be different');
    const n = p * q, phi = (p - 1) * (q - 1);
    if (n <= 255) throw new Error('p x q must be bigger than 255, or a letter does not fit in one block');
    if (U.gcd(e, phi) !== 1) throw new Error('e must be coprime with phi(n) = ' + phi);
    const d = U.modInverse(e, phi);
    return { p, q, n, phi, e, d };
  }

  // ---- signing with a real-sized modulus (280 bits, enough to hold a full 256-bit digest) ----
  function generateSigningKeys(bits) {
    bits = bits || 140;
    let p = null, q = null, n = 0n, phi = 0n, guard = 0;
    do {
      p = U.randomBigPrime(bits);
      q = U.randomBigPrime(bits);
      if (!p || !q || p === q) continue;
      n = p * q;
      phi = (p - 1n) * (q - 1n);
      guard++;
    } while ((n >> 256n) === 0n && guard < 12);   // make sure n exceeds a 256-bit digest
    let e = 65537n;
    if (!coprimeBig(e, phi)) {
      e = 3n;
      while (!coprimeBig(e, phi)) e += 2n;
    }
    const d = U.modInverseBig(e, phi);
    return { p, q, n, phi, e, d };
  }

  function coprimeBig(a, b) {
    a = a < 0n ? -a : a; b = b < 0n ? -b : b;
    while (b) { [a, b] = [b, a % b]; }
    return a === 1n;
  }

  // sign a SHA-256 digest: s = H^d mod n
  function signDigest(hexDigest, key) {
    const h = BigInt('0x' + hexDigest);
    if (h >= key.n) throw new Error('this digest is larger than the modulus; generate a bigger signing key');
    return U.powmod(h, key.d, key.n).toString(16).toUpperCase();
  }

  function verifyDigest(hexDigest, signatureHex, key) {
    const h = BigInt('0x' + hexDigest);
    const s = BigInt('0x' + signatureHex);
    const recovered = U.powmod(s, key.e, key.n);
    return { ok: recovered === h, recovered: recovered.toString(16).toUpperCase().padStart(64, '0') };
  }

  CC.RSA = { generateSigningKeys, signDigest, verifyDigest, generateKeys, encryptText, decryptText, encryptNumber, decryptNumber, fromPrimes, blockBytes, padBytes, unpadBytes };
})();

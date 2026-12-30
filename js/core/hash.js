/* ===== دوال الهاش: SHA-256 من الصفر + أثر الانهيار ===== */
(function () {
  const CC = (window.CC = window.CC || {});
  const U = CC.util;

  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  const H0 = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];

  const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;

  function padBytes(bytes) {
    const bitLen = bytes.length * 8;
    const withOne = bytes.concat([0x80]);
    while (withOne.length % 64 !== 56) withOne.push(0);
    const hi = Math.floor(bitLen / 0x100000000), lo = bitLen >>> 0;
    const lenBytes = [];
    for (let i = 3; i >= 0; i--) lenBytes.push((hi >>> (8 * i)) & 0xff);
    for (let i = 3; i >= 0; i--) lenBytes.push((lo >>> (8 * i)) & 0xff);
    return withOne.concat(lenBytes);
  }

  function compress(state, block) {
    const w = new Array(64);
    for (let i = 0; i < 16; i++) w[i] = ((block[i * 4] << 24) | (block[i * 4 + 1] << 16) | (block[i * 4 + 2] << 8) | block[i * 4 + 3]) >>> 0;
    for (let i = 16; i < 64; i++) {
      const s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
      const s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = state;
    for (let i = 0; i < 64; i++) {
      const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    return [(state[0] + a) >>> 0, (state[1] + b) >>> 0, (state[2] + c) >>> 0, (state[3] + d) >>> 0,
            (state[4] + e) >>> 0, (state[5] + f) >>> 0, (state[6] + g) >>> 0, (state[7] + h) >>> 0];
  }

  const wordsToHex = (words) => words.map(w => (w >>> 0).toString(16).padStart(8, '0')).join('').toUpperCase();

  function sha256(text) {
    const bytes = typeof text === 'string' ? U.utf8Bytes(text) : Array.from(text);
    const padded = padBytes(bytes);
    let state = H0.slice();
    const blocks = [];
    for (let i = 0; i < padded.length; i += 64) {
      const block = padded.slice(i, i + 64);
      state = compress(state, block);
      blocks.push(wordsToHex(state));
    }
    return { hex: wordsToHex(state), words: state, blocks, paddedLength: padded.length, blockCount: padded.length / 64 };
  }

  function hammingHex(a, b) {
    let bits = 0;
    for (let i = 0; i < a.length; i++) {
      let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
      while (x) { bits += x & 1; x >>= 1; }
    }
    return bits;
  }

  function avalanche(text, index) {
    const base = sha256(text);
    const chars = Array.from(text);
    if (!chars.length) return null;
    const i = Math.min(index ?? 0, chars.length - 1);
    const orig = chars[i];
    const replacement = orig === 'A' ? 'B' : 'A';
    chars[i] = replacement;
    const changed = chars.join('');
    const other = sha256(changed);
    const diff = hammingHex(base.hex, other.hex);
    return { base, other, changedText: changed, index: i, orig, replacement, diff, totalBits: 256, percent: (diff / 256) * 100 };
  }

  CC.Hash = { sha256, avalanche, hammingHex };
})();

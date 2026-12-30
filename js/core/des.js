/* ===== معيار تشفير البيانات DES (FIPS 46-3) — من الصفر ===== */
(function () {
  const CC = (window.CC = window.CC || {});
  const U = CC.util;

  const IP = [58,50,42,34,26,18,10,2, 60,52,44,36,28,20,12,4, 62,54,46,38,30,22,14,6, 64,56,48,40,32,24,16,8,
              57,49,41,33,25,17,9,1, 59,51,43,35,27,19,11,3, 61,53,45,37,29,21,13,5, 63,55,47,39,31,23,15,7];
  const FP = [40,8,48,16,56,24,64,32, 39,7,47,15,55,23,63,31, 38,6,46,14,54,22,62,30, 37,5,45,13,53,21,61,29,
              36,4,44,12,52,20,60,28, 35,3,43,11,51,19,59,27, 34,2,42,10,50,18,58,26, 33,1,41,9,49,17,57,25];
  const E = [32,1,2,3,4,5, 4,5,6,7,8,9, 8,9,10,11,12,13, 12,13,14,15,16,17, 16,17,18,19,20,21,
             20,21,22,23,24,25, 24,25,26,27,28,29, 28,29,30,31,32,1];
  const P = [16,7,20,21,29,12,28,17, 1,15,23,26,5,18,31,10, 2,8,24,14,32,27,3,9, 19,13,30,6,22,11,4,25];
  const PC1 = [57,49,41,33,25,17,9, 1,58,50,42,34,26,18, 10,2,59,51,43,35,27, 19,11,3,60,52,44,36,
               63,55,47,39,31,23,15, 7,62,54,46,38,30,22, 14,6,61,53,45,37,29, 21,13,5,28,20,12,4];
  const PC2 = [14,17,11,24,1,5, 3,28,15,6,21,10, 23,19,12,4,26,8, 16,7,27,20,13,2,
               41,52,31,37,47,55, 30,40,51,45,33,48, 44,49,39,56,34,53, 46,42,50,36,29,32];
  const SHIFTS = [1,1,2,2,2,2,2,2,1,2,2,2,2,2,2,1];
  const SBOX = [
    [[14,4,13,1,2,15,11,8,3,10,6,12,5,9,0,7],[0,15,7,4,14,2,13,1,10,6,12,11,9,5,3,8],[4,1,14,8,13,6,2,11,15,12,9,7,3,10,5,0],[15,12,8,2,4,9,1,7,5,11,3,14,10,0,6,13]],
    [[15,1,8,14,6,11,3,4,9,7,2,13,12,0,5,10],[3,13,4,7,15,2,8,14,12,0,1,10,6,9,11,5],[0,14,7,11,10,4,13,1,5,8,12,6,9,3,2,15],[13,8,10,1,3,15,4,2,11,6,7,12,0,5,14,9]],
    [[10,0,9,14,6,3,15,5,1,13,12,7,11,4,2,8],[13,7,0,9,3,4,6,10,2,8,5,14,12,11,15,1],[13,6,4,9,8,15,3,0,11,1,2,12,5,10,14,7],[1,10,13,0,6,9,8,7,4,15,14,3,11,5,2,12]],
    [[7,13,14,3,0,6,9,10,1,2,8,5,11,12,4,15],[13,8,11,5,6,15,0,3,4,7,2,12,1,10,14,9],[10,6,9,0,12,11,7,13,15,1,3,14,5,2,8,4],[3,15,0,6,10,1,13,8,9,4,5,11,12,7,2,14]],
    [[2,12,4,1,7,10,11,6,8,5,3,15,13,0,14,9],[14,11,2,12,4,7,13,1,5,0,15,10,3,9,8,6],[4,2,1,11,10,13,7,8,15,9,12,5,6,3,0,14],[11,8,12,7,1,14,2,13,6,15,0,9,10,4,5,3]],
    [[12,1,10,15,9,2,6,8,0,13,3,4,14,7,5,11],[10,15,4,2,7,12,9,5,6,1,13,14,0,11,3,8],[9,14,15,5,2,8,12,3,7,0,4,10,1,13,11,6],[4,3,2,12,9,5,15,10,11,14,1,7,6,0,8,13]],
    [[4,11,2,14,15,0,8,13,3,12,9,7,5,10,6,1],[13,0,11,7,4,9,1,10,14,3,5,12,2,15,8,6],[1,4,11,13,12,3,7,14,10,15,6,8,0,5,9,2],[6,11,13,8,1,4,10,7,9,5,0,15,14,2,3,12]],
    [[13,2,8,4,6,15,11,1,10,9,3,14,5,0,12,7],[1,15,13,8,10,3,7,4,12,5,6,11,0,14,9,2],[7,11,4,1,9,12,14,2,0,6,10,13,15,3,5,8],[2,1,14,7,4,10,8,13,15,12,9,0,3,5,6,11]]
  ];

  function bytesToBits(bytes) {
    const bits = [];
    for (const b of bytes) for (let i = 7; i >= 0; i--) bits.push((b >> i) & 1);
    return bits;
  }
  function bitsToBytes(bits) {
    const out = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | (bits[i + j] || 0);
      out.push(v);
    }
    return out;
  }
  function permute(bits, table) { return table.map(p => bits[p - 1]); }
  function xorBits(a, b) { return a.map((v, i) => v ^ b[i]); }
  function leftShift(arr, n) { return arr.slice(n).concat(arr.slice(0, n)); }
  function bitsToHex(bits) { return U.bytesToHex(bitsToBytes(bits)).toUpperCase(); }
  function hexToBits(hex) { return bytesToBits(U.hexToBytes(hex)); }

  // توليد 16 مفتاحًا فرعيًا (48 بت لكل واحد)
  function keySchedule(keyHex, withTrace) {
    const keyBits = hexToBits(keyHex).slice(0, 64);
    while (keyBits.length < 64) keyBits.push(0);
    const cd = permute(keyBits, PC1);
    let C = cd.slice(0, 28), D = cd.slice(28);
    const subkeys = [], trace = [];
    for (let i = 0; i < 16; i++) {
      C = leftShift(C, SHIFTS[i]);
      D = leftShift(D, SHIFTS[i]);
      const k = permute(C.concat(D), PC2);
      subkeys.push(k);
      if (withTrace) trace.push({ round: i + 1, shift: SHIFTS[i], C: C.join(''), D: D.join(''), k: bitsToHex(k) });
    }
    return { subkeys, trace };
  }

  function feistel(R, subkey) {
    const expanded = permute(R, E);
    const mixed = xorBits(expanded, subkey);
    let out = [];
    for (let i = 0; i < 8; i++) {
      const six = mixed.slice(i * 6, i * 6 + 6);
      const row = (six[0] << 1) | six[5];
      const col = (six[1] << 3) | (six[2] << 2) | (six[3] << 1) | six[4];
      const val = SBOX[i][row][col];
      out = out.concat([(val >> 3) & 1, (val >> 2) & 1, (val >> 1) & 1, val & 1]);
    }
    return permute(out, P);
  }

  // تشفير بلوك واحد (8 بايت) ويعيد أيضًا أثر كل جولة
  function encryptBlock(keyHex, dataHex, withTrace) {
    const { subkeys } = keySchedule(keyHex);
    const dataBits = hexToBits(dataHex).slice(0, 64);
    while (dataBits.length < 64) dataBits.push(0);
    const ip = permute(dataBits, IP);
    let L = ip.slice(0, 32), R = ip.slice(32);
    const rounds = [];
    for (let i = 0; i < 16; i++) {
      const f = feistel(R, subkeys[i]);
      const newR = xorBits(L, f);
      L = R; R = newR;
      if (withTrace) rounds.push({ round: i + 1, subkey: bitsToHex(subkeys[i]), L: bitsToHex(L), R: bitsToHex(R) });
    }
    const pre = R.concat(L);
    const out = permute(pre, FP);
    return { hex: bitsToHex(out), rounds, ip: bitsToHex(ip), subkeys: subkeys.map(bitsToHex) };
  }

  function decryptBlock(keyHex, dataHex, withTrace) {
    const { subkeys } = keySchedule(keyHex);
    const rev = subkeys.slice().reverse();
    const dataBits = hexToBits(dataHex).slice(0, 64);
    while (dataBits.length < 64) dataBits.push(0);
    const ip = permute(dataBits, IP);
    let L = ip.slice(0, 32), R = ip.slice(32);
    const rounds = [];
    for (let i = 0; i < 16; i++) {
      const f = feistel(R, rev[i]);
      const newR = xorBits(L, f);
      L = R; R = newR;
      if (withTrace) rounds.push({ round: i + 1, subkey: bitsToHex(rev[i]), L: bitsToHex(L), R: bitsToHex(R) });
    }
    const out = permute(R.concat(L), FP);
    return { hex: bitsToHex(out), rounds };
  }

  function pad(bytes) {
    const padLen = 8 - (bytes.length % 8);
    const out = bytes.slice();
    for (let i = 0; i < padLen; i++) out.push(padLen);
    return out;
  }
  function unpad(bytes) {
    const padLen = bytes[bytes.length - 1];
    if (padLen < 1 || padLen > 8) return bytes;
    return bytes.slice(0, bytes.length - padLen);
  }

  function encryptText(text, keyHex, withTrace) {
    const key = normalizeKey(keyHex);
    const data = pad(U.utf8Bytes(text));
    const blocks = [], rounds = [];
    for (let i = 0; i < data.length; i += 8) {
      const res = encryptBlock(key, U.bytesToHex(data.slice(i, i + 8)), withTrace && i === 0);
      blocks.push(res.hex);
      if (res.rounds) rounds.push(...res.rounds);
    }
    return { output: blocks.join(''), rounds, key };
  }

  function decryptText(hex, keyHex, withTrace) {
    const key = normalizeKey(keyHex);
    const data = U.hexToBytes(hex);
    const blocks = [];
    let rounds = [];
    for (let i = 0; i < data.length; i += 8) {
      const res = decryptBlock(key, U.bytesToHex(data.slice(i, i + 8)), withTrace && i === 0);
      blocks.push(...U.hexToBytes(res.hex));
      if (res.rounds && !rounds.length) rounds = res.rounds;
    }
    const text = U.bytesToUtf8(unpad(blocks));
    if (text === null) throw new Error('that did not decrypt to valid text: check the key and the ciphertext (the output is random bytes)');
    return { output: text, rounds, key };
  }

  function normalizeKey(keyHex) {
    const clean = String(keyHex || '').replace(/[^0-9a-fA-F]/g, '').toUpperCase();
    if (clean.length < 16) throw new Error('the key must be 16 hex digits (64 bits), for example 133457799BBCDFF1');
    return clean.slice(0, 16);
  }

  // every intermediate value of one block, for the walkthrough on the DES page
  function explain(keyHex, blockHex, dec) {
    const keys = keySchedule(keyHex).subkeys;
    if (dec) keys.reverse();
    const ip = permute(hexToBits(blockHex), IP);
    let L = ip.slice(0, 32), R = ip.slice(32);
    const rounds = keys.map((k, i) => {
      const e = permute(R, E), x = xorBits(e, k), boxes = [];
      for (let b = 0; b < 8; b++) {
        const six = x.slice(b * 6, b * 6 + 6);
        const row = six[0] * 2 + six[5], col = parseInt(six.slice(1, 5).join(''), 2);
        boxes.push({ in: six.join(''), row, col, out: SBOX[b][row][col].toString(2).padStart(4, '0') });
      }
      const p = permute(boxes.map(b => b.out).join('').split('').map(Number), P);
      const step = { n: i + 1, keyNo: dec ? 16 - i : i + 1, L: bitsToHex(L), R: bitsToHex(R), E: bitsToHex(e),
        K: bitsToHex(k), X: bitsToHex(x), boxes, P: bitsToHex(p), newR: bitsToHex(xorBits(L, p)) };
      [L, R] = [R, xorBits(L, p)];
      return step;
    });
    return { input: blockHex.toUpperCase(), ip: bitsToHex(ip), rounds, out: bitsToHex(permute(R.concat(L), FP)) };
  }

  CC.DES = { explain, encryptText, decryptText, encryptBlock, decryptBlock, keySchedule, normalizeKey, pad, unpad };
})();

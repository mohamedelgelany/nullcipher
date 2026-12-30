/* ===== AES (FIPS-197) — من الصفر، مع أثر كل خطوة ===== */
(function () {
  const CC = (window.CC = window.CC || {});
  const U = CC.util;

  // ضرب في حقل جالوا GF(2^8) بالنسبة لكثيرة الحدود x^8+x^4+x^3+x+1
  function xtime(a) { a <<= 1; if (a & 0x100) a ^= 0x11b; return a & 0xff; }
  function gmul(a, b) {
    let p = 0;
    for (let i = 0; i < 8; i++) {
      if (b & 1) p ^= a;
      b >>= 1;
      a = xtime(a);
    }
    return p & 0xff;
  }
  function ginv(a) {
    if (a === 0) return 0;
    for (let b = 1; b < 256; b++) if (gmul(a, b) === 1) return b;
    return 0;
  }
  const rotl8 = (x, n) => ((x << n) | (x >> (8 - n))) & 0xff;

  // جدول S يُبنى رياضيًا: معكوس في GF ثم تحويل أفيني
  const SBOX = new Uint8Array(256), INV_SBOX = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    const inv = ginv(i);
    const s = (inv ^ rotl8(inv, 1) ^ rotl8(inv, 2) ^ rotl8(inv, 3) ^ rotl8(inv, 4) ^ 0x63) & 0xff;
    SBOX[i] = s;
    INV_SBOX[s] = i;
  }

  const RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36, 0x6c, 0xd8, 0xab, 0x4d];

  function expandKey(key) {
    const Nk = key.length / 4;
    const Nr = Nk + 6;
    const words = [];
    for (let i = 0; i < Nk; i++) words.push(key.slice(4 * i, 4 * i + 4));
    for (let i = Nk; i < 4 * (Nr + 1); i++) {
      let temp = words[i - 1].slice();
      if (i % Nk === 0) {
        temp = [temp[1], temp[2], temp[3], temp[0]].map(b => SBOX[b]);
        temp[0] ^= RCON[(i / Nk) - 1];
      } else if (Nk > 6 && i % Nk === 4) {
        temp = temp.map(b => SBOX[b]);
      }
      words.push(words[i - Nk].map((b, j) => b ^ temp[j]));
    }
    const roundKeys = [];
    for (let r = 0; r <= Nr; r++) {
      const rk = [];
      for (let w = 0; w < 4; w++) rk.push(...words[r * 4 + w]);
      roundKeys.push(rk);
    }
    return { roundKeys, Nr, Nk };
  }

  // الحالة تُخزَّن كـ16 بايت بترتيب الأعمدة: state[r + 4c]
  const toHex = (state) => U.bytesToHex(state).toUpperCase();
  const grid = (state) => {
    const rows = [[], [], [], []];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) rows[r].push(state[r + 4 * c]);
    return rows;
  };

  function addRoundKey(state, rk) { return state.map((b, i) => b ^ rk[i]); }
  function subBytes(state) { return state.map(b => SBOX[b]); }
  function invSubBytes(state) { return state.map(b => INV_SBOX[b]); }
  function shiftRows(state) {
    const out = state.slice();
    for (let r = 1; r < 4; r++) for (let c = 0; c < 4; c++) out[r + 4 * c] = state[r + 4 * ((c + r) % 4)];
    return out;
  }
  function invShiftRows(state) {
    const out = state.slice();
    for (let r = 1; r < 4; r++) for (let c = 0; c < 4; c++) out[r + 4 * ((c + r) % 4)] = state[r + 4 * c];
    return out;
  }
  function mixColumns(state) {
    const out = state.slice();
    for (let c = 0; c < 4; c++) {
      const a = [state[4 * c], state[4 * c + 1], state[4 * c + 2], state[4 * c + 3]];
      out[4 * c]     = gmul(a[0], 2) ^ gmul(a[1], 3) ^ a[2] ^ a[3];
      out[4 * c + 1] = a[0] ^ gmul(a[1], 2) ^ gmul(a[2], 3) ^ a[3];
      out[4 * c + 2] = a[0] ^ a[1] ^ gmul(a[2], 2) ^ gmul(a[3], 3);
      out[4 * c + 3] = gmul(a[0], 3) ^ a[1] ^ a[2] ^ gmul(a[3], 2);
    }
    return out;
  }
  function invMixColumns(state) {
    const out = state.slice();
    for (let c = 0; c < 4; c++) {
      const a = [state[4 * c], state[4 * c + 1], state[4 * c + 2], state[4 * c + 3]];
      out[4 * c]     = gmul(a[0], 14) ^ gmul(a[1], 11) ^ gmul(a[2], 13) ^ gmul(a[3], 9);
      out[4 * c + 1] = gmul(a[0], 9) ^ gmul(a[1], 14) ^ gmul(a[2], 11) ^ gmul(a[3], 13);
      out[4 * c + 2] = gmul(a[0], 13) ^ gmul(a[1], 9) ^ gmul(a[2], 14) ^ gmul(a[3], 11);
      out[4 * c + 3] = gmul(a[0], 11) ^ gmul(a[1], 13) ^ gmul(a[2], 9) ^ gmul(a[3], 14);
    }
    return out;
  }

  function encryptBlock(key, block, withTrace) {
    const { roundKeys, Nr } = expandKey(key);
    let state = addRoundKey(block.slice(0, 16), roundKeys[0]);
    const rounds = [];
    if (withTrace) rounds.push({ round: 0, label: 'AddRoundKey', state: toHex(state), grid: grid(state) });
    for (let r = 1; r <= Nr; r++) {
      state = subBytes(state);
      const afterSub = toHex(state);
      state = shiftRows(state);
      const afterShift = toHex(state);
      let afterMix = null;
      if (r !== Nr) { state = mixColumns(state); afterMix = toHex(state); }
      state = addRoundKey(state, roundKeys[r]);
      if (withTrace) rounds.push({
        round: r, afterSub, afterShift, afterMix, afterAdd: toHex(state),
        grid: grid(state), subGrid: grid(U.hexToBytes(afterSub)),
        shiftGrid: grid(U.hexToBytes(afterShift)),
        mixGrid: afterMix ? grid(U.hexToBytes(afterMix)) : null,
        roundKey: U.bytesToHex(roundKeys[r]).toUpperCase()
      });
    }
    return { bytes: state, hex: toHex(state), rounds, Nr };
  }

  function decryptBlock(key, block, withTrace) {
    const { roundKeys, Nr } = expandKey(key);
    let state = addRoundKey(block.slice(0, 16), roundKeys[Nr]);
    const rounds = [];
    if (withTrace) rounds.push({ round: 0, state: toHex(state), grid: grid(state) });
    for (let r = Nr - 1; r >= 0; r--) {
      state = invShiftRows(state);
      const afterShift = toHex(state);
      state = invSubBytes(state);
      const afterSub = toHex(state);
      state = addRoundKey(state, roundKeys[r]);
      const afterAdd = toHex(state);
      let afterMix = null;
      if (r !== 0) { state = invMixColumns(state); afterMix = toHex(state); }
      if (withTrace) rounds.push({ round: Nr - r, afterShift, afterSub, afterAdd, afterMix,
        state: toHex(state), grid: grid(state), roundKey: U.bytesToHex(roundKeys[r]).toUpperCase() });
    }
    return { bytes: state, hex: toHex(state), rounds };
  }

  function pad(bytes) {
    const n = 16 - (bytes.length % 16);
    const out = bytes.slice();
    for (let i = 0; i < n; i++) out.push(n);
    return out;
  }
  function unpad(bytes) {
    const n = bytes[bytes.length - 1];
    if (n < 1 || n > 16) return bytes;
    return bytes.slice(0, bytes.length - n);
  }

  function normalizeKey(keyHex) {
    const clean = String(keyHex || '').replace(/[^0-9a-fA-F]/g, '');
    if (![32, 48, 64].includes(clean.length)) throw new Error('the key must be 32, 48 or 64 hex digits (128, 192 or 256 bits)');
    return U.hexToBytes(clean);
  }

  function encryptText(text, keyHex, withTrace) {
    const key = normalizeKey(keyHex);
    const data = pad(U.utf8Bytes(text));
    const blocks = [];
    let rounds = [];
    for (let i = 0; i < data.length; i += 16) {
      const res = encryptBlock(key, data.slice(i, i + 16), withTrace && i === 0);
      blocks.push(res.hex);
      if (res.rounds && !rounds.length) rounds = res.rounds;
    }
    return { output: blocks.join(''), rounds, blocks };
  }

  function decryptText(hex, keyHex, withTrace) {
    const key = normalizeKey(keyHex);
    const data = U.hexToBytes(hex);
    if (!data.length || data.length % 16) throw new Error('the ciphertext must be a multiple of 16 bytes (32 hex digits per block)');
    const blocks = [];
    let rounds = [];
    for (let i = 0; i < data.length; i += 16) {
      const res = decryptBlock(key, data.slice(i, i + 16), withTrace && i === 0);
      blocks.push(...res.bytes);
      if (res.rounds && !rounds.length) rounds = res.rounds;
    }
    const text = U.bytesToUtf8(unpad(blocks));
    if (text === null) throw new Error('decryption did not produce valid text: the key or the ciphertext is wrong');
    return { output: text, rounds };
  }

  // ---- raw byte modes used by the ECB/CBC image demo (one key expansion for the whole buffer) ----
  function encryptBytesECB(key, bytes) {
    const { roundKeys, Nr } = expandKey(key);
    const out = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i += 16) {
      let state = addRoundKey(Array.from(bytes.slice(i, i + 16)), roundKeys[0]);
      for (let r = 1; r <= Nr; r++) {
        state = subBytes(state);
        state = shiftRows(state);
        if (r !== Nr) state = mixColumns(state);
        state = addRoundKey(state, roundKeys[r]);
      }
      out.set(state, i);
    }
    return out;
  }

  function encryptBytesCBC(key, bytes, iv) {
    const { roundKeys, Nr } = expandKey(key);
    const out = new Uint8Array(bytes.length);
    let prev = Array.from(iv.slice(0, 16));
    for (let i = 0; i < bytes.length; i += 16) {
      const block = Array.from(bytes.slice(i, i + 16)).map((b, j) => b ^ prev[j]);
      let state = addRoundKey(block, roundKeys[0]);
      for (let r = 1; r <= Nr; r++) {
        state = subBytes(state);
        state = shiftRows(state);
        if (r !== Nr) state = mixColumns(state);
        state = addRoundKey(state, roundKeys[r]);
      }
      out.set(state, i);
      prev = state.slice();
    }
    return out;
  }

  function randomKey() {
    const k = new Uint8Array(16);
    (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(k) : k.forEach((_, i) => (k[i] = Math.floor(Math.random() * 256)));
    return k;
  }

  CC.AES = { encryptText, decryptText, encryptBlock, decryptBlock, expandKey, normalizeKey, SBOX, gmul, pad, unpad, encryptBytesECB, encryptBytesCBC, randomKey };
})();

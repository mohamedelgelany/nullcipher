/* ===== Avalanche effect on AES-128, computed live ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;
  const esc = ui.esc;

  function toHex(bytes) {
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  function parseKey(text) {
    const clean = String(text || '').replace(/[^0-9a-fA-F]/g, '').slice(0, 32);
    if (clean.length !== 32) return null;
    const out = new Uint8Array(16);
    for (let i = 0; i < 16; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16);
    return out;
  }
  function blockOf(text) {
    const bytes = CC.MD5.utf8Bytes(String(text || ''));
    const out = new Uint8Array(16).fill(0x20);
    for (let i = 0; i < Math.min(16, bytes.length); i++) out[i] = bytes[i];
    return out;
  }
  function popcount(x) { let n = 0; while (x) { n += x & 1; x >>= 1; } return n; }
  function changedBits(a, b) {
    let bits = 0;
    const flags = [];
    for (let i = 0; i < a.length; i++) {
      const x = a[i] ^ b[i];
      bits += popcount(x);
      for (let k = 0; k < 8; k++) flags.push(((x >> (7 - k)) & 1) === 1);
    }
    return { bits, flags };
  }
  function flip(buf, bitIndex) {
    const out = Uint8Array.from(buf);
    out[bitIndex >> 3] ^= 1 << (7 - (bitIndex & 7));
    return out;
  }

  const TRIALS = 8;

  function render(root) {
    const inEl = root.querySelector('#av-in');
    const keyEl = root.querySelector('#av-key');
    const bitEl = root.querySelector('#av-bit');
    const bitVal = root.querySelector('#av-bitval');
    const grid = root.querySelector('#av-grid');
    const count = root.querySelector('#av-count');
    const result = root.querySelector('#av-result');
    const trialsOut = root.querySelector('#av-trials-out');

    const cells = [];
    for (let i = 0; i < 128; i++) {
      const d = document.createElement('div');
      d.className = 'bit';
      d.title = 'bit ' + i;
      grid.appendChild(d);
      cells.push(d);
    }

    function hexRows(label, bytes, flags, highlight) {
      const bytesChanged = new Array(16).fill(false);
      if (highlight) for (let i = 0; i < 128; i++) if (flags[i]) bytesChanged[i >> 3] = true;
      const row = document.createElement('div');
      row.className = 'av-hexrow';
      const tag = document.createElement('span');
      tag.className = 'av-tag';
      tag.textContent = label;
      row.appendChild(tag);
      const box = document.createElement('span');
      box.className = 'av-bytes';
      for (let i = 0; i < bytes.length; i++) {
        const s = document.createElement('span');
        s.className = 'av-byte' + (highlight && bytesChanged[i] ? ' hit' : '');
        s.textContent = bytes[i].toString(16).padStart(2, '0').toUpperCase();
        box.appendChild(s);
      }
      row.appendChild(box);
      return row;
    }

    function run(bitIndex) {
      const key = parseKey(keyEl.value);
      if (!key) {
        result.innerHTML = '<div class="err">The key has to be exactly 32 hex digits (16 bytes).</div>';
        return null;
      }
      const plain = blockOf(inEl.value);
      const flipped = flip(plain, bitIndex);
      const c1 = CC.AES.encryptBytesECB(key, plain);
      const c2 = CC.AES.encryptBytesECB(key, flipped);
      const { bits, flags } = changedBits(c1, c2);
      const pct = (bits / 128) * 100;

      bitVal.textContent = 'bit ' + bitIndex + ' = byte ' + (bitIndex >> 3) + ', bit ' + (7 - (bitIndex & 7)) + ' from the left';
      cells.forEach((c, i) => c.classList.toggle('diff', flags[i]));
      count.innerHTML = '<b>' + bits + '</b> of 128 bits changed (' + pct.toFixed(1) + '%)';

      result.innerHTML = '';
      result.appendChild(hexRows('plain 1', plain, null, false));
      result.appendChild(hexRows('plain 2', flipped, null, false));
      result.appendChild(hexRows('cipher 1', c1, null, false));
      result.appendChild(hexRows('cipher 2', c2, flags, true));
      const bar = document.createElement('div');
      bar.className = 'av-meter';
      bar.innerHTML = '<span style="width:' + pct.toFixed(1) + '%"></span>';
      const note = document.createElement('div');
      note.className = 'case-note';
      note.textContent = 'One flipped bit in the plaintext, ' + bits + ' flipped bits in the ciphertext.';
      result.appendChild(bar);
      result.appendChild(note);
      return { bits, pct };
    }

    function runTrials() {
      const key = parseKey(keyEl.value);
      if (!key) { result.innerHTML = '<div class="err">The key has to be exactly 32 hex digits (16 bytes).</div>'; return; }
      const plain = blockOf(inEl.value);
      const rows = [];
      const used = new Set();
      for (let t = 0; t < TRIALS; t++) {
        let b;
        do { b = Math.floor(Math.random() * 128); } while (used.has(b) && used.size < 128);
        used.add(b);
        const c1 = CC.AES.encryptBytesECB(key, plain);
        const c2 = CC.AES.encryptBytesECB(key, flip(plain, b));
        const { bits } = changedBits(c1, c2);
        rows.push({ bit: b, bits, pct: (bits / 128) * 100 });
      }
      const avg = rows.reduce((s, r) => s + r.pct, 0) / rows.length;
      trialsOut.innerHTML = '<div class="av-trials-head">' + TRIALS + ' trials, one bit flipped each time</div>'
        + rows.map(r => '<div class="av-trial"><span class="mono">bit ' + String(r.bit).padStart(3, ' ')
          + '</span><span class="av-trial-bar"><i style="width:' + r.pct.toFixed(1) + '%"></i></span>'
          + '<span class="mono">' + r.bits + '/128</span><span class="mono dim">' + r.pct.toFixed(1) + '%</span></div>').join('')
        + '<div class="av-trial avg"><span class="mono">mean</span><span class="av-trial-bar"><i style="width:' + avg.toFixed(1) + '%"></i></span>'
        + '<span class="mono"></span><span class="mono"><b>' + avg.toFixed(1) + '%</b></span></div>';
      run(Number(bitEl.value));
    }

    bitEl.addEventListener('input', () => run(Number(bitEl.value)));
    inEl.addEventListener('input', () => run(Number(bitEl.value)));
    keyEl.addEventListener('change', () => run(Number(bitEl.value)));
    root.querySelector('#av-random').addEventListener('click', () => {
      const b = Math.floor(Math.random() * 128);
      bitEl.value = String(b);
      run(b);
    });
    root.querySelector('#av-trials').addEventListener('click', runTrials);
    root.querySelector('#av-reset').addEventListener('click', () => {
      keyEl.value = '000102030405060708090a0b0c0d0e0f';
      inEl.value = 'Attack at dawn!!';
      bitEl.value = '0';
      run(0);
      trialsOut.innerHTML = '';
    });

    run(0);
  }

  const baseAes = CC.views.aes;
  CC.views.aes = function (root) {
    baseAes(root);
    const card = ui.html(`
      <div class="case" id="aes-avalanche">
        <div class="case-head">
          <h3>Flip one bit and watch half the block change</h3>
          <span class="badge info">computed live by the AES in this page</span>
        </div>
        <p class="lede">AES is built so that one changed input bit spreads across the whole 128-bit block within two rounds. Change a single bit of the plaintext below: the two ciphertexts are both produced by this page's AES implementation, and the grid lights up every output bit that moved.</p>
        <div class="grid2">
          <div>
            <div class="field">
              <label for="av-in"><span>Plaintext block</span><span class="hint">16 bytes, padded with spaces</span></label>
              <input type="text" id="av-in" dir="ltr" value="Attack at dawn!!">
            </div>
            <div class="field">
              <label for="av-key"><span>AES-128 key (hex)</span><span class="hint">32 hex digits</span></label>
              <input type="text" id="av-key" dir="ltr" value="000102030405060708090a0b0c0d0e0f">
            </div>
            <div class="field">
              <label for="av-bit"><span>Bit to flip</span><span class="hint mono" id="av-bitval">bit 0</span></label>
              <input class="slider" type="range" id="av-bit" min="0" max="127" value="0" step="1">
            </div>
            <div class="row" style="margin-bottom:12px">
              <button class="btn" id="av-random" type="button">Flip a random bit</button>
              <button class="btn alt" id="av-trials" type="button">Run 8 trials</button>
              <button class="btn ghost small" id="av-reset" type="button">Reset</button>
            </div>
            <div id="av-result" class="av-result"></div>
          </div>
          <div>
            <div class="viz">
              <div class="viz-title"><span>Ciphertext bits</span><span id="av-count"></span></div>
              <div class="bitgrid" id="av-grid"></div>
              <div class="legend"><span><i class="sw-diff"></i>bit changed</span><span><i class="sw-same"></i>bit unchanged</span></div>
            </div>
            <div class="av-trials" id="av-trials-out"></div>
          </div>
        </div>
        <div class="explain" style="margin-top:18px">
          <div>
            <h4>Why this is the line between AES and a substitution cipher</h4>
            <p>A Caesar or Playfair cipher moves each letter to another letter and stops there. Change one letter of the plaintext and one letter of the ciphertext moves: the rest of the message is untouched, so the letter statistics of the plaintext survive into the ciphertext and a frequency chart can pull them apart.</p>
            <p>AES instead mixes the block on purpose. SubBytes adds non-linearity, ShiftRows spreads each byte across the four columns, and MixColumns mixes four bytes into each output byte. After two rounds a single input bit has reached every byte, so the two ciphertexts look unrelated: about 64 of the 128 bits differ, every time.</p>
          </div>
          <div>
            <h4>What the numbers should say</h4>
            <ul class="weak">
              <li>One flipped plaintext bit gives a count close to 64 of 128, so about 50%.</li>
              <li>It is never exactly 64: the count varies a little from trial to trial. Anything from about 45 to 80 is normal for one block.</li>
              <li>Run the eight trials: the mean sits near 50% and no trial lands near 1 bit, which is what a substitution cipher would give.</li>
              <li>This is also why block ciphers are chained (CBC, CTR, GCM): a one-bit change in one block must not be traceable through the rest of the message.</li>
            </ul>
          </div>
        </div>
      </div>`);
    root.appendChild(card);
    render(card);
  };
})();

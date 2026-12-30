/* ===== AES ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;
  const esc = ui.esc;

  CC.views.aes = function (root) {
    root.innerHTML = `
      <div class="sec-head">
        <span class="eyebrow">Cipher 6 — today's standard</span>
        <h2 class="sec-title">AES — Advanced Encryption Standard</h2>
        <p class="sec-sub">The cipher behind HTTPS, WhatsApp and your bank. It works on a 128-bit block held as a 4x4 byte matrix and runs 10 rounds (128-bit key), 12 or 14. Each round substitutes bytes, shifts rows, mixes columns, then adds the round key.</p>
        <div class="tagrow"><span class="tag on">Symmetric</span><span class="tag">128-bit block</span><span class="tag">10 / 12 / 14 rounds</span><span class="tag">State matrix</span></div>
      </div>

      <div class="grid2">
        <div class="case">
          <div class="case-head"><h3>Try it</h3><span class="case-note" id="ae-keyinfo"></span></div>
          <div class="field">
            <label for="ae-in"><span>Text</span><span class="hint">Latin or Arabic</span></label>
            <textarea id="ae-in" dir="auto">أمن المعلومات</textarea>
          </div>
          <div class="field">
            <label for="ae-key"><span>Key (hex)</span><span class="hint">32, 48 or 64 digits</span></label>
            <input type="text" id="ae-key" dir="ltr" value="000102030405060708090a0b0c0d0e0f">
          </div>
          <div class="row">
            <button class="btn" id="ae-enc" type="button">Encrypt</button>
            <button class="btn alt" id="ae-dec" type="button">Decrypt</button>
            <button class="btn ghost small" id="ae-k128" type="button">128-bit key</button>
            <button class="btn ghost small" id="ae-k256" type="button">256-bit key</button>
          </div>
          <div id="ae-out" style="margin-top:14px"></div>
          <div class="viz" style="margin-top:14px">
            <div class="viz-title"><span>ECB mode weakness</span><span id="ae-ecb-note"></span></div>
            <p class="case-note" style="margin:0">In ECB every block is encrypted on its own with the same key, so identical blocks produce identical ciphertext. That is why real systems use CBC, CTR or GCM instead.</p>
          </div>
        </div>

        <div class="case" id="aes-state">
          <div class="case-head"><h3>The state matrix, step by step</h3><span class="case-note" id="ae-roundnote"></span></div>
          <div class="field">
            <label for="ae-round"><span>Round</span><span class="hint mono" id="ae-roundval">1</span></label>
            <input class="slider" type="range" id="ae-round" min="1" max="10" value="1" step="1">
          </div>
          <div class="row" style="margin-bottom:12px" id="ae-steps-btns"></div>
          <div class="viz">
            <div class="matrix-pair" id="ae-states"></div>
          </div>
          <div class="row" style="margin-top:12px">
            <button class="btn ghost small" id="ae-play" type="button">Play it through</button>
            <span class="case-note" id="ae-steplabel"></span>
          </div>
        </div>
      </div>


      <div class="case" id="aes-ecb">
        <div class="case-head"><h3>ECB vs CBC on a real image</h3><span class="badge warn">the classic demonstration</span></div>
        <p style="color:var(--dim);font-size:.9rem;margin-top:0">The same picture, the same AES key, two modes. To make the block structure visible on screen, this view is single-channel (one byte per pixel) and each 16-byte AES block is laid out as a 4x4 tile of pixels. That layout is a rendering choice for this demo: real AES works on 16-byte blocks of whatever data you hand it, not on pixels. ECB encrypts each block on its own, so two identical tiles always become the same ciphertext tile and the picture's outline survives. CBC XORs each block with the previous ciphertext block first, so identical tiles never repeat.</p>
        <div class="row" style="margin-bottom:12px">
          <button class="btn" id="ecb-run" type="button">Encrypt the image both ways</button>
          <button class="btn ghost small" id="ecb-sample" type="button">Built-in sample image</button>
          <label class="btn ghost small" for="ecb-file" style="cursor:pointer">Choose your own image</label>
          <input type="file" id="ecb-file" accept="image/*" style="display:none">
          <span class="case-note" id="ecb-note"></span>
        </div>
        <div class="ecb-grid">
          <figure class="ecb-fig"><canvas id="ecb-orig" width="160" height="160"></canvas><figcaption>Original, one byte per pixel</figcaption></figure>
          <figure class="ecb-fig"><canvas id="ecb-ecb" width="160" height="160"></canvas><figcaption>AES-128 ECB, one 4x4 tile per block</figcaption></figure>
          <figure class="ecb-fig"><canvas id="ecb-cbc" width="160" height="160"></canvas><figcaption>AES-128 CBC, random IV</figcaption></figure>
        </div>
        <div class="ecb-stats" id="ecb-stats"></div>
        <p class="case-note" style="margin:10px 0 0">The faint grid marks the 4x4 pixel tile boundaries so you can see where each 16-byte block begins and ends. It is drawn on top of all three pictures and is not part of AES.</p>
        <div class="explain" style="margin-top:16px">
          <div>
            <h4>Why ECB leaks the picture</h4>
            <p>ECB is a pure codebook: block in, block out, no memory. A photo is full of repeated 16-byte runs (flat sky, a wall, a solid shirt), and identical runs encrypt to identical ciphertext, so the large shapes survive as blocks of matching colour.</p>
          </div>
          <div>
            <h4>Why CBC fixes it, and what the IV does</h4>
            <p>CBC chains the blocks: each plaintext block is XORed with the previous ciphertext before encryption, so the same pixels never meet the same input twice. The IV is the random first "previous block"; it makes two encryptions of the same image differ, and it never has to be secret, only unique per message.</p>
          </div>
        </div>
      </div>
      <div class="case">
        <div class="explain">
          <div>
            <h4>How it works</h4>
            <ul>
              <li><strong>AddRoundKey:</strong> XOR the state with this round's key.</li>
              <li><strong>SubBytes:</strong> every byte is replaced through the S-box, built from the multiplicative inverse in GF(2^8) followed by an affine transform. This is where the non-linearity comes from.</li>
              <li><strong>ShiftRows:</strong> each row moves a different amount (0, 1, 2, 3), spreading each byte across the columns.</li>
              <li><strong>MixColumns:</strong> each column is multiplied by a fixed matrix inside GF(2^8), so four bytes mix together.</li>
              <li>One byte changed in the plaintext changes about half the output bytes after two rounds.</li>
            </ul>
          </div>
          <div>
            <h4>Where it breaks</h4>
            <ul class="weak">
              <li><strong>The algorithm itself holds:</strong> no practical attack beats 2^128 on AES-128; the weakest route is exhaustive search.</li>
              <li><strong>The mode is the problem:</strong> ECB reveals patterns, and CBC with a fixed IV gives the same ciphertext for the same plaintext.</li>
              <li><strong>Side channels:</strong> timing and power attacks hit sloppy implementations, especially table-based ones on hardware.</li>
              <li><strong>Key management:</strong> in practice the biggest risk is not the cipher but a reused or leaked key.</li>
            </ul>
          </div>
        </div>
        <div style="margin-top:18px">
          <h4 style="color:var(--amber);font-size:.92rem;margin:0 0 8px">If the professor asks</h4>
          <div class="qa">
            <details><summary>Why is AES considered secure?</summary><div class="a">Three reasons. The key is long: at least 128 bits. The round count is high enough: ten at minimum. And the design combines non-linearity (SubBytes) with diffusion (ShiftRows and MixColumns), so one changed bit spreads across the whole state within two rounds and no usable statistical relationship survives.</div></details>
            <details><summary>What is wrong with ECB mode?</summary><div class="a">Every block is encrypted independently with the same key, so identical plaintext blocks produce identical ciphertext blocks. That leaks structure: repeated data shows up, and images encrypted in ECB keep their outlines. The fix is a mode such as CBC, CTR or GCM, where each block depends on the previous one or on a changing counter.</div></details>
            <details><summary>What does MixColumns actually do?</summary><div class="a">It takes each column of four bytes and multiplies it by a fixed matrix inside the Galois field GF(2^8). The point is diffusion: after the next round, a change in one byte affects every byte of the column. Without it, a change would stay confined to its own column.</div></details>
            <details><summary>How does AES differ from DES in design?</summary><div class="a">DES is a Feistel network: one half of the block modifies the other. AES is a substitution-permutation network applied to the whole matrix: every byte goes through SubBytes, rows shift, columns mix. That spreads change faster, which is why ten rounds suffice in AES against sixteen in DES, with a block twice as large.</div></details>
          </div>
        </div>
      </div>
    `;

    const $ = (s) => root.querySelector(s);
    const input = $('#ae-in'), keyEl = $('#ae-key'), out = $('#ae-out');
    const roundSlider = $('#ae-round'), roundVal = $('#ae-roundval');
    const states = $('#ae-states'), stepsBtns = $('#ae-steps-btns');
    let data = null, step = 'sub', playTimer = null;

    const STEPS = [
      { id: 'sub', label: 'SubBytes' },
      { id: 'shift', label: 'ShiftRows' },
      { id: 'mix', label: 'MixColumns' },
      { id: 'add', label: 'AddRoundKey' }
    ];

    function stateHtml(grid, before, label) {
      const rows = grid.map((row, r) => row.map((b, c) => {
        const changed = before ? before[r + 4 * c] !== b : false;
        return `<div class="c ${changed ? 'changed' : ''}">${b.toString(16).padStart(2, '0')}</div>`;
      }).join('')).join('');
      return `<div><div class="state-label">${esc(label)}</div><div class="state">${rows}</div></div>`;
    }

    function hexGrid(hex) {
      const bytes = CC.util.hexToBytes(hex);
      const g = [[], [], [], []];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) g[r].push(bytes[r + 4 * c]);
      return g;
    }

    function render() {
      if (!data) return;
      const r = Number(roundSlider.value);
      const round = data.rounds.find(x => x.round === r) || data.rounds[1];
      if (!round) return;
      roundVal.textContent = r;
      $('#ae-roundnote').textContent = 'round ' + r + ' of ' + (data.rounds.length - 1);
      const before = hexGrid(r === 1 ? data.rounds[0].state : (data.dec ? data.rounds[r - 1].state : data.rounds[r - 1].afterAdd || data.rounds[r - 1].state));
      let pair = '', label = '';

      if (data.dec) {
        const chain = { shift: ['afterShift', 'InvShiftRows', 'rows shift back the other way'], sub: ['afterSub', 'InvSubBytes', 'each byte goes through the inverse S-box'],
          add: ['afterAdd', 'AddRoundKey', 'XOR with the round key, in reverse key order'], mix: ['afterMix', 'InvMixColumns', 'columns are multiplied by the inverse matrix'] };
        const prev = { shift: before, sub: round.afterShift && hexGrid(round.afterShift), add: hexGrid(round.afterSub), mix: hexGrid(round.afterAdd) }[step];
        const [field, name, text] = chain[step];
        pair = stateHtml(prev, null, 'before ' + name) + (round[field] ? stateHtml(hexGrid(round[field]), prev, 'after ' + name) : '');
        label = 'decrypting: ' + (round[field] ? text : 'the last round has no InvMixColumns');
      } else if (step === 'sub') {
        const after = hexGrid(round.afterSub);
        pair = stateHtml(before, null, 'before SubBytes') + stateHtml(after, before, 'after SubBytes');
        label = 'every byte goes through the S-box: a one-to-one, non-linear substitution';
      } else if (step === 'shift') {
        const b = hexGrid(round.afterSub), after = hexGrid(round.afterShift);
        pair = stateHtml(b, null, 'before ShiftRows') + stateHtml(after, b, 'after ShiftRows');
        label = 'rows shift right by 0, 1, 2 and 3 positions';
      } else if (step === 'mix') {
        if (!round.afterMix) {
          pair = stateHtml(hexGrid(round.afterShift), null, 'the last round has no MixColumns');
          label = 'round 10 skips MixColumns';
        } else {
          const b = hexGrid(round.afterShift), after = hexGrid(round.afterMix);
          pair = stateHtml(b, null, 'before MixColumns') + stateHtml(after, b, 'after MixColumns');
          label = 'each column is multiplied by a fixed matrix inside GF(2^8)';
        }
      } else {
        const b = hexGrid(round.afterMix || round.afterShift), after = hexGrid(round.afterAdd);
        pair = stateHtml(b, null, 'before AddRoundKey') + stateHtml(after, b, 'after AddRoundKey');
        label = 'XOR with the round key: ' + round.roundKey.slice(0, 16) + '...';
      }
      states.innerHTML = pair;
      $('#ae-steplabel').textContent = label;
      stepsBtns.querySelectorAll('button').forEach(b => {
        const disabled = b.dataset.step === 'mix' && !round.afterMix;
        b.disabled = disabled;
        b.className = 'btn ' + (b.dataset.step === step ? '' : 'ghost') + ' small';
      });
    }

    function buildStepButtons() {
      stepsBtns.innerHTML = '';
      STEPS.forEach(s => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn ghost small';
        b.dataset.step = s.id;
        b.textContent = s.label;
        b.addEventListener('click', () => { step = s.id; render(); });
        stepsBtns.appendChild(b);
      });
    }

    const memory = CC.ui.cipherMemory();
    function run(dir) {
      try {
        const key = keyEl.value.trim();
        const res = dir === 'enc' ? CC.AES.encryptText(input.value, key, true) : CC.AES.decryptText(memory.pick(input.value).replace(/[^0-9a-fA-F]/g, ''), key, true);
        data = res;
        data.dec = dir === 'dec';
        if (dir === 'enc') memory.save(input.value, res.output);
        out.innerHTML = '';
        if (dir === 'enc') {
          out.appendChild(ui.outBox('Ciphertext (hex)', res.output, { hex: true }));
          const blocks = res.blocks || [];
          const dup = blocks.length - new Set(blocks).size;
          $('#ae-ecb-note').textContent = blocks.length > 1 ? (dup ? dup + ' duplicate blocks!' : blocks.length + ' blocks, no repeats') : 'text under 16 bytes';
        } else {
          out.appendChild(ui.outBox('Decrypted text', res.output, { arabic: true }));
        }
        const nr = res.rounds.length - 1;
        roundSlider.max = nr;
        if (Number(roundSlider.value) > nr) roundSlider.value = nr;
        $('#ae-keyinfo').textContent = (key.replace(/[^0-9a-fA-F]/g, '').length * 4) + ' bits, ' + nr + ' rounds';
        render();
      } catch (e) {
        out.innerHTML = '<div class="err">' + esc(e.message) + '</div>';
      }
    }

    roundSlider.addEventListener('input', render);
    $('#ae-enc').addEventListener('click', () => { clearInterval(playTimer); run('enc'); });
    $('#ae-dec').addEventListener('click', () => { clearInterval(playTimer); run('dec'); });
    $('#ae-k128').addEventListener('click', () => { keyEl.value = '000102030405060708090a0b0c0d0e0f'; run('enc'); });
    $('#ae-k256').addEventListener('click', () => { keyEl.value = '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f'; run('enc'); });
    $('#ae-play').addEventListener('click', () => {
      clearInterval(playTimer);
      let i = 1, s = 0;
      playTimer = setInterval(() => {
        step = STEPS[s].id;
        roundSlider.value = i;
        render();
        s++;
        if (s >= STEPS.length) { s = 0; i++; }
        if (i > Number(roundSlider.max)) clearInterval(playTimer);
      }, 700);
    });

    buildStepButtons();
    run('enc');

    // ===== ECB vs CBC on an image =====
    (function initEcb() {
      const orig = root.querySelector('#ecb-orig');
      const ecbC = root.querySelector('#ecb-ecb');
      const cbcC = root.querySelector('#ecb-cbc');
      const note = root.querySelector('#ecb-note');
      const stats = root.querySelector('#ecb-stats');
      const SIZE = 160;          // pixels per side
      const BLK = 4;             // a 16-byte AES block is drawn as a 4x4 pixel tile
      const BW = SIZE / BLK, BH = SIZE / BLK;

      function drawSample() {
        const c = document.createElement('canvas');
        c.width = SIZE; c.height = SIZE;
        const g = c.getContext('2d');
        // colours picked so the single-channel view keeps strong contrast
        const sky = g.createLinearGradient(0, 0, 0, SIZE);
        sky.addColorStop(0, '#0ea5e9');
        sky.addColorStop(1, '#bae6fd');
        g.fillStyle = sky; g.fillRect(0, 0, SIZE, SIZE);
        g.fillStyle = '#fde047';
        g.beginPath(); g.arc(112, 42, 23, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#0f172a';
        g.beginPath(); g.moveTo(-6, 122); g.lineTo(52, 44); g.lineTo(110, 122); g.closePath(); g.fill();
        g.fillStyle = '#3730a3';
        g.beginPath(); g.moveTo(60, 122); g.lineTo(118, 58); g.lineTo(176, 122); g.closePath(); g.fill();
        g.fillStyle = '#15803d'; g.fillRect(0, 122, SIZE, SIZE - 122);
        g.fillStyle = '#14532d'; g.fillRect(0, 122, SIZE, 5);
        // a few cloud bands so the sky itself has repeating rows
        g.fillStyle = 'rgba(248,250,252,.85)';
        g.fillRect(0, 70, 58, 10); g.fillRect(96, 86, 64, 9);
        g.fillStyle = '#f8fafc';
        g.font = 'bold 34px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText('AES', SIZE / 2, 156);
        return c;
      }

      // one byte per pixel: luminance of the source picture
      function grayOf(canvas) {
        const d = canvas.getContext('2d').getImageData(0, 0, SIZE, SIZE).data;
        const gray = new Uint8Array(SIZE * SIZE);
        for (let i = 0, j = 0; j < gray.length; i += 4, j++) {
          gray[j] = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
        }
        return gray;
      }

      // raster order: tile by tile, 4 rows of 4 bytes inside each tile
      function toBlocks(gray) {
        const buf = new Uint8Array(SIZE * SIZE);
        let k = 0;
        for (let by = 0; by < BH; by++) {
          for (let bx = 0; bx < BW; bx++) {
            for (let r = 0; r < BLK; r++) {
              for (let c = 0; c < BLK; c++) buf[k++] = gray[(by * BLK + r) * SIZE + bx * BLK + c];
            }
          }
        }
        return buf;
      }

      function fromBlocks(buf) {
        const gray = new Uint8Array(SIZE * SIZE);
        let k = 0;
        for (let by = 0; by < BH; by++) {
          for (let bx = 0; bx < BW; bx++) {
            for (let r = 0; r < BLK; r++) {
              for (let c = 0; c < BLK; c++) gray[(by * BLK + r) * SIZE + bx * BLK + c] = buf[k++];
            }
          }
        }
        return gray;
      }

      function paint(canvas, gray) {
        const g = canvas.getContext('2d');
        const out = g.createImageData(SIZE, SIZE);
        for (let i = 0, j = 0; j < gray.length; i += 4, j++) {
          out.data[i] = gray[j]; out.data[i + 1] = gray[j]; out.data[i + 2] = gray[j]; out.data[i + 3] = 255;
        }
        g.putImageData(out, 0, 0);
        g.strokeStyle = 'rgba(15,23,42,0.16)';
        g.lineWidth = 1;
        for (let x = BLK; x < SIZE; x += BLK) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, SIZE); g.stroke(); }
        for (let y = BLK; y < SIZE; y += BLK) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(SIZE, y + 0.5); g.stroke(); }
      }

      function dupCount(bytes) {
        const seen = new Set();
        let dup = 0;
        for (let i = 0; i < bytes.length; i += 16) {
          let k = '';
          for (let b = 0; b < 16; b++) k += String.fromCharCode(bytes[i + b]);
          if (seen.has(k)) dup++; else seen.add(k);
        }
        return dup;
      }

      function runDemo(gray) {
        const buf = toBlocks(gray);
        const key = CC.AES.randomKey();
        const iv = CC.AES.randomKey();
        const t0 = performance.now();
        const ecb = CC.AES.encryptBytesECB(key, buf);
        const t1 = performance.now();
        const cbc = CC.AES.encryptBytesCBC(key, buf, iv);
        const t2 = performance.now();
        paint(orig, gray);
        paint(ecbC, fromBlocks(ecb));
        paint(cbcC, fromBlocks(cbc));
        const blocks = buf.length / 16;
        note.textContent = blocks + ' blocks of 16 bytes, one per 4x4 tile';
        stats.innerHTML = `
          <div class="ecb-stat"><b>${blocks}</b><span>blocks encrypted</span></div>
          <div class="ecb-stat bad"><b>${dupCount(ecb)}</b><span>repeated ciphertext blocks in ECB</span></div>
          <div class="ecb-stat good"><b>${dupCount(cbc)}</b><span>repeated blocks in CBC</span></div>
          <div class="ecb-stat"><b>${(t1 - t0).toFixed(0)} / ${(t2 - t1).toFixed(0)} ms</b><span>ECB / CBC</span></div>
          <div class="ecb-stat"><b>IV</b><span class="mono">${CC.util.bytesToHex(iv).toUpperCase()}</span></div>`;
      }

      let scene = null;

      function setSource(canvas) {
        scene = canvas;
        runDemo(grayOf(canvas));
      }

      function fromImage(imgEl) {
        const c = document.createElement('canvas');
        c.width = SIZE; c.height = SIZE;
        const g = c.getContext('2d');
        const side = Math.min(imgEl.width, imgEl.height);
        g.drawImage(imgEl, (imgEl.width - side) / 2, (imgEl.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
        setSource(c);
      }

      root.querySelector('#ecb-sample').addEventListener('click', () => setSource(drawSample()));
      root.querySelector('#ecb-run').addEventListener('click', () => setSource(scene || drawSample()));
      root.querySelector('#ecb-file').addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const url = URL.createObjectURL(f);
        const im = new Image();
        im.onload = () => { fromImage(im); URL.revokeObjectURL(url); };
        im.onerror = () => { note.textContent = 'that file could not be read as an image'; };
        im.src = url;
      });

      setSource(drawSample());
    })();
  };
})();

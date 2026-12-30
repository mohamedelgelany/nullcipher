/* ===== DES ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;
  const esc = ui.esc;

  CC.views.des = function (root) {
    root.innerHTML = `
      <div class="sec-head">
        <span class="eyebrow">Cipher 4 — symmetric block cipher</span>
        <h2 class="sec-title">DES — the Data Encryption Standard</h2>
        <p class="sec-sub">Works on 64-bit blocks with a 64-bit key (56 bits effective) through sixteen Feistel rounds. Each round pushes half the block through the F function with a different subkey. It was the American standard from 1977 until 2001.</p>
        <div class="tagrow"><span class="tag on">Symmetric</span><span class="tag">64-bit block</span><span class="tag">16 rounds</span><span class="tag">Feistel network</span></div>
      </div>

      <div class="grid2">
        <div class="case">
          <div class="case-head"><h3>Try it</h3><span class="case-note">PKCS#7 padding</span></div>
          <div class="field">
            <label for="ds-in"><span>Text</span><span class="hint">Latin or Arabic</span></label>
            <textarea id="ds-in" dir="auto">Information Security</textarea>
          </div>
          <div class="field">
            <label for="ds-key"><span>Key (16 hex digits = 64 bits)</span><span class="hint">default 133457799BBCDFF1</span></label>
            <input type="text" id="ds-key" dir="ltr" value="133457799BBCDFF1" maxlength="23">
          </div>
          <div class="row">
            <button class="btn" id="ds-enc" type="button">Encrypt</button>
            <button class="btn alt" id="ds-dec" type="button">Decrypt</button>
            <button class="btn ghost small" id="ds-ar" type="button">Arabic sample</button>
          </div>
          <div class="field" style="margin-top:12px"><label for="ds-ct"><span>Ciphertext (hex)</span><span class="hint">Decrypt reads this box</span></label><textarea id="ds-ct" dir="ltr"></textarea></div>
          <div id="ds-out" style="margin-top:14px"></div>
        </div>

        <div class="case" id="des-rounds">
          <div class="case-head"><h3>The sixteen rounds</h3><span class="case-note">click any round for its detail</span></div>
          <div class="viz">
            <div class="viz-title"><span>L and R after each round</span><span id="ds-blocks"></span></div>
            <div class="rounds" id="ds-rounds"><div class="case-note">Press Encrypt.</div></div>
          </div>
          <div class="viz" style="margin-top:12px">
            <div class="viz-title"><span>Round detail</span><span id="ds-round-note"></span></div>
            <div id="ds-detail"><div class="case-note">—</div></div>
          </div>
        </div>
      </div>

      <div class="case">
        <div class="explain">
          <div>
            <h4>How it works</h4>
            <ul>
              <li>The block goes through the initial permutation IP and splits into L and R, 32 bits each.</li>
              <li>Each round: <span class="mono">L(i) = R(i&minus;1)</span> and <span class="mono">R(i) = L(i&minus;1) XOR F(R(i&minus;1), K(i))</span>.</li>
              <li>F expands R from 32 to 48 bits, XORs the subkey, pushes the result through eight S-boxes (the non-linear part), then applies permutation P.</li>
              <li>The key schedule drops the 8 parity bits, then shifts and compresses to produce sixteen 48-bit subkeys.</li>
              <li>Decryption reuses the same circuit with the subkeys in reverse, which is the whole point of a Feistel network.</li>
            </ul>
          </div>
          <div>
            <h4>Where it breaks</h4>
            <ul class="weak">
              <li><strong>Short key (56 bits):</strong> brute-forced in 1998 in 22 hours on a purpose-built machine (Deep Crack), then in under a day on a network of ordinary computers.</li>
              <li><strong>Small block (64 bits):</strong> with enough data, birthday and differential attacks become practical.</li>
              <li><strong>Undisclosed S-box design:</strong> they turned out to be well chosen against differential cryptanalysis, but the key length was always the real weakness.</li>
              <li><strong>Retired:</strong> replaced by AES in 2001, and even 3DES is now being phased out.</li>
            </ul>
          </div>
        </div>
        <div style="margin-top:18px">
          <h4 style="color:var(--amber);font-size:.92rem;margin:0 0 8px">If the professor asks</h4>
          <div class="qa">
            <details><summary>Why can the same circuit encrypt and decrypt?</summary><div class="a">Because a Feistel round is reversible: it keeps one half untouched and only XORs the other with a function of the first. XOR is its own inverse, so running the rounds again in reverse order with the subkeys in reverse order returns the plaintext. That is why DES needs no separate decryption hardware.</div></details>
            <details><summary>What do the S-boxes actually do?</summary><div class="a">They are the only source of non-linearity in DES. Each S-box takes 6 bits and returns 4 through a fixed lookup table. Without them the cipher would be nothing but XORs and permutations, a linear system that is easy to solve. The security of DES rests mostly on how those tables were designed.</div></details>
            <details><summary>Why is the key 56 bits and not 64?</summary><div class="a">Every byte of the key carries 8 bits, and the eighth bit of each byte is a parity bit used to catch transmission errors, so it is discarded. That leaves 56 effective bits, 2^56 possibilities, which was brute-forceable once hardware caught up.</div></details>
            <details><summary>How does DES differ from AES?</summary><div class="a">DES works on 64-bit blocks with a 56-bit key, a Feistel structure and 16 rounds. AES works on 128-bit blocks with 128, 192 or 256-bit keys and rounds built from substitution and mixing on a 4x4 byte matrix. AES is faster in software, much stronger, and its smallest key is billions of billions of times larger than 56 bits.</div></details>
          </div>
        </div>
      </div>
    `;

    const $ = (s) => root.querySelector(s);
    const input = $('#ds-in'), keyEl = $('#ds-key'), out = $('#ds-out');
    const roundsEl = $('#ds-rounds'), detail = $('#ds-detail');
    const memory = CC.ui.cipherMemory();
    let currentRounds = [], trace = null;

    function showRounds(rounds) {
      currentRounds = rounds;
      roundsEl.innerHTML = '';
      if (!rounds.length) { roundsEl.innerHTML = '<div class="case-note">—</div>'; return; }
      rounds.forEach((r, i) => {
        const el = ui.html(`<div class="rnd"><span class="n">round ${r.n}</span>
          <span class="v">L: ${r.R}</span><span class="v">R: ${r.newR}</span></div>`);
        el.addEventListener('click', () => selectRound(i));
        roundsEl.appendChild(el);
      });
      selectRound(0);
    }

    function selectRound(i) {
      roundsEl.querySelectorAll('.rnd').forEach((el, j) => el.classList.toggle('active', j === i));
      const r = trace.rounds[i];
      const line = (label, value) => `<div class="calc" style="margin-bottom:6px;word-break:break-all"><span class="b">${label}</span> <span class="r">${value}</span></div>`;
      detail.innerHTML =
        line('Start: block', trace.input) + line('after IP (left half + right half)', trace.ip) +
        line('1. L and R going in', r.L + ' , ' + r.R) +
        line('2. expand R to 48 bits: E(R)', r.E) +
        line('3. XOR with key K' + r.keyNo + ' = ' + r.K, r.X) +
        line('4. eight S-boxes, 6 bits in, 4 bits out', '') +
        r.boxes.map((b, n) => line('S' + (n + 1), b.in + ' → row ' + b.row + ', column ' + b.col + ' → ' + b.out)).join('') +
        line('5. permutation P', r.P) +
        line('6. new R = old L XOR P', r.newR) +
        line('new L = old R', r.R) +
        line('After round 16: swap halves, apply FP →', trace.out);
      $('#ds-round-note').textContent = 'round ' + r.n + ' of 16';
    }

    function run(dir) {
      try {
        const key = CC.DES.normalizeKey(keyEl.value);
        let res;
        if (dir === 'enc') {
          res = CC.DES.encryptText(input.value, key, true);
          $('#ds-ct').value = res.output;
          out.innerHTML = '';
          out.appendChild(ui.outBox('Ciphertext (hex)', res.output, { hex: true }));
        } else {
          res = CC.DES.decryptText($('#ds-ct').value.replace(/[^0-9a-fA-F]/g, ''), key, true);
          out.innerHTML = '';
          out.appendChild(ui.outBox('Decrypted text', res.output, { arabic: true }));
        }
        const ct = (dir === 'enc' ? res.output : $('#ds-ct').value).replace(/[^0-9a-fA-F]/g, '');
        const plain = CC.util.utf8Bytes(dir === 'enc' ? input.value : res.output);
        const first = dir === 'enc' ? CC.util.bytesToHex(CC.DES.pad(plain).slice(0, 8)) : ct.slice(0, 16);
        trace = CC.DES.explain(key, first, dir === 'dec');
        $('#ds-blocks').textContent = (dir === 'enc' ? 'encrypting' : 'decrypting') + ', block 1 of ' + ct.length / 16;
        showRounds(trace.rounds);
      } catch (e) {
        out.innerHTML = '<div class="err">' + esc(e.message) + '</div>';
      }
    }

    $('#ds-enc').addEventListener('click', () => run('enc'));
    $('#ds-dec').addEventListener('click', () => run('dec'));
    $('#ds-ar').addEventListener('click', () => { input.value = 'أمن المعلومات هو حجر الأساس في العالم الرقمي'; run('enc'); });
    run('enc');
  };
})();

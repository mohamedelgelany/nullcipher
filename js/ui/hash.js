/* ===== Hashing ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;
  const esc = ui.esc;

  CC.views.hash = function (root) {
    root.innerHTML = `
      <div class="sec-head">
        <span class="eyebrow">Cipher 7 — fingerprint</span>
        <h2 class="sec-title">Hashing — SHA-256</h2>
        <p class="sec-sub">A hash function takes any data and returns a fixed-length fingerprint of 256 bits. It is not encryption: there is no key and no way back. It is what password storage, digital signatures, blockchains and file-integrity checks are built on.</p>
        <div class="tagrow"><span class="tag on">One-way</span><span class="tag">256 bits</span><span class="tag">No key</span><span class="tag">Avalanche effect</span></div>
      </div>

      <div class="grid2">
        <div class="case">
          <div class="case-head"><h3>Compute a hash</h3><span class="case-note" id="hs-size"></span></div>
          <div class="field">
            <label for="hs-in"><span>Text</span><span class="hint">any length, Latin or Arabic</span></label>
            <textarea id="hs-in" dir="auto">abc</textarea>
          </div>
          <div class="row" style="margin-bottom:12px">
            <button class="btn" id="hs-go" type="button">Hash it</button>
            <button class="btn ghost small" id="hs-abc" type="button">"abc"</button>
            <button class="btn ghost small" id="hs-ar" type="button">Arabic sample</button>
          </div>
          <div id="hs-out"></div>
          <div class="viz" style="margin-top:12px">
            <div class="viz-title"><span>Pipeline</span><span id="hs-pipe"></span></div>
            <div id="hs-blocks" class="steps" style="max-height:180px"></div>
          </div>
        </div>

        <div class="case" id="hash-avalanche">
          <div class="case-head"><h3>Avalanche effect</h3><span class="case-note">change one character only</span></div>
          <p style="color:var(--dim);font-size:.88rem;margin-top:0">In a good hash, flipping a single bit of input should flip about half the output bits. Try it:</p>
          <div class="row" style="margin-bottom:10px">
            <button class="btn" id="hs-av" type="button">Change a character and compare</button>
            <span class="case-note" id="hs-av-note"></span>
          </div>
          <div class="viz">
            <div class="viz-title"><span>Bit comparison (256 bits)</span><span id="hs-diff"></span></div>
            <div class="bitgrid" id="hs-bits"></div>
            <div class="legend">
              <span><i style="background:#dbe4f5"></i>same bit</span>
              <span><i style="background:#e11d48"></i>bit flipped</span>
            </div>
          </div>
          <div id="hs-hashes" style="margin-top:12px"></div>
        </div>
      </div>

      <div class="case">
        <div class="explain">
          <div>
            <h4>How it works</h4>
            <ul>
              <li>The message is padded: one 1 bit, then zeros, then the length as 64 bits, until the total is a multiple of 512.</li>
              <li>Each 512-bit block runs through 64 steps of AND, XOR and rotation, using constants derived from the cube roots of the first primes.</li>
              <li>The internal state is eight 32-bit words (256 bits); it is updated per block, and the final state is the digest.</li>
              <li>All of it is in <code>js/core/hash.js</code>, with no library involved.</li>
            </ul>
          </div>
          <div>
            <h4>Limits and weaknesses</h4>
            <ul class="weak">
              <li><strong>MD5 and SHA-1 are broken:</strong> practical collisions exist, so neither belongs in a signature.</li>
              <li><strong>A hash is not encryption:</strong> you cannot reverse it, which is exactly why passwords are stored as hashes, not as text.</li>
              <li><strong>Passwords need a salt and a delay:</strong> without a salt, precomputed tables work; that is why bcrypt or Argon2 is used instead of bare SHA-256.</li>
              <li><strong>It does not prevent tampering on its own:</strong> it only detects it when the verifier holds the original digest from a trusted channel.</li>
            </ul>
          </div>
        </div>
        <div style="margin-top:18px">
          <h4 style="color:var(--amber);font-size:.92rem;margin:0 0 8px">If the professor asks</h4>
          <div class="qa">
            <details><summary>Why can't you reverse a hash?</summary><div class="a">Because it is many-to-one. Infinitely many inputs map onto the 2^256 possible outputs, so every digest has a huge set of matching inputs, and there is no inverse structure to follow the way there is in encryption. Recovering an input means trying possibilities, which is infeasible.</div></details>
            <details><summary>What is the difference between hashing and encryption?</summary><div class="a">Encryption is reversible with a key and aims at confidentiality. Hashing has no key, is not reversible, and aims at integrity and identity. Encryption makes data secret; hashing makes any change to it visible.</div></details>
            <details><summary>What is the avalanche effect and why does it matter?</summary><div class="a">It means one changed input bit should change about half the output bits, unpredictably. That prevents an attacker from inferring anything from similar inputs and blocks attacks that rely on digests staying close together. On SHA-256 the measured difference sits near 50% for any single change.</div></details>
            <details><summary>Why salt passwords?</summary><div class="a">The same password always produces the same digest, so an attacker can use precomputed tables. A salt is a random value added per user before hashing, which makes every digest different even when two people share a password and makes precomputation useless. A slow hash such as bcrypt then makes guessing expensive.</div></details>
          </div>
        </div>
      </div>
    `;

    const $ = (s) => root.querySelector(s);
    const input = $('#hs-in'), out = $('#hs-out');

    function show() {
      const text = input.value;
      const res = CC.Hash.sha256(text);
      out.innerHTML = '';
      out.appendChild(ui.outBox('SHA-256 digest', res.hex, { hex: true }));
      $('#hs-size').textContent = CC.util.utf8Bytes(text).length + ' input bytes';
      $('#hs-pipe').textContent = res.blockCount + ' block(s) of 512 bits';
      const blocks = $('#hs-blocks');
      blocks.innerHTML = '';
      res.blocks.forEach((b, i) => {
        const el = ui.html(`<div class="step"><span class="pair">block ${i + 1}</span><span class="rule">state after compression</span><span class="res" style="font-size:.7rem">${b.slice(0, 24)}...</span></div>`);
        blocks.appendChild(el);
      });
      renderAvalanche(null);
    }

    function renderAvalanche(result) {
      const bits = $('#hs-bits');
      bits.innerHTML = '';
      const base = result ? result.base.hex : CC.Hash.sha256(input.value).hex;
      const other = result ? result.other.hex : null;
      const toBits = (hex) => hex.split('').map(h => parseInt(h, 16).toString(2).padStart(4, '0')).join('');
      const baseBits = toBits(base), otherBits = other ? toBits(other) : null;
      for (let i = 0; i < 256; i++) {
        const b = document.createElement('span');
        b.className = 'bit' + (otherBits && baseBits[i] !== otherBits[i] ? ' diff' : '');
        bits.appendChild(b);
      }
      const holder = $('#hs-hashes');
      holder.innerHTML = '';
      if (result) {
        holder.appendChild(ui.outBox('Original text', result.base.hex, { hex: true }));
        holder.appendChild(ui.outBox('After changing "' + result.orig + '" to "' + result.replacement + '"', result.other.hex, { hex: true }));
        $('#hs-diff').textContent = result.diff + ' / 256 bits flipped (' + result.percent.toFixed(1) + '%)';
        $('#hs-av-note').textContent = 'position ' + result.index + ': ' + result.orig + ' -> ' + result.replacement;
      } else {
        $('#hs-diff').textContent = '';
      }
    }

    $('#hs-go').addEventListener('click', show);
    $('#hs-abc').addEventListener('click', () => { input.value = 'abc'; show(); });
    $('#hs-ar').addEventListener('click', () => { input.value = 'أمن المعلومات'; show(); });
    $('#hs-av').addEventListener('click', () => {
      const text = input.value || 'abc';
      const result = CC.Hash.avalanche(text, 0);
      if (!result) return;
      renderAvalanche(result);
    });
    input.addEventListener('input', () => { $('#hs-diff').textContent = ''; });

    show();
  };
})();

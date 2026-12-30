/* ===== Hill cipher ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;
  const esc = ui.esc;

  const PRESET3 = [[6, 24, 1], [13, 16, 10], [20, 17, 15]];
  const PRESET2 = [[3, 3], [2, 5]];

  CC.views.hill = function (root) {
    root.innerHTML = `
      <div class="sec-head">
        <span class="eyebrow">Cipher 3 — linear algebra</span>
        <h2 class="sec-title">Hill Cipher</h2>
        <p class="sec-sub">The first cipher built on modern mathematics. Letters are grouped into vectors, multiplied by a key matrix, and taken modulo 26 (or 29 for Arabic). Every output letter depends on the whole block, which mixes the data harder than anything before it.</p>
        <div class="tagrow"><span class="tag on">Symmetric</span><span class="tag">Key: a matrix</span><span class="tag">Blocks of 2 or 3</span><span class="tag">Modulus 26 / 29</span></div>
      </div>

      <div class="grid2">
        <div class="case">
          <div class="case-head"><h3>Try it</h3><span class="case-note" id="hl-lang"></span></div>
          <div class="field">
            <label for="hl-in"><span>Plaintext</span><span class="hint">padded so each block is full</span></label>
            <textarea id="hl-in" dir="auto">ACT</textarea>
          </div>
          <div class="row" style="margin-bottom:12px">
            <div class="field" style="margin:0">
              <label for="hl-size"><span>Matrix size</span></label>
              <select id="hl-size"><option value="3">3x3</option><option value="2">2x2</option></select>
            </div>
            <button class="btn ghost small" id="hl-preset" type="button">Classic example key</button>
          </div>
          <div class="field">
            <label><span>Key matrix</span><span class="hint">values are reduced modulo the alphabet size</span></label>
            <div class="matrix" id="hl-matrix"></div>
          </div>
          <div class="row">
            <button class="btn" id="hl-enc" type="button">Encrypt</button>
            <button class="btn alt" id="hl-dec" type="button">Decrypt</button>
          </div>
          <div id="hl-out" style="margin-top:14px"></div>
        </div>

        <div class="case" id="hill-calc">
          <div class="case-head"><h3>Matrix and key check</h3></div>
          <div class="viz" id="hl-check"></div>
          <div class="viz" style="margin-top:12px">
            <div class="viz-title"><span>Block times matrix</span><span id="hl-scale"></span></div>
            <div id="hl-calc" class="block-row"><div class="case-note">Press Encrypt to see the arithmetic.</div></div>
          </div>
        </div>
      </div>

      <div class="case">
        <div class="explain">
          <div>
            <h4>How it works</h4>
            <p>Take a block of n letters (n is the matrix size), turn it into numbers, and multiply by the key matrix K:</p>
            <p class="mono" style="color:var(--indigo)">C = K &middot; P (mod m)</p>
            <p>Decryption needs the matrix inverse: <span class="mono">P = K&#8315;&sup1; &middot; C (mod m)</span>. That is why the determinant must be coprime with the modulus m (26 or 29) before an inverse exists.</p>
            <p>Here Latin runs on modulus 26 and Arabic on modulus 29 (28 letters plus hamza), with the hamza forms and taa marbuta folded first.</p>
          </div>
          <div>
            <h4>Where it breaks</h4>
            <ul class="weak">
              <li><strong>Completely linear:</strong> given enough known plaintext you solve a small linear system for the key matrix. No search required.</li>
              <li><strong>Only hides statistics:</strong> the letter distribution flattens, but block patterns remain and fall to block analysis.</li>
              <li><strong>Fragile keys:</strong> a matrix with a determinant that has no inverse produces a cipher nobody can decrypt, not even with the key.</li>
            </ul>
          </div>
        </div>
        <div style="margin-top:18px">
          <h4 style="color:var(--amber);font-size:.92rem;margin:0 0 8px">If the professor asks</h4>
          <div class="qa">
            <details><summary>Why must the determinant be coprime with 26?</summary><div class="a">Decryption needs the inverse matrix inside the modulus, and that inverse exists only when the determinant has a multiplicative inverse. In modulus 26, which is not prime, the determinant must be coprime with 26. A determinant of 13, for example, makes the matrix singular and the cipher impossible to invert. With Arabic on modulus 29 the modulus is prime, so any non-zero determinant works.</div></details>
            <details><summary>How would you break Hill?</summary><div class="a">With a known-plaintext attack. If you know n blocks of plaintext and the matching ciphertext, you get a linear system in the entries of the key matrix and solve it directly. There is no need to search the key space, because the cipher is linear end to end.</div></details>
            <details><summary>Why pad the text?</summary><div class="a">The multiplication needs a full block. If a letter or two is left at the end, a filler is added (X for Latin, ء for Arabic) so the block is complete; without it the multiplication cannot be carried out at all.</div></details>
            <details><summary>What does Hill add over Caesar and Playfair?</summary><div class="a">Diffusion. Every output letter depends on every letter of the block, so the letter distribution flattens far more than under Caesar or Playfair. It is the first real use of linear algebra in cryptography, and it is the ancestor of the mixing step inside AES.</div></details>
          </div>
        </div>
      </div>
    `;

    const $ = (s) => root.querySelector(s);
    const input = $('#hl-in'), sizeSel = $('#hl-size'), matrixEl = $('#hl-matrix');
    const out = $('#hl-out'), calc = $('#hl-calc'), check = $('#hl-check');
    const isAr = () => CC.util.detectLang(input.value) === 'ar';
    const modulus = () => (isAr() ? 29 : 26);

    function buildMatrixInputs(size, preset) {
      matrixEl.style.gridTemplateColumns = 'repeat(' + size + ', auto)';
      matrixEl.innerHTML = '';
      const values = preset || (size === 3 ? PRESET3 : PRESET2);
      for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.value = values[r][c];
        inp.dataset.r = r; inp.dataset.c = c;
        inp.addEventListener('input', updateCheck);
        matrixEl.appendChild(inp);
      }
    }

    function readMatrix() {
      const size = Number(sizeSel.value);
      const m = [];
      for (let r = 0; r < size; r++) {
        m.push([]);
        for (let c = 0; c < size; c++) {
          const inp = matrixEl.querySelector('input[data-r="' + r + '"][data-c="' + c + '"]');
          m[r].push(Number(inp.value) || 0);
        }
      }
      return m;
    }

    function matrixHtml(m, cls) {
      return '<span class="mono" style="color:var(--' + (cls || 'dim') + ')">[' +
        m.map(r => r.join(' ')).join(' | ') + ']</span>';
    }

    function updateCheck() {
      const m = readMatrix();
      const mod = modulus();
      const det = CC.Hill.determinant(m);
      const inv = CC.Hill.inverse(m, mod);
      check.innerHTML = `
        <div class="viz-title"><span>Key check</span><span class="badge ${inv ? '' : 'warn'}">${inv ? 'invertible' : 'not invertible'}</span></div>
        <div class="calc" style="margin-bottom:8px"><span class="b">det =</span><span class="r">${det}</span>
          <span class="b">&rarr; mod ${mod} =</span><span class="r">${CC.util.mod(det, mod)}</span></div>
        <div class="calc"><span class="b">K&#8315;&sup1; =</span>${inv ? matrixHtml(inv, 'emerald') : '<span style="color:var(--rose)">no inverse, pick another matrix</span>'}</div>
        <p class="case-note" style="margin:10px 0 0">Current modulus: ${mod} — ${isAr() ? 'Arabic (28 letters plus hamza)' : 'Latin (26 letters)'}.</p>`;
    }

    function renderCalc(result) {
      calc.innerHTML = '';
      $('#hl-scale').textContent = 'mod ' + modulus();
      result.steps.forEach((s, i) => {
        const rows = result.key.map((row, r) => {
          const parts = row.map((v, j) => v + 'x' + s.blockIdx[j]).join(' + ');
          return `<div class="calc" style="margin:2px 0"><span class="b">(${parts}) mod ${modulus()} =</span><span class="r">${s.product[r]}</span></div>`;
        }).join('');
        const box = ui.html(`<div class="viz" style="padding:10px">
          <div class="calc" style="margin-bottom:6px"><span class="b">block ${i + 1}:</span><span class="r">${esc(s.block)}</span>
          <span class="b">&rarr; [${s.blockIdx.join(', ')}]</span><span class="arrow">&rarr;</span><span class="r">[${s.product.join(', ')}]</span>
          <span class="arrow">&rarr;</span><span class="r">${esc(s.out)}</span></div>
          ${rows}</div>`);
        calc.appendChild(box);
      });
      if (!result.steps.length) calc.innerHTML = '<div class="case-note">No usable letters in that text.</div>';
    }

    const memory = CC.ui.cipherMemory();
    function run(dir) {
      const m = readMatrix();
      const text = input.value;
      try {
        const result = CC.Hill.run(dir === 'enc' ? text : memory.pick(text), m, dir === 'enc' ? 'enc' : 'dec', isAr() ? 'ar' : 'en');
        if (dir === 'enc') memory.save(text, result.output);
        out.innerHTML = '';
        out.appendChild(ui.outBox(dir === 'enc' ? 'Ciphertext' : 'Decrypted text', result.output, { arabic: isAr() }));
        $('#hl-lang').textContent = isAr() ? 'Arabic, modulus 29' : 'Latin, modulus 26';
        renderCalc(result);
        updateCheck();
      } catch (e) {
        out.innerHTML = '<div class="err">' + esc(e.message) + '</div>';
      }
    }

    sizeSel.addEventListener('change', () => { buildMatrixInputs(Number(sizeSel.value)); updateCheck(); });
    $('#hl-preset').addEventListener('click', () => {
      buildMatrixInputs(Number(sizeSel.value), Number(sizeSel.value) === 3 ? PRESET3 : PRESET2);
      updateCheck();
    });
    $('#hl-enc').addEventListener('click', () => run('enc'));
    $('#hl-dec').addEventListener('click', () => run('dec'));
    input.addEventListener('input', updateCheck);

    buildMatrixInputs(3);
    updateCheck();
    run('enc');
  };
})();

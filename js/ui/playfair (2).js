/* ===== Playfair cipher ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;
  const esc = ui.esc;

  const SAMPLE_EN = 'HIDE THE GOLD IN THE TREE STUMP';
  const SAMPLE_AR = 'امن المعلومات اساس العالم الرقمي';

  CC.views.playfair = function (root) {
    root.innerHTML = `
      <div class="sec-head">
        <span class="eyebrow">Cipher 2 — digraph substitution</span>
        <h2 class="sec-title">Playfair Cipher</h2>
        <p class="sec-sub">The first cipher to encrypt letters in pairs instead of one at a time. A keyword builds a 5x5 square, and each pair is replaced by another pair chosen from its position in that square.</p>
        <div class="tagrow"><span class="tag on">Symmetric</span><span class="tag">Key: a word</span><span class="tag">5x5 for Latin</span><span class="tag">6x6 for Arabic</span></div>
      </div>

      <div class="grid2">
        <div class="case">
          <div class="case-head"><h3>Try it</h3><span class="case-note" id="pf-lang"></span></div>
          <div class="field">
            <label for="pf-in"><span>Plaintext</span><span class="hint">anything outside the alphabet is dropped before encryption</span></label>
            <textarea id="pf-in" dir="auto">${esc(SAMPLE_EN)}</textarea>
          </div>
          <div class="field">
            <label for="pf-key"><span>Keyword</span><span class="hint">e.g. MONARCHY</span></label>
            <input type="text" id="pf-key" dir="auto" value="PLAYFAIR EXAMPLE">
          </div>
          <div class="row">
            <button class="btn" id="pf-enc" type="button">Encrypt</button>
            <button class="btn alt" id="pf-dec" type="button">Decrypt</button>
            <button class="btn ghost small" id="pf-ar" type="button">Arabic sample</button>
            <button class="btn ghost small" id="pf-en" type="button">English sample</button>
          </div>
          <div id="pf-out" style="margin-top:14px"></div>
          <div id="pf-note" class="case-note" style="margin-top:10px"></div>
        </div>

        <div class="case">
          <div class="case-head"><h3>The square and the current pair</h3><span class="case-note" id="pf-size"></span></div>
          <div class="viz">
            <div class="pf-grid" id="pf-grid"></div>
            <p class="case-note" style="margin:12px 0 0">The first letter of the pair is highlighted in indigo, the second in violet, and their output in teal.</p>
          </div>
          <div class="viz" style="margin-top:12px">
            <div class="viz-title"><span>Pairs, step by step</span><span id="pf-count"></span></div>
            <div class="steps" id="pf-steps"><div class="case-note">Press Encrypt to walk the pairs.</div></div>
          </div>
        </div>
      </div>

      <div class="case" id="playfair-digraphs">
        <div class="case-head"><h3>Why it resists frequency analysis</h3><span class="badge info">live comparison</span></div>
        <p style="color:var(--dim);font-size:.9rem;margin-top:0">In Caesar a letter always moves the same way, so the letter counts give the key away. Playfair encrypts two letters at a time, so a repeated letter lands in different places depending on its partner. Below: letter counts of the ciphertext, then digraph counts. Notice that no single pair dominates.</p>
        <div class="grid2">
          <div class="viz"><div class="viz-title"><span>Letter counts</span></div><div id="pf-freq"><div class="case-note">—</div></div></div>
          <div class="viz"><div class="viz-title"><span>Digraph counts</span></div><div id="pf-digraphs"><div class="case-note">—</div></div></div>
        </div>
      </div>

      <div class="case">
        <div class="explain">
          <div>
            <h4>How it works</h4>
            <ul>
              <li>Build the square from the keyword: its letters without repeats, then the rest of the alphabet.</li>
              <li>Latin is 5x5 because 26 letters do not fit in 25 cells, so I and J share one.</li>
              <li>Split the text into pairs. If a pair repeats a letter (LL), insert a filler (X); if the count is odd, pad with X.</li>
              <li>Rules: same row, shift right; same column, shift down; rectangle, take the opposite corners.</li>
            </ul>
          </div>
          <div>
            <h4>Where it breaks</h4>
            <ul class="weak">
              <li><strong>It does not mix enough:</strong> the digraph structure survives, so with a few hundred pairs of text a digraph-frequency attack recovers it. Not 25! at all.</li>
              <li><strong>Filler letters leak structure:</strong> repeated letters are handled in a predictable way, and that shows up in the ciphertext.</li>
              <li><strong>One key for both directions:</strong> a single leak loses everything, with no verification and no signature.</li>
            </ul>
          </div>
        </div>
        <div style="margin-top:18px">
          <h4 style="color:var(--amber);font-size:.92rem;margin:0 0 8px">If the professor asks</h4>
          <div class="qa">
            <details><summary>Why 5x5 in English and not 6x6?</summary><div class="a">The Latin alphabet has 26 letters and a 5x5 grid holds 25, so the two letters that sound alike, I and J, share one cell. Arabic in this project has 28 letters, so I use a 6x6 square with 36 cells that also holds the hamza forms, the taa marbuta and the alef maqsura, with nothing merged and nothing lost.</div></details>
            <details><summary>What happens with a repeated letter or a same-row pair?</summary><div class="a">If both letters of a pair are the same, as in BALLOON, a filler X goes between them so the pair becomes LX and the text continues. If the two letters share a row, each moves one cell to the right, wrapping from the end of the row to the start; if they share a column, each moves one cell down. Decryption shifts the other way. When they share neither row nor column, you take the opposite corners of the rectangle, and that rule is the same in both directions.</div></details>
            <details><summary>How does Playfair resist frequency analysis?</summary><div class="a">Because encryption depends on both letters: one letter maps differently depending on its partner and its position in the square. A repeated ا does not produce a repeated ciphertext letter, so counting single letters stops working and you need digraph statistics instead, which take far more text. It is still not secure: digraph analysis broke it in the First World War.</div></details>
            <details><summary>Why is Playfair not used today?</summary><div class="a">It works on letters and does not mix enough. Modern ciphers work on bits and run many rounds of substitution and diffusion (AES does ten), which destroys any statistical relationship between plaintext and ciphertext.</div></details>
          </div>
        </div>
      </div>
    `;

    const $ = (s) => root.querySelector(s);
    const input = $('#pf-in'), keyEl = $('#pf-key');
    const out = $('#pf-out'), grid = $('#pf-grid'), steps = $('#pf-steps');
    let playTimer = null;

    const isAr = () => CC.util.detectLang(input.value) === 'ar';

    function drawGrid(square, hl) {
      grid.className = 'pf-grid';
      grid.style.gridTemplateColumns = 'repeat(' + square.length + ', auto)';
      grid.innerHTML = '';
      square.forEach((row, r) => row.forEach((ch, c) => {
        const cell = document.createElement('div');
        cell.className = 'pf-cell';
        if (hl) {
          if (hl.a && hl.a.r === r && hl.a.c === c) cell.classList.add('hl-a');
          if (hl.b && hl.b.r === r && hl.b.c === c) cell.classList.add('hl-b');
        }
        cell.textContent = ch;
        grid.appendChild(cell);
      }));
    }

    function renderStepsList(result, activeIdx) {
      steps.innerHTML = '';
      result.steps.forEach((s, i) => {
        const ruleText = s.rule === 'same-row' ? (result.dec ? 'same row, shift left' : 'same row, shift right') : s.rule === 'same-col' ? (result.dec ? 'same column, shift up' : 'same column, shift down') : 'rectangle, opposite corners';
        const row = ui.html(`<div class="step ${i === activeIdx ? 'active' : ''}"><span class="pair">${esc(s.a)}${esc(s.b)}</span>
          <span class="rule">${esc(ruleText)}</span><span class="res">${esc(s.oa)}${esc(s.ob)}</span></div>`);
        steps.appendChild(row);
      });
      if (!result.steps.length) steps.innerHTML = '<div class="case-note">No usable letters in that text.</div>';
    }

    const memory = CC.ui.cipherMemory();
    function run(dir) {
      const text = input.value;
      const key = keyEl.value;
      try {
        const result = dir === 'enc' ? CC.Playfair.encrypt(text, key) : CC.Playfair.decrypt(memory.pick(text), key);
        if (dir === 'enc') memory.save(text, result.output);
        result.dec = dir === 'dec';
        out.innerHTML = '';
        out.appendChild(ui.outBox(dir === 'enc' ? 'Ciphertext' : 'Decrypted text', result.output, { arabic: isAr() }));
        $('#pf-lang').textContent = isAr() ? 'Arabic, 6x6 square' : 'Latin, 5x5 square';
        $('#pf-size').textContent = result.size + 'x' + result.size;
        drawGrid(result.square, result.steps[0] ? { a: result.steps[0].pa, b: result.steps[0].pb } : null);
        renderStepsList(result, 0);

        clearInterval(playTimer);
        let i = 0;
        if (!result.steps.length) return;
        playTimer = setInterval(() => {
          i = (i + 1) % result.steps.length;
          const s = result.steps[i];
          drawGrid(result.square, { a: s.pa, b: s.pb });
          renderStepsList(result, i);
        }, 900);

        $('#pf-note').textContent = result.steps.length + ' pairs. Arabic text is split on its spaces, so words stay readable.';
        showFrequencies(result.output);
      } catch (e) {
        out.innerHTML = '<div class="err">' + esc(e.message) + '</div>';
      }
    }

    function showFrequencies(cipher) {
      const lang = isAr() ? 'ar' : 'en';
      const freq = ui.letterFrequency(cipher, lang).slice(0, 8);
      const holder = $('#pf-freq');
      holder.innerHTML = '';
      if (freq.length) holder.appendChild(ui.bars(freq));
      const dg = CC.Playfair.digraphStats(cipher).slice(0, 8);
      const holder2 = $('#pf-digraphs');
      holder2.innerHTML = '';
      if (dg.length) holder2.appendChild(ui.bars(dg.map(d => ({ label: d[0], value: d[1] })), { violet: true }));
    }

    $('#pf-enc').addEventListener('click', () => run('enc'));
    $('#pf-dec').addEventListener('click', () => run('dec'));
    $('#pf-ar').addEventListener('click', () => { input.value = SAMPLE_AR; keyEl.value = 'مفتاح سري'; run('enc'); });
    $('#pf-en').addEventListener('click', () => { input.value = SAMPLE_EN; keyEl.value = 'PLAYFAIR EXAMPLE'; run('enc'); });
    input.addEventListener('input', () => { drawGrid(CC.Playfair.buildSquare(keyEl.value, isAr() ? 'ar' : 'en').square, null); });
    keyEl.addEventListener('input', () => { drawGrid(CC.Playfair.buildSquare(keyEl.value, isAr() ? 'ar' : 'en').square, null); });

    drawGrid(CC.Playfair.buildSquare(keyEl.value, 'en').square, null);
    run('enc');
  };
})();

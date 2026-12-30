/* ===== Caesar cipher: demo + cracking mode ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;
  const esc = ui.esc;

  const SAMPLE_EN = 'ATTACK AT DAWN';
  const SAMPLE_AR = 'أمن المعلومات هو حجر الأساس في العالم الرقمي';

  CC.views.caesar = function (root) {
    root.innerHTML = `
      <div class="sec-head">
        <span class="eyebrow">Cipher 1 — substitution</span>
        <h2 class="sec-title">Caesar Cipher</h2>
        <p class="sec-sub">The oldest substitution cipher we know: every letter is replaced by the one a fixed number of places further along the alphabet. The key is a single number, which is exactly why it falls so easily.</p>
        <div class="tagrow"><span class="tag on">Symmetric</span><span class="tag">Key: one shift value</span><span class="tag">Latin and Arabic</span></div>
      </div>

      <div class="grid2">
        <div class="case" id="caesar-try">
          <div class="case-head"><h3>Try it</h3><span class="case-note" id="cs-lang"></span></div>
          <div class="field">
            <label for="cs-in"><span>Plaintext</span><span class="hint">Latin or Arabic</span></label>
            <textarea id="cs-in" dir="auto" placeholder="Type something…">${esc(SAMPLE_EN)}</textarea>
          </div>
          <div class="field">
            <label for="cs-shift"><span>Shift (the key)</span><span class="hint mono" id="cs-shift-val">3</span></label>
            <input class="slider" type="range" id="cs-shift" min="0" max="25" value="3" step="1">
          </div>
          <div class="row">
            <button class="btn" id="cs-enc" type="button">Encrypt</button>
            <button class="btn alt" id="cs-dec" type="button">Decrypt</button>
            <button class="btn ghost small" id="cs-ar" type="button">Arabic sample</button>
            <button class="btn ghost small" id="cs-en" type="button">English sample</button>
          </div>
          <div id="cs-out" style="margin-top:14px"></div>
        </div>

        <div class="case" id="caesar-steps">
          <div class="case-head"><h3>The shift, moving</h3><span class="case-note">Top row is the alphabet, bottom row is after the shift</span></div>
          <div class="viz">
            <div class="viz-title"><span>Alphabet</span><span id="cs-alpha-name"></span></div>
            <div class="shift-table" id="cs-table"></div>
          </div>
          <div class="viz" style="margin-top:12px">
            <div class="viz-title"><span>Letter by letter</span><span id="cs-steps-note"></span></div>
            <div class="steps" id="cs-steps"><div class="case-note">Press Encrypt to watch each letter map.</div></div>
          </div>
        </div>
      </div>

      <div class="case" id="caesar-crack">
        <div class="case-head"><h3>Cracking mode: how Caesar falls in a second</h3><span class="badge warn">brute force</span></div>
        <p style="color:var(--dim);font-size:.9rem;margin-top:0">There are only 25 possible keys (27 for Arabic). Try them all, then rank the results with letter-frequency analysis: the most common letter in the ciphertext is almost always E, T or A in English, or ا / ل in Arabic.</p>
        <div class="row" style="margin-bottom:14px">
          <button class="btn" id="cs-crack" type="button">Break the current text</button>
          <span class="case-note" id="cs-crack-note"></span>
        </div>
        <div class="grid2">
          <div class="viz">
            <div class="viz-title"><span>Every possible shift</span><span>click a row to try it</span></div>
            <div class="crack-list" id="cs-crack-list"><div class="case-note">Nothing tried yet.</div></div>
          </div>
          <div class="viz">
            <div class="viz-title"><span>Letter frequency in the ciphertext</span><span id="cs-freq-note"></span></div>
            <div id="cs-freq"><div class="case-note">—</div></div>
            <p class="case-note" style="margin-top:10px">The tallest bar is the lever: line it up with E in English, or with ا / ل in Arabic, and the shift falls out of the difference.</p>
          </div>
        </div>
      </div>

      <div class="case">
        <div class="explain">
          <div>
            <h4>How it works</h4>
            <p>Take each letter's position in the alphabet, add the shift k, and wrap around with the modulus. Encryption is <span class="mono">C = (P + k) mod n</span>, decryption is <span class="mono">P = (C &minus; k) mod n</span>.</p>
            <p>Because the addition happens inside a closed ring, a shift of 26 (36 for our Arabic alphabet) returns the letter unchanged, so key 26 is the same as key 0.</p>
            <p>Only letters move here; spaces and punctuation stay put. The Arabic alphabet in this project has 36 symbols so that أ إ آ ة ى ؤ ئ ء each shift as themselves instead of being folded away.</p>
          </div>
          <div>
            <h4>Where it breaks</h4>
            <ul class="weak">
              <li><strong>Tiny key space:</strong> 25 keys. Brute force finishes in microseconds.</li>
              <li><strong>Frequency leaks straight through:</strong> every ا becomes the same ciphertext letter, so counting letters reveals the key without trying anything.</li>
              <li><strong>Perfectly linear:</strong> no mixing between letters at all, so word lengths and repeated letters stay visible.</li>
            </ul>
          </div>
        </div>
        <div style="margin-top:18px">
          <h4 style="color:var(--amber);font-size:.92rem;margin:0 0 8px">If the professor asks</h4>
          <div class="qa">
            <details><summary>Why is Caesar so easy to break?</summary><div class="a">The key is a single number from a tiny range: 25 possibilities in English, 27 in Arabic. Trying every one needs no computer at all. And once you have the candidates, letter frequency picks the right one immediately, because the most common letter in the ciphertext is the most common letter of the language, just moved.</div></details>
            <details><summary>How would you break it without trying every shift?</summary><div class="a">Frequency analysis. In natural text a few letters dominate (E, T, A in English; ا, ل, م in Arabic). Count the letters in the ciphertext, assume the tallest one is the language's most common letter, and subtract the two positions in the alphabet. That difference is the key. Read the result to confirm it is real text.</div></details>
            <details><summary>How is this different from Vigenere?</summary><div class="a">Caesar uses one fixed shift, so the same letter always maps to the same ciphertext letter and the frequency profile survives. Vigenere changes the shift per letter using a repeating keyword, which flattens the single-letter counts. Vigenere is much harder to break, though still breakable with the Kasiski test when the keyword is short.</div></details>
            <details><summary>Why does the modulo matter?</summary><div class="a">The alphabet is a closed ring: after the last letter you come back to the first. The modulus keeps every result inside the alphabet and makes a shift of 30 identical to a shift of 4 in a 26-letter alphabet, which is why the key space is 25 and not infinite.</div></details>
          </div>
        </div>
      </div>
    `;

    const $ = (s) => root.querySelector(s);
    const input = $('#cs-in'), shift = $('#cs-shift'), shiftVal = $('#cs-shift-val');
    const outBox = $('#cs-out'), table = $('#cs-table'), steps = $('#cs-steps');
    const langNote = $('#cs-lang'), alphaName = $('#cs-alpha-name'), stepsNote = $('#cs-steps-note');
    let animTimer = null;

    const lang = () => CC.util.detectLang(input.value);
    const alphabet = () => CC.Caesar.alphabetFor(lang());

    function syncRange() {
      const max = alphabet().length - 1;
      shift.max = max;
      if (Number(shift.value) > max) { shift.value = max; shiftVal.textContent = max; }
    }

    function renderTable(hotIndex) {
      const a = alphabet();
      const k = Number(shift.value);
      const shifted = a.split('').map((_, i) => a[(i + k) % a.length]);
      const row = (chars, cls) => `<div class="shift-row">` +
        chars.map((c, i) => `<span class="cell ${cls} ${i === hotIndex ? 'hot' : ''}">${esc(c)}</span>`).join('') + '</div>';
      syncRange();
      table.innerHTML = row(a.split(''), '') + row(shifted, 'shifted');
      alphaName.textContent = lang() === 'ar' ? 'Arabic — ' + a.length + ' symbols' : 'Latin — 26 letters';
    }

    function renderSteps(result) {
      const list = result.steps.slice(0, 80);
      stepsNote.textContent = list.length + ' letters';
      steps.innerHTML = list.map(s => `<div class="step"><span class="pair">${esc(s.from)}</span>
        <span class="rule"><span dir="ltr" class="mono">${s.idx === -1 ? '—' : s.idx} ${result.dec ? '− ' + (result.alphabet.length - result.shift) % result.alphabet.length : '+ ' + result.shift}</span></span>
        <span class="res">${esc(s.to)}</span></div>`).join('') || '<div class="case-note">No letters in that text.</div>';
    }

    function animateTable(text) {
      clearInterval(animTimer);
      const a = alphabet();
      const letters = Array.from(text).filter(ch => a.includes(lang() === 'ar' ? ch : ch.toUpperCase())).slice(0, 14);
      if (!letters.length) return;
      let i = 0;
      animTimer = setInterval(() => {
        const ch = lang() === 'ar' ? letters[i] : letters[i].toUpperCase();
        renderTable(a.indexOf(ch));
        i++;
        if (i >= letters.length) { clearInterval(animTimer); setTimeout(() => renderTable(-1), 420); }
      }, 150);
    }

    function showResult(label, value, arabic) {
      outBox.innerHTML = '';
      outBox.appendChild(ui.outBox(label, value, { arabic }));
    }

    const memory = CC.ui.cipherMemory();
    function doEnc() {
      const r = CC.Caesar.encrypt(input.value, Number(shift.value));
      memory.save(input.value, r.output);
      showResult('Ciphertext', r.output, lang() === 'ar');
      renderSteps(r);
      animateTable(input.value);
      langNote.textContent = lang() === 'ar' ? 'Arabic alphabet, 36 symbols' : 'Latin alphabet, 26 letters';
    }
    function doDec() {
      const r = CC.Caesar.decrypt(memory.pick(input.value), Number(shift.value));
      r.dec = true;
      showResult('Decrypted text', r.output, lang() === 'ar');
      renderSteps(r);
      animateTable(memory.pick(input.value));
    }

    shift.addEventListener('input', () => { shiftVal.textContent = shift.value; renderTable(-1); });
    input.addEventListener('input', () => { renderTable(-1); langNote.textContent = lang() === 'ar' ? 'Arabic alphabet, 36 symbols' : 'Latin alphabet, 26 letters'; });
    $('#cs-enc').addEventListener('click', doEnc);
    $('#cs-dec').addEventListener('click', doDec);
    $('#cs-ar').addEventListener('click', () => { input.value = SAMPLE_AR; shift.value = 3; shiftVal.textContent = '3'; renderTable(-1); doEnc(); });
    $('#cs-en').addEventListener('click', () => { input.value = SAMPLE_EN; shift.value = 3; shiftVal.textContent = '3'; renderTable(-1); doEnc(); });

    $('#cs-crack').addEventListener('click', () => {
      const text = input.value.trim() || SAMPLE_EN;
      const isAr = CC.util.detectLang(text) === 'ar';
      const results = CC.Caesar.bruteForce(text);
      const best = ui.bestShift(text, isAr ? 'ar' : 'en');
      const list = $('#cs-crack-list');
      list.innerHTML = '';
      results.forEach(r => {
        const row = ui.html(`<div class="crack-row ${best && r.shift === best.shift ? 'best' : ''}">
          <span class="k">-${r.shift}</span><span class="t"></span></div>`);
        row.querySelector('.t').textContent = r.text;
        row.addEventListener('click', () => {
          shift.value = r.shift;
          shiftVal.textContent = r.shift;
          showResult('Shift ' + r.shift, r.text, isAr);
          renderTable(-1);
        });
        list.appendChild(row);
      });
      $('#cs-crack-note').textContent = 'Best guess: shift ' + best.shift + ' (lowest score = closest to natural language)';

      const freq = ui.letterFrequency(text, isAr ? 'ar' : 'en').slice(0, 10);
      const holder = $('#cs-freq');
      holder.innerHTML = '';
      holder.appendChild(ui.bars(freq, { violet: true }));
      $('#cs-freq-note').textContent = freq.length ? 'top letter: ' + freq[0].label + ' (' + freq[0].value + ' times)' : '';
    });

    renderTable(-1);
    langNote.textContent = lang() === 'ar' ? 'Arabic alphabet, 36 symbols' : 'Latin alphabet, 26 letters';
    doEnc();
  };
})();

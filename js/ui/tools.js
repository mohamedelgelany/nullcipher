/* ===== Lab tools: unique bonus features ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;
  const esc = ui.esc;

  function hexToBytes(hex) {
    const h = (hex || '').replace(/[^0-9a-fA-F]/g, '');
    if (h.length % 2) return null;
    const out = new Uint8Array(h.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(h.substr(i * 2, 2), 16);
    return out;
  }

  function entropy(str) {
    if (!str) return 0;
    const freq = {};
    for (const ch of str) freq[ch] = (freq[ch] || 0) + 1;
    let e = 0;
    const len = str.length;
    for (const k in freq) { const p = freq[k] / len; e -= p * Math.log2(p); }
    return e;
  }

  function drawFingerprint(canvas, text) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0,0,w,h);
    let bytes;
    const hx = hexToBytes(text);
    if (hx && hx.length >= 8 && /^[0-9a-fA-F\s]+$/.test(text.trim())) bytes = hx;
    else bytes = new TextEncoder().encode(text || 'null');
    ctx.fillStyle = '#0b100b';
    ctx.fillRect(0,0,w,h);
    const n = Math.max(bytes.length, 1);
    const cols = 16;
    const cell = Math.floor(w / cols);
    const rows = Math.ceil(n / cols);
    for (let i = 0; i < cols * Math.max(rows, 8); i++) {
      const b = bytes[i % n];
      const g = 80 + (b % 140);
      const r = Math.floor(g * 0.25);
      const bl = Math.floor(g * 0.18);
      ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + bl + ')';
      const x = (i % cols) * cell;
      const y = Math.floor(i / cols) * cell;
      ctx.fillRect(x+1, y+1, cell-2, cell-2);
      if (b > 200) {
        ctx.fillStyle = 'rgba(163,255,18,0.35)';
        ctx.fillRect(x+4, y+4, cell-8, cell-8);
      }
    }
    ctx.fillStyle = 'rgba(163,255,18,0.12)';
    ctx.fillRect(0, h-28, w, 28);
    ctx.fillStyle = '#a3ff12';
    ctx.font = '11px monospace';
    ctx.fillText('cipher fingerprint', 8, h-9);
  }

  function identifyCipher(text) {
    const t = (text || '').trim();
    const reasons = [];
    if (!t) return { name: 'none', confidence: 0, reasons: ['type or paste something first'] };
    const hexOnly = /^[0-9a-fA-F\s]+$/.test(t);
    const cleanHex = t.replace(/\s+/g,'');
    const lettersOnly = /^[A-Za-z\s]+$/.test(t);
    const arabicOnly = /^[\u0600-\u06FF\s]+$/.test(t);
    const nums = /^\s*\d+(\s+|,\s*|\n)\d+/.test(t);
    const b64ish = /^[A-Za-z0-9+\/=\s]+$/.test(t) && t.length % 4 === 0 && /[+/=]/.test(t);

    if (hexOnly && cleanHex.length === 64) {
      reasons.push('exactly 64 hex chars (256 bits)');
      reasons.push('fixed length output, no key');
      return { name: 'SHA-256 hash', confidence: 95, reasons: reasons };
    }
    if (hexOnly && cleanHex.length === 32) {
      reasons.push('32 hex chars (128 bits)');
      return { name: 'MD5 hash (or 16-byte block)', confidence: 70, reasons: reasons };
    }
    if (hexOnly && cleanHex.length % 32 === 0 && cleanHex.length >= 32) {
      reasons.push('hex length is a multiple of 32 (16-byte blocks)');
      return { name: 'AES (likely ECB/CBC, 128-bit blocks)', confidence: 78, reasons: reasons };
    }
    if (hexOnly && cleanHex.length % 16 === 0 && cleanHex.length >= 16) {
      reasons.push('hex length is a multiple of 16 (8-byte blocks)');
      return { name: 'DES (64-bit blocks)', confidence: 75, reasons: reasons };
    }
    if (nums) {
      reasons.push('space/comma separated integers');
      reasons.push('looks like modular exponentiation output');
      return { name: 'RSA ciphertext (numeric blocks)', confidence: 85, reasons: reasons };
    }
    if (lettersOnly || arabicOnly) {
      const letters = t.replace(/\s+/g,'');
      const e = entropy(letters.toUpperCase());
      reasons.push('alphabetic ciphertext (letters only)');
      reasons.push('entropy: ' + e.toFixed(2) + ' bits/char');
      if (letters.length % 2 === 0) reasons.push('even length, fits digraph ciphers (Playfair/Hill)');
      if (e < 3.8) reasons.push('lower entropy suggests simple substitution (Caesar)');
      else reasons.push('flatter distribution can suggest Playfair/Hill');
      return { name: e < 3.8 ? 'Classical substitution (Caesar / Playfair / Hill)' : 'Classical cipher (Playfair or Hill likely)', confidence: 60, reasons: reasons };
    }
    if (b64ish) {
      reasons.push('base64-like charset');
      return { name: 'Base64-encoded binary (maybe AES/DES/RSA bytes)', confidence: 45, reasons: reasons };
    }
    return { name: 'Unknown / mixed', confidence: 25, reasons: ['no strong structural match. try hex, numbers, or letters-only.'] };
  }

  function scanWeakness(kind, value) {
    const out = [];
    const ok = function(m){ out.push({level:'ok',msg:m}); };
    const warn = function(m){ out.push({level:'warn',msg:m}); };
    const bad = function(m){ out.push({level:'bad',msg:m}); };

    if (kind === 'caesar') {
      const s = Number(value);
      if (!Number.isFinite(s)) { bad('shift is not a number'); return out; }
      if (((s % 26) + 26) % 26 === 0) bad('shift gives no encryption (maps every letter to itself)');
      else ok('shift moves letters (not zero mod 26)');
      if (Math.abs(s) > 25) warn('shift is usually written mod 26');
      ok('caesar has only 25 real keys, brute force is trivial');
    }
    if (kind === 'hill') {
      try {
        const rows = value.trim().split(/[;\n]+/).map(function(r){ return r.trim().split(/[\s,]+/).map(Number); });
        const n = rows.length;
        if (n < 2 || rows.some(function(r){ return r.length!==n; })) { bad('matrix must be 2x2 or 3x3'); return out; }
        let detv;
        if (n===2) detv = rows[0][0]*rows[1][1]-rows[0][1]*rows[1][0];
        else detv = rows[0][0]*(rows[1][1]*rows[2][2]-rows[1][2]*rows[2][1]) - rows[0][1]*(rows[1][0]*rows[2][2]-rows[1][2]*rows[2][0]) + rows[0][2]*(rows[1][0]*rows[2][1]-rows[1][1]*rows[2][0]);
        const d = ((detv%26)+26)%26;
        const gcd = function(a,b){ return b?gcd(b,a%b):Math.abs(a); };
        if (gcd(d,26) !== 1) bad('determinant is ' + detv + ' (mod26=' + d + '), gcd(det,26) != 1 so matrix is NOT invertible. decryption will fail.');
        else ok('matrix is invertible mod 26 (det=' + detv + ', mod26=' + d + ')');
        warn('hill is vulnerable to known-plaintext attack (recover key by solving linear system mod 26)');
      } catch(e) { bad('could not parse matrix: ' + e.message); }
    }
    if (kind === 'des') {
      const h = value.replace(/[^0-9a-fA-F]/g,'');
      if (h.length !== 16) bad('DES key must be 16 hex chars (64 bits including parity)');
      else {
        ok('key length is correct (64 bits)');
        const weak = ['0101010101010101','FEFEFEFEFEFEFEFE','E0E0E0E0F1F1F1F1','1F1F1F1F0E0E0E0E'];
        const semi = ['011F011F010E010E','1F011F010E010E01','01E001E001F101F1','E001E001F101F101','01FE01FE01FE01FE','FE01FE01FE01FE01','1FE01FE00EF10EF1','E01FE01FF10EF10E','1FFE1FFE0EFE0EFE','FE1FFE1FFE0EFE0E','E0FEE0FEF1FEF1FE','FEE0FEE0FEF1FEF1'];
        const up = h.toUpperCase();
        if (weak.indexOf(up) !== -1) bad('this is a known DES weak key (encryption = decryption)');
        else if (semi.indexOf(up) !== -1) bad('this is a known DES semi-weak key');
        else ok('not in the common weak/semi-weak DES key list');
        warn('DES key space is only 56-bit, brute force is feasible today');
      }
    }
    if (kind === 'rsa') {
      const parts = value.split(/[\,\s]+/).map(function(x){ return Number(x.trim()); }).filter(function(x){ return Number.isFinite(x); });
      if (parts.length < 2) { bad('enter p and q (or p q e) as numbers'); return out; }
      const p = parts[0], q = parts[1];
      const isPrime = function(n){ if(n<2) return false; for(let i=2;i*i<=n;i++) if(n%i===0) return false; return true; };
      if (!isPrime(p) || !isPrime(q)) bad('p or q is not prime (demo check)');
      else ok('p and q are prime (small check)');
      if (p===q) bad('p and q are equal, n is a perfect square and breaks RSA');
      else ok('p and q are different');
      if (Math.abs(p-q) < 20) warn('p and q are very close, vulnerable to Fermat factorization');
      const n = p*q;
      if (n < 3000) warn('n=' + n + ' is tiny, trivial to factor (demo only)');
      else ok('n=' + n);
      const phi = (p-1)*(q-1);
      const e = parts[2] || 65537;
      const gcd = function(a,b){ return b?gcd(b,a%b):Math.abs(a); };
      if (gcd(e,phi)!==1) bad('e=' + e + ' is not coprime with phi=' + phi);
      else ok('e=' + e + ' is coprime with phi');
      warn('real RSA needs 2048+ bit primes and padding (OAEP). this is for learning only.');
    }
    if (kind === 'aes') {
      const h = value.replace(/[^0-9a-fA-F]/g,'');
      if ([32,48,64].indexOf(h.length) === -1) bad('AES key must be 32/48/64 hex chars (128/192/256 bits)');
      else ok('key length is valid (' + (h.length*4) + ' bits)');
      if (/^0+$/.test(h)) bad('key is all zeros, terrible choice');
      if (/^(.)\1+$/.test(h)) warn('key is highly repetitive');
      const e = entropy(h.toLowerCase());
      if (e < 2.5) warn('key entropy looks low (' + e.toFixed(2) + ')');
      else ok('key entropy looks ok (' + e.toFixed(2) + ')');
    }
    return out;
  }

  function runTests() {
    const tests = [];
    const add = function(name, got, expect) { const g=String(got).replace(/\s+/g,'').toUpperCase(); const e=String(expect).replace(/\s+/g,'').toUpperCase(); tests.push({name:name, pass: g === e, got:got, expect:expect}); };
    try { add('Caesar (shift 3, ATTACK AT DAWN)', CC.Caesar.encrypt('ATTACK AT DAWN',3).output, 'DWWDFN DW GDZQ'); } catch(e){ tests.push({name:'Caesar', pass:false, got:e.message, expect:'DWWDFN DW GDZQ'}); }
    try { const r=CC.Playfair.encrypt('HIDETHEGOLDINTHETREESTUMP','PLAYFAIR EXAMPLE').output.replace(/\s+/g,''); add('Playfair (playfair example)', r, 'BMODZBXDNABEKUDMUIXMMOUVIF'); } catch(e){ tests.push({name:'Playfair', pass:false, got:e.message, expect:'BMODZ...'}); }
    try { add('Hill (3x3, ACT)', CC.Hill.encrypt('ACT','6 24 1; 13 16 10; 20 17 15').output, 'POH'); } catch(e){ tests.push({name:'Hill', pass:false, got:e.message, expect:'POH'}); }
    try { const r = CC.DES.encryptBlock('133457799BBCDFF1','0123456789ABCDEF'); add('DES (FIPS 46-3 vector)', (r.hex||r), '85E813540F0AB405'); } catch(e){ tests.push({name:'DES', pass:false, got:e.message, expect:'85E813540F0AB405'}); }
    try { const key = CC.util.hexToBytes('000102030405060708090a0b0c0d0e0f'); const block = CC.util.hexToBytes('00112233445566778899aabbccddeeff'); const r = CC.AES.encryptBlock(key, block); add('AES-128 (FIPS-197 C.1)', (r.hex||r), '69c4e0d86a7b0430d8cdb78070b4c55a'); } catch(e){ tests.push({name:'AES-128', pass:false, got:e.message, expect:'69c4e0d8...'}); }
    try { const k = {p:61,q:53,n:3233,phi:3120,e:17,d:2753}; const c = CC.RSA.encryptText('A', k).output.trim().split(/\s+/)[0]; add('RSA (p=61 q=53 e=17, m=65 for A)', c, '2790'); } catch(e){ tests.push({name:'RSA', pass:false, got:e.message, expect:'2790'}); }
    try { add('SHA-256 ("abc")', CC.Hash.sha256('abc').hex, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'); } catch(e){ tests.push({name:'SHA-256', pass:false, got:e.message, expect:'ba7816...'}); }
    return tests;
  }

  CC.views.tools = function (root) {
    root.innerHTML = ''
      + '<div class="sec-head">'
      + '<span class="eyebrow">Bonus lab</span>'
      + '<h2 class="sec-title">Lab tools</h2>'
      + '<p class="sec-sub">three tools most crypto projects dont have: a cipher identifier that guesses the algorithm from the ciphertext, a key weakness scanner that catches bad keys before you use them, and a cipher fingerprint that gives each output a visual signature. plus live nist/fips test vectors.</p>'
      + '<div class="tagrow"><span class="tag on">unique to this project</span><span class="tag">runs locally</span><span class="tag">no crypto libraries</span></div>'
      + '</div>'

      + '<div class="case" id="tool-tests">'
      + '<div class="case-head"><h3>Official test vectors (live)</h3><span class="case-note">runs against the real JS core right now</span></div>'
      + '<p class="lede">not just "it works". this runs the actual implementation against known nist/fips/classic vectors and shows pass or fail.</p>'
      + '<div class="row" style="margin-bottom:12px"><button class="btn" id="run-tests" type="button">Run all tests</button><span class="case-note" id="tests-summary"></span></div>'
      + '<div id="tests-out" class="steps" style="max-height:none"></div>'
      + '</div>'

      + '<div class="grid2">'
      + '<div class="case" id="tool-id">'
      + '<div class="case-head"><h3>Cipher identifier</h3><span class="case-note">cipher analysis</span></div>'
      + '<p class="lede">paste any ciphertext and get a best guess based on structure, length, charset, and entropy. useful when you find encrypted text and dont know what made it.</p>'
      + '<div class="field"><label for="id-in">Ciphertext</label><textarea id="id-in" placeholder="paste ciphertext here (hex, letters, or numbers)"></textarea></div>'
      + '<div class="row"><button class="btn" id="id-run" type="button">Identify</button></div>'
      + '<div id="id-out" style="margin-top:14px"></div>'
      + '</div>'

      + '<div class="case" id="tool-scan">'
      + '<div class="case-head"><h3>Key weakness scanner</h3><span class="case-note">pre-flight check</span></div>'
      + '<p class="lede">check a key before you trust it. catches the exact mistakes that make these algorithms break.</p>'
      + '<div class="field"><label for="scan-kind">Algorithm</label>'
      + '<select id="scan-kind"><option value="caesar">Caesar</option><option value="hill">Hill (matrix)</option><option value="des">DES (hex key)</option><option value="rsa">RSA (p q [e])</option><option value="aes">AES (hex key)</option></select>'
      + '</div>'
      + '<div class="field"><label for="scan-in">Key</label><input id="scan-in" type="text" value="3"></div>'
      + '<div class="row"><button class="btn" id="scan-run" type="button">Scan key</button></div>'
      + '<div id="scan-out" style="margin-top:14px"></div>'
      + '</div>'
      + '</div>'

      + '<div class="case" id="tool-fp">'
      + '<div class="case-head"><h3>Cipher fingerprint</h3><span class="case-note">visual signature</span></div>'
      + '<p class="lede">same idea, different algorithm, different fingerprint. type a message and see how each cipher looks as a pattern plus its stats.</p>'
      + '<div class="field"><label for="fp-in">Input text</label><input id="fp-in" type="text" value="Meet me at noon"></div>'
      + '<div class="row"><button class="btn" id="fp-run" type="button">Generate fingerprints</button></div>'
      + '<div id="fp-out" class="fp-grid" style="margin-top:16px"></div>'
      + '</div>'

      + '<div class="case">'
      + '<div class="case-head"><h3>Python source (from scratch)</h3><span class="case-note">one file, all 7 algorithms</span></div>'
      + '<p class="lede">The Python code of each algorithm, taken from the Jupyter notebooks. No crypto libraries are used.</p>'
      + '<div class="py-list" id="py-list"></div>'
      + '<pre class="py-code" id="py-code" style="margin-top:12px;max-height:340px;overflow:auto"></pre>'
      + '</div>';

    const $ = function(s) { return root.querySelector(s); };

    function renderTests() {
      const tests = runTests();
      const pass = tests.filter(function(t){ return t.pass; }).length;
      $('#tests-summary').textContent = pass + '/' + tests.length + ' passed';
      $('#tests-out').innerHTML = tests.map(function(t) {
        return '<div class="step ' + (t.pass ? '' : 'bad-step') + '">'
          + '<span class="pair" style="min-width:70px">' + (t.pass ? 'PASS' : 'FAIL') + '</span>'
          + '<span class="rule"><b>' + esc(t.name) + '</b><br><span style="opacity:.8">got: ' + esc(String(t.got)) + '</span></span>'
          + '<span class="res" style="max-width:45%;overflow:hidden;text-overflow:ellipsis">' + esc(String(t.expect)) + '</span></div>';
      }).join('');
    }
    $('#run-tests').addEventListener('click', renderTests);
    renderTests();

    $('#id-run').addEventListener('click', function() {
      const r = identifyCipher($('#id-in').value);
      $('#id-out').innerHTML = '<div class="store-card"><span class="store-tag">best guess</span>'
        + '<div style="font-size:1.1rem;color:var(--lime);margin:6px 0"><b>' + esc(r.name) + '</b></div>'
        + '<div class="case-note">confidence: ' + r.confidence + '%</div>'
        + '<ul class="explain" style="display:block;margin:10px 0 0;padding-inline-start:18px">' + r.reasons.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    });
    $('#id-in').value = '69c4e0d86a7b0430d8cdb78070b4c55a';
    $('#id-run').click();

    const defaults = {caesar:'3', hill:'6 24 1; 13 16 10; 20 17 15', des:'133457799BBCDFF1', rsa:'61 53 17', aes:'000102030405060708090a0b0c0d0e0f'};
    $('#scan-kind').addEventListener('change', function() { $('#scan-in').value = defaults[$('#scan-kind').value] || ''; });
    $('#scan-run').addEventListener('click', function() {
      const kind = $('#scan-kind').value;
      const items = scanWeakness(kind, $('#scan-in').value);
      $('#scan-out').innerHTML = items.map(function(it) {
        return '<div class="scan-item scan-' + it.level + '"><span class="scan-dot"></span><span>' + esc(it.msg) + '</span></div>';
      }).join('') || '<div class="case-note">no result</div>';
    });
    $('#scan-run').click();

    function fpCard(name, value) {
      const safe = esc(name);
      const id = 'fp-' + name.toLowerCase().replace(/[^a-z0-9]+/g,'');
      const e = entropy(String(value));
      return '<div class="fp-card"><div class="fp-head"><b>' + safe + '</b><span class="case-note">entropy ' + e.toFixed(2) + '</span></div>'
        + '<canvas id="' + id + '" width="256" height="160"></canvas>'
        + '<div class="fp-val">' + esc(String(value).slice(0,72)) + (String(value).length>72?'...':'') + '</div></div>';
    }
    function renderFp() {
      const text = $('#fp-in').value || 'hello';
      const items = [];
      try { items.push(['Caesar', CC.Caesar.encrypt(text,3).output]); } catch(e){}
      try { items.push(['Playfair', CC.Playfair.encrypt(text, /[\u0600-\u06FF]/.test(text)?'مفتاح':'MONARCHY').output]); } catch(e){}
      try { items.push(['Hill', CC.Hill.encrypt(text, /[\u0600-\u06FF]/.test(text)?'3 3; 2 5':'6 24 1; 13 16 10; 20 17 15').output]); } catch(e){}
      try { items.push(['DES', CC.DES.encryptText(text,'133457799BBCDFF1').output]); } catch(e){}
      try { items.push(['AES', CC.AES.encryptText(text,'000102030405060708090a0b0c0d0e0f').output]); } catch(e){}
      try { items.push(['RSA', CC.RSA.encryptText(text,{p:61,q:53,n:3233,phi:3120,e:17,d:2753}).output]); } catch(e){}
      try { items.push(['SHA-256', CC.Hash.sha256(text).hex]); } catch(e){}
      $('#fp-out').innerHTML = items.map(function(x){ return fpCard(x[0],x[1]); }).join('');
      items.forEach(function(x) {
        const c = root.querySelector('#fp-' + x[0].toLowerCase().replace(/[^a-z0-9]+/g,''));
        if (c) drawFingerprint(c, String(x[1]));
      });
    }
    $('#fp-run').addEventListener('click', renderFp);
    renderFp();

    const pyFiles = Object.keys(CC.PY);
    const pyList = $('#py-list');
    const pyCode = $('#py-code');
    pyList.innerHTML = pyFiles.map(function(f,i){ return '<button class="btn ghost small py-btn ' + (i===0?'active':'') + '" data-file="' + f + '" type="button">' + f + '</button>'; }).join('');
    function loadPy(name) {
      pyList.querySelectorAll('.py-btn').forEach(function(b){ b.classList.toggle('active', b.dataset.file===name); });
      pyCode.textContent = CC.PY[name];
    }
    pyList.addEventListener('click', function(e) {
      const b = e.target.closest('.py-btn');
      if (b) loadPy(b.dataset.file);
    });
    loadPy(pyFiles[0]);
  };
})();

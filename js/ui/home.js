/* ===== Overview page ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;
  const esc = ui.esc;

  const ALGOS = [
    { id: 'caesar', code: 'C', name: 'Caesar Cipher', desc: 'One fixed shift for every letter. The simplest substitution cipher, and the easiest one to break.', tag: 'Substitution' },
    { id: 'playfair', code: 'P', name: 'Playfair Cipher', desc: 'Encrypts letters in pairs through a key square. The first practical digraph cipher.', tag: 'Digraph' },
    { id: 'hill', code: 'H', name: 'Hill Cipher', desc: 'Linear algebra: letters multiplied by an invertible key matrix inside a modulus.', tag: 'Matrices' },
    { id: 'des', code: 'D', name: 'DES', desc: 'Sixteen Feistel rounds driven by subkeys. The old block cipher standard.', tag: 'Symmetric' },
    { id: 'rsa', code: 'R', name: 'RSA', desc: 'Public-key encryption resting on how hard it is to factor a large number.', tag: 'Asymmetric' },
    { id: 'aes', code: 'A', name: 'AES', desc: 'A 4x4 state matrix and ten rounds of substitution and mixing. Today\u2019s standard.', tag: 'Symmetric' },
    { id: 'hash', code: '#', name: 'Hashing (SHA-256)', desc: 'A fixed-length fingerprint: one-way, keyless, and sensitive to a single bit.', tag: 'Fingerprint' },
    { id: 'cracking', code: '!', name: 'Cracking', desc: 'A timed dictionary attack on stored passwords, and a Caesar cipher you break yourself with frequency analysis.', tag: 'Attacks' }
  ];

  const VECTORS = [
    ['AES-128', 'FIPS-197 Appendix C.1', '69C4E0D8\u202670B4C55A'],
    ['AES-192 / AES-256', 'FIPS-197 C.2 and C.3', 'DDA97CA4\u2026 / 8EA2B7CA\u2026'],
    ['DES', 'FIPS 46-3 (classic vector)', '85E813540F0AB405'],
    ['DES', 'two more published vectors', '3FA40E8A984D4815 / 0000000000000000'],
    ['SHA-256', '"abc" and ""', 'ba7816bf\u2026 / e3b0c442\u2026'],
    ['RSA', 'p=61 q=53 e=17, m=65', 'c = 2790'],
    ['Caesar', 'HELLO shifted by 3', 'KHOOR'],
    ['Playfair', 'key PLAYFAIR EXAMPLE', 'BMODZBXDNABEKUDMUIXMMOUVIF'],
    ['Hill', 'ACT with the 3x3 key', 'POH']
  ];

  CC.views.home = function (root) {
    root.innerHTML = `
      <div class="hero">
        <canvas class="hero-fx" id="hero-fx" aria-hidden="true"></canvas>
        <div class="hero-mark" id="hero-mark" aria-hidden="true">
          <div class="hud-ring hud-ring-outer"></div><div class="hud-ring hud-ring-inner"></div>
          <div class="hud-sweep"></div><div class="hud-axis"></div>
          <div class="hud-lock"><div class="hud-shackle"></div><div class="hud-body"><i></i></div></div>
          <span class="hud-caption">NULL CIPHER / CRYPTO LAB</span>
          <span class="hud-corner top-left"></span><span class="hud-corner bottom-right"></span>
        </div>
        <div class="hero-copy">
          <span class="eyebrow">Computer Security &amp; Cryptography</span>
        <h1 class="hero-name">Null Cipher</h1>
        <p class="hero-line">Seven ciphers</p>
        <div class="hero-actions">
          <a class="btn" href="#caesar">Start with Caesar</a>
          <a class="btn alt" href="#cracking">See what actually breaks</a>
          <a class="btn alt" href="#world">Enter Cyber City</a>
        </div>
        </div>
      </div>

      <div class="stats">
        <div class="stat"><b>7</b><span>algorithms, fully implemented</span></div>
        <div class="stat"><b>6</b><span>live bonus demos</span></div>
        <div class="stat"><b>0</b><span>external crypto libraries</span></div>
        <div class="stat"><b>2</b><span>alphabets: Latin and Arabic</span></div>
      </div>

      <div class="bonus">
        <div class="bonus-head">
          <h2>Bonus features</h2>
          <span>Six interactive extensions to the core cipher labs.</span>
        </div>
        <div class="bonus-grid">
          <a class="bonus-card" href="#game">
            <span class="n">★</span>
            <b>Signal Intercept game</b>
            <span>5 real cipher challenges (caesar, sha-256, des, rsa, hill). decrypt each signal to clear the case.</span>
            <span class="go">Play the game &rarr;</span>
          </a>
          <a class="bonus-card" href="#tools" data-jump="tool-tests">
            <span class="n">★</span>
            <b>Official test vectors</b>
            <span>run the 7 algorithms against nist/fips known-answer vectors and get pass/fail on screen.</span>
            <span class="go">Open test lab &rarr;</span>
          </a>
          <a class="bonus-card" href="#tools" data-jump="tool-id">
            <span class="n">★</span>
            <b>Cipher identifier</b>
            <span>paste unknown ciphertext and the tool guesses which algorithm made it from structure and entropy.</span>
            <span class="go">Identify a cipher &rarr;</span>
          </a>
          <a class="bonus-card" href="#tools" data-jump="tool-scan">
            <span class="n">★</span>
            <b>Key weakness scanner</b>
            <span>checks your key before encrypting and warns about weak des keys, non-invertible hill matrix, close rsa primes, low entropy.</span>
            <span class="go">Scan a key &rarr;</span>
          </a>
          <a class="bonus-card" href="#tools" data-jump="tool-fp">
            <span class="n">★</span>
            <b>Cipher fingerprint</b>
            <span>same input, different algorithm, different visual signature so you can compare how each cipher behaves.</span>
            <span class="go">See fingerprints &rarr;</span>
          </a>
          <a class="bonus-card" href="#world">
            <span class="n">★</span>
            <b>Null Cipher: Cyber City</b>
            <span>Explore a 3D cyber city, visit seven laboratories, ride transit, solve cipher locks and restore the Origins seal.</span>
            <span class="go">Enter 3D world &rarr;</span>
          </a>
          </div>
      </div>

      <div class="case">
        <div class="case-head"><h3>Sections</h3><span class="case-note">Each one has a live demo, an explainer, its weaknesses and the questions a professor asks</span></div>
        <div class="cards">
          ${ALGOS.map(a => `<a class="card" href="#${a.id}">
            <span class="ico">${esc(a.code)}</span>
            <h3>${esc(a.name)}</h3>
            <p>${esc(a.desc)}</p>
            <span class="go">${esc(a.tag)} &rarr; try it</span>
          </a>`).join('')}
        </div>
      </div>

      <div class="grid2">
        <div class="case">
          <div class="case-head"><h3>What makes this different</h3></div>
          <ul class="explain" style="display:block;padding-inline-start:18px">
            <li><strong>Step by step, not just the answer</strong> for every algorithm.</li>
            <li><strong>A working cracking mode</strong>: Caesar falls to all 25 shifts plus frequency analysis, live.</li>
            <li><strong>The avalanche effect</strong>: change one character and see how many of the 256 hash bits move.</li>
            <li><strong>Arabic plaintext</strong> in every cipher: a 36-symbol Caesar alphabet, a 6x6 Playfair square, and modulus 29 for Hill.</li>
            <li><strong>The attacks, not just the algorithms</strong>: a timed dictionary attack on password storage, a Caesar challenge you solve yourself, an AES avalanche you can count, and a published MD5 collision recomputed in the browser.</li>
            <li><strong>Nothing is a mock-up</strong>: every number on this site is produced by the implementation next to it, and every claim carries its test vector or its source.</li>
          </ul>
        </div>
        <div class="case">
          <div class="case-head"><h3>Correctness</h3><span class="badge">every vector passes</span></div>
          <div class="steps" style="max-height:none">
            ${VECTORS.map(v => `<div class="step"><span class="pair">${esc(v[0])}</span><span class="rule">${esc(v[1])}</span><span class="res">${esc(v[2])}</span></div>`).join('')}
          </div>
        </div>
      </div>

      <div class="case">
        <div class="case-head"><h3>How the algorithms compare</h3></div>
        <div class="grid3">
          <div><h4 style="color:var(--indigo);font-size:.85rem;margin:0 0 6px">Key space</h4>
            <p style="color:var(--dim);font-size:.86rem;margin:0">Caesar: 25 keys. Playfair: orderings of a 25-cell square. Hill: the matrix itself. DES: 2<sup>56</sup>. AES: 2<sup>128</sup>. RSA: the size of n.</p></div>
          <div><h4 style="color:var(--indigo);font-size:.85rem;margin:0 0 6px">Family</h4>
            <p style="color:var(--dim);font-size:.86rem;margin:0">Caesar, Playfair, Hill, DES and AES are symmetric: one key does both jobs. RSA is asymmetric: a public key encrypts, a private key decrypts. Hashing is neither, it has no key and no inverse.</p></div>
          <div><h4 style="color:var(--indigo);font-size:.85rem;margin:0 0 6px">Status today</h4>
            <p style="color:var(--dim);font-size:.86rem;margin:0">Caesar, Playfair, Hill and DES are broken or retired in practice. AES, RSA and SHA-256 are what actually runs behind HTTPS and site certificates.</p></div>
        </div>
      </div>
    `;
    if (CC.heroFx) CC.heroFx.mount(root);
    if (CC.reveal) CC.reveal.refresh();
  };
})();

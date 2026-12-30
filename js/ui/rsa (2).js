/* ===== RSA ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;
  const esc = ui.esc;

  CC.views.rsa = function (root) {
    root.innerHTML = `
      <div class="sec-head">
        <span class="eyebrow">Cipher 5 — asymmetric</span>
        <h2 class="sec-title">RSA — Public-Key Encryption</h2>
        <p class="sec-sub">The first practical asymmetric cipher. It has two keys: a public one that encrypts, which you can hand to anybody, and a private one that decrypts, which never leaves you. Its security rests on how hard it is to factor a large number.</p>
        <div class="tagrow"><span class="tag on">Asymmetric</span><span class="tag">n = p&middot;q</span><span class="tag">Big integers</span><span class="tag">Digital signatures</span></div>
      </div>

      <div class="grid2">
        <div class="case">
          <div class="case-head"><h3>Keys</h3><span class="case-note" id="rs-bits"></span></div>
          <div class="grid3">
            <div class="field"><label for="rs-p"><span>p</span></label><input type="number" id="rs-p" dir="ltr" value="61"></div>
            <div class="field"><label for="rs-q"><span>q</span></label><input type="number" id="rs-q" dir="ltr" value="53"></div>
            <div class="field"><label for="rs-e"><span>e</span></label><input type="number" id="rs-e" dir="ltr" value="17"></div>
          </div>
          <div class="row" style="margin-bottom:12px">
            <button class="btn" id="rs-build" type="button">Compute keys</button>
            <button class="btn ghost small" id="rs-gen" type="button">Generate new p and q</button>
          </div>
          <div id="rs-keys"></div>
        </div>

        <div class="case" id="rsa-blocks">
          <div class="case-head"><h3>Encrypt and decrypt</h3><span class="case-note" id="rs-blocksize"></span></div>
          <div class="field">
            <label for="rs-in"><span>Text</span><span class="hint">split into blocks smaller than n</span></label>
            <textarea id="rs-in" dir="auto">أمن المعلومات</textarea>
          </div>
          <div class="row">
            <button class="btn" id="rs-enc" type="button">Encrypt</button>
            <button class="btn alt" id="rs-dec" type="button">Decrypt</button>
          </div>
          <div id="rs-out" style="margin-top:14px"></div>
          <div class="viz" style="margin-top:12px">
            <div class="viz-title"><span>Blocks: number to ciphertext</span></div>
            <div id="rs-steps"><div class="case-note">—</div></div>
          </div>
        </div>
      </div>


      <div class="case" id="rsa-sign">
        <div class="case-head"><h3>Digital signature: message, hash, signature, verify</h3><span class="badge">RSA and SHA-256 in one scene</span></div>
        <p style="color:var(--dim);font-size:.9rem;margin-top:0">Signing is RSA running the other way round. The message is hashed first, then the digest is raised to the private exponent: only the holder of d can produce that number. Anyone with the public key raises it back and compares the result with the hash they compute themselves. Change one character and the two digests no longer match.</p>
        <div class="field">
          <label for="sg-msg"><span>Message</span><span class="hint" id="sg-keyinfo"></span></label>
          <textarea id="sg-msg">Transfer approved: 500 EGP to account 1234</textarea>
        </div>
        <div class="row" style="margin-bottom:14px">
          <button class="btn" id="sg-sign" type="button">Sign with the private key</button>
          <button class="btn alt" id="sg-verify" type="button">Verify with the public key</button>
          <button class="btn ghost small" id="sg-tamper" type="button">Change one character</button>
          <button class="btn ghost small" id="sg-newkey" type="button">New signing key</button>
        </div>
        <div class="sig-chain">
          <div class="sig-node"><span class="k">1 message</span><div class="v plain" id="sg-m1"></div></div>
          <div class="sig-arrow">&rarr;</div>
          <div class="sig-node"><span class="k">2 SHA-256 digest</span><div class="v" id="sg-hash"></div></div>
          <div class="sig-arrow">&rarr;</div>
          <div class="sig-node"><span class="k">3 signature = digest^d mod n</span><div class="v" id="sg-sig"></div></div>
          <div class="sig-arrow">&rarr;</div>
          <div class="sig-node" id="sg-verdict"><span class="k">4 verify = signature^e mod n</span><div class="v" id="sg-verdict-v">not verified yet</div></div>
        </div>
        <div class="viz" style="margin-top:12px">
          <div class="viz-title"><span>What the verifier compares</span><span id="sg-cmp-note"></span></div>
          <div id="sg-cmp"><div class="case-note">Sign, then verify.</div></div>
        </div>
      </div>
      <div class="case">
        <div class="explain">
          <div>
            <h4>How it works</h4>
            <ul>
              <li>Pick two large primes p and q, then <span class="mono">n = p&middot;q</span>.</li>
              <li>Compute <span class="mono">phi(n) = (p&minus;1)(q&minus;1)</span>, then choose e coprime with it.</li>
              <li>The private exponent d is the inverse of e modulo phi: <span class="mono">d&middot;e &equiv; 1 (mod phi)</span>.</li>
              <li>Encrypt: <span class="mono">c = m^e mod n</span>. Decrypt: <span class="mono">m = c^d mod n</span>.</li>
              <li>Security: anyone with n and e needs the factors p and q, and factoring a large n is believed to be hard.</li>
            </ul>
          </div>
          <div>
            <h4>Where it breaks</h4>
            <ul class="weak">
              <li><strong>Textbook RSA:</strong> deterministic and malleable without padding, so the same message gives the same ciphertext and chosen-ciphertext attacks apply. The fix is OAEP.</li>
              <li><strong>Small keys:</strong> anything under 2048 bits is no longer safe. The numbers on this page are small so you can read them.</li>
              <li><strong>Slow:</strong> far slower than AES, which is why in practice it only carries a symmetric key and AES does the data.</li>
              <li><strong>Close primes:</strong> if p and q are near each other, n falls to Fermat factorisation almost immediately.</li>
            </ul>
          </div>
        </div>
        <div style="margin-top:18px">
          <h4 style="color:var(--amber);font-size:.92rem;margin:0 0 8px">If the professor asks</h4>
          <div class="qa">
            <details><summary>Why is it hard for an attacker to decrypt?</summary><div class="a">The attacker needs d, and to compute d they need phi(n), and to get phi(n) they need p and q. Recovering p and q from n means factoring a large number, and no fast algorithm is known for 2048-bit numbers. The best known route is a brute-force search over factorisations, which is out of reach.</div></details>
            <details><summary>Why is e usually 65537?</summary><div class="a">It is prime, and its binary form has only two 1 bits, which makes modular exponentiation very fast (few multiplications). It is also large enough to avoid the small-exponent attacks that hit e = 3 when the message is short and unpadded.</div></details>
            <details><summary>What is the difference between encryption and signing in RSA?</summary><div class="a">Encryption uses the other side's public key for confidentiality: anyone can encrypt, only the owner of the private key can decrypt. Signing applies your own private key to a hash of the message so anyone can verify with your public key that the message came from you and was not altered. Same arithmetic, roles reversed.</div></details>
            <details><summary>Why does TLS use RSA and AES together?</summary><div class="a">RSA is slow and only suitable for small data; AES is fast but needs a shared key. So the client generates a random AES key, encrypts it with the server's RSA public key, sends it, and from then on the traffic is AES. That is hybrid encryption, and it is what nearly every TLS connection does.</div></details>
          </div>
        </div>
      </div>
    `;

    const $ = (s) => root.querySelector(s);
    const pEl = $('#rs-p'), qEl = $('#rs-q'), eEl = $('#rs-e');
    const out = $('#rs-out'), keys = $('#rs-keys'), stepsEl = $('#rs-steps');
    let key = null;

    function build() {
      try {
        key = CC.RSA.fromPrimes(pEl.value, qEl.value, eEl.value);
        keys.innerHTML = `
          <div class="calc" style="margin-bottom:6px"><span class="b">n = p&middot;q =</span><span class="r">${key.n}</span></div>
          <div class="calc" style="margin-bottom:6px"><span class="b">phi(n) = (p&minus;1)(q&minus;1) =</span><span class="r">${key.phi}</span></div>
          <div class="calc" style="margin-bottom:6px"><span class="b">public key =</span><span class="r">(e=${key.e}, n=${key.n})</span></div>
          <div class="calc"><span class="b">private key =</span><span class="r">(d=${key.d}, n=${key.n})</span></div>
          <p class="case-note" style="margin:10px 0 0">d comes from <span class="mono">d&middot;e &equiv; 1 mod phi(n)</span> — check: ${(key.d * key.e) % key.phi} &equiv; 1</p>`;
        $('#rs-bits').textContent = 'n is ' + key.n.toString(2).length + ' bits';
        $('#rs-blocksize').textContent = 'block size: ' + CC.RSA.blockBytes(key.n) + ' bytes';
        return true;
      } catch (e) {
        keys.innerHTML = '<div class="err">' + esc(e.message) + '</div>';
        return false;
      }
    }

    function renderSteps(blocks, dir) {
      stepsEl.innerHTML = '';
      blocks.forEach(b => {
        const el = ui.html(`<div class="calc" style="margin:3px 0">
          <span class="b">${dir === 'enc' ? 'm =' : 'c ='}</span><span class="r">${dir === 'enc' ? b.m : b.c}</span>
          <span class="arrow">&rarr; ${dir === 'enc' ? 'c' : 'm'} =</span><span class="r">${dir === 'enc' ? b.c : b.m}</span>
          <span class="b">(${dir === 'enc' ? 'm^e' : 'c^d'} mod n)</span></div>`);
        stepsEl.appendChild(el);
      });
    }

    $('#rs-build').addEventListener('click', () => { if (build()) out.innerHTML = ''; });
    $('#rs-gen').addEventListener('click', () => {
      const k = CC.RSA.generateKeys(22);
      pEl.value = k.p; qEl.value = k.q; eEl.value = k.e;
      build();
    });
    const memory = CC.ui.cipherMemory();
    $('#rs-enc').addEventListener('click', () => {
      if (!key && !build()) return;
      try {
        const res = CC.RSA.encryptText($('#rs-in').value, key);
        memory.save($('#rs-in').value, res.output);
        out.innerHTML = '';
        out.appendChild(ui.outBox('Ciphertext (numbers)', res.output));
        renderSteps(res.blocks, 'enc');
      } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + '</div>'; }
    });
    $('#rs-dec').addEventListener('click', () => {
      if (!key && !build()) return;
      try {
        const res = CC.RSA.decryptText(memory.pick($('#rs-in').value), key);
        out.innerHTML = '';
        out.appendChild(ui.outBox('Decrypted text', res.output, { arabic: true }));
        renderSteps(res.blocks, 'dec');
      } catch (e) { out.innerHTML = '<div class="err">' + esc(e.message) + '</div>'; }
    });

    build();
    $('#rs-enc').click();

    // ===== digital signature =====
    (function initSign() {
      const q = (x) => root.querySelector(x);
      const msg = q('#sg-msg'), hashEl = q('#sg-hash'), sigEl = q('#sg-sig');
      const m1 = q('#sg-m1'), verdict = q('#sg-verdict'), verdictV = q('#sg-verdict-v'), cmp = q('#sg-cmp');
      let sk = null, signature = null;

      function newKey() {
        const t0 = performance.now();
        sk = CC.RSA.generateSigningKeys(140);
        q('#sg-keyinfo').textContent = 'signing key: ' + sk.n.toString(2).length + ' bits, e = ' + sk.e.toString() + ' (' + Math.round(performance.now() - t0) + ' ms)';
      }

      function sign() {
        if (!sk) newKey();
        const digest = CC.Hash.sha256(msg.value).hex;
        signature = CC.RSA.signDigest(digest, sk);
        m1.textContent = msg.value;
        hashEl.textContent = digest;
        sigEl.textContent = signature;
        verdict.className = 'sig-node';
        verdictV.textContent = 'signature created, press Verify';
        q('#sg-cmp-note').textContent = '';
        cmp.innerHTML = '<div class="case-note">Signature ready. Verify to compare the digests.</div>';
      }

      function verify() {
        if (!signature) { cmp.innerHTML = '<div class="case-note">Sign the message first.</div>'; return; }
        const digest = CC.Hash.sha256(msg.value).hex;
        const res = CC.RSA.verifyDigest(digest, signature, sk);
        m1.textContent = msg.value;
        hashEl.textContent = digest;
        sigEl.textContent = signature;
        verdict.className = 'sig-node ' + (res.ok ? 'ok' : 'bad');
        verdictV.textContent = res.ok ? 'VALID - signature matches this message' : 'INVALID - the message changed';
        q('#sg-cmp-note').textContent = res.ok ? 'identical digests' : 'digests differ';
        cmp.innerHTML = `
          <div class="calc" style="margin-bottom:6px"><span class="b">digest computed from the message =</span></div>
          <div class="mono" style="font-size:.76rem;word-break:break-all;margin-bottom:10px">${digest}</div>
          <div class="calc" style="margin-bottom:6px"><span class="b">digest recovered from the signature =</span></div>
          <div class="mono" style="font-size:.76rem;word-break:break-all;color:${res.ok ? 'var(--emerald)' : 'var(--rose)'}">${res.recovered}</div>
          <p class="case-note" style="margin:10px 0 0">${res.ok
            ? 'The two 256-bit digests are identical, so the signature was made with the private key and the message has not changed since.'
            : 'The recovered digest no longer matches, so either the message changed after signing or the signature came from a different key. This is exactly how tampering is caught.'}</p>`;
      }

      q('#sg-sign').addEventListener('click', sign);
      q('#sg-verify').addEventListener('click', verify);
      q('#sg-newkey').addEventListener('click', () => { newKey(); sign(); });
      q('#sg-tamper').addEventListener('click', () => {
        const chars = Array.from(msg.value);
        if (!chars.length) return;
        let i = chars.findIndex(c => /[0-9]/.test(c));
        if (i === -1) i = chars.length - 1;
        chars[i] = /[0-9]/.test(chars[i]) ? String((Number(chars[i]) + 1) % 10) : (chars[i] === 'X' ? 'Y' : 'X');
        msg.value = chars.join('');
        verify();
      });

      newKey();
      sign();
      verify();
    })();
  };
})();

/* ===== Signal Intercept: small crypto game ===== */
(function () {
  const CC = window.CC;
  const ui = CC.ui;
  const esc = ui.esc;

  function makeLevels() {
    // build with real outputs from the cores
    const l1plain = 'MEET ME AT THE GATE';
    const l1shift = 7;
    const l1cipher = CC.Caesar.encrypt(l1plain, l1shift).output;

    const l2plain = 'password123';
    const l2hash = CC.Hash.sha256(l2plain).hex;
    const l2opts = ['admin2026', 'password123', 'letmein!', 'qwerty99'];

    const l3key = '133457799BBCDFF1';
    const l3cipher = CC.DES.encryptText('VAULT OPENS AT NINE', l3key).output;
    const l3opts = ['A1B2C3D4E5F60718', '0E329232EA6D0D73', l3key, '5B5A57676A56676E'];

    const l4 = {p:61,q:53,e:17,n:3233}; // m=65 -> c=2790
    const l4c = 2790;

    const l5plain = 'NULL';
    const l5key = '3 3; 2 5'; // 2x2 invertible mod 26
    const l5cipher = CC.Hill.encrypt(l5plain, l5key).output;

    return [
      {
        id: 1,
        title: 'Intercept 1: Caesar',
        clue: 'we intercepted this message. its a caesar cipher. use the slider to shift it back until it reads like english.',
        type: 'caesar',
        cipher: l1cipher,
        answer: l1shift,
        plain: l1plain
      },
      {
        id: 2,
        title: 'Intercept 2: Hash match',
        clue: 'this sha-256 hash was leaked from a login system. which password made it? (this is why weak passwords are dangerous)',
        type: 'choice',
        cipher: l2hash,
        options: l2opts,
        answer: l2plain
      },
      {
        id: 3,
        title: 'Intercept 3: Steal the DES key',
        clue: 'you grabbed an encrypted DES message and a sticky note with four possible keys. try the keys. only the right one turns the message into readable english.',
        type: 'keys',
        cipher: l3cipher,
        options: l3opts,
        answer: l3key
      },
      {
        id: 4,
        title: 'Intercept 4: RSA',
        clue: 'rsa message intercepted. public info: p=61, q=53, e=17, ciphertext c=2790. what was the original message m? (a number)',
        type: 'number',
        cipher: 'c = 2790',
        extra: 'p=61, q=53, e=17, n=3233',
        answer: 65
      },
      {
        id: 5,
        title: 'Intercept 5: Hill',
        clue: 'hill cipher (2x2, mod 26) with key matrix [[3,3],[2,5]] produced this ciphertext. decrypt it (type the plaintext).',
        type: 'text',
        cipher: l5cipher,
        extra: 'key = [[3,3],[2,5]]',
        answer: 'NULL'
      }
    ];
  }

  CC.views.game = function (root) {
    const levels = makeLevels();
    let idx = 0;
    let score = 0;
    let solved = {};

    root.innerHTML = ''
      + '<div class="sec-head">'
      + '<span class="eyebrow">Bonus game</span>'
      + '<h2 class="sec-title">Signal Intercept</h2>'
      + '<p class="sec-sub">5 intercepted signals. 5 real ciphers. decrypt, match, or break each one to clear the case. every challenge is generated from the actual algorithms on this site.</p>'
      + '<div class="tagrow"><span class="tag on">unique mini game</span><span class="tag">uses real outputs</span><span class="tag">5 levels</span></div>'
      + '</div>'
      + '<div class="case">'
      +   '<div class="case-head"><h3>Case file</h3><span class="case-note" id="g-score">score: 0 / 5</span></div>'
      +   '<div class="g-progress" id="g-progress"></div>'
      +   '<div id="g-stage" style="margin-top:16px"></div>'
      + '</div>'
      + '<div class="case"><div class="case-head"><h3>How it works</h3></div>'
      + '<div class="explain" style="display:block"><ul>'
      + '<li><strong>level 1</strong> uses the Caesar core and a live shift slider.</li>'
      + '<li><strong>level 2</strong> uses the real SHA-256 hash to show why weak passwords get cracked.</li>'
      + '<li><strong>level 3</strong> uses the DES core: test stolen keys until one decrypts the message.</li>'
      + '<li><strong>level 4</strong> uses RSA math (small demo numbers) so you recover the message yourself.</li>'
      + '<li><strong>level 5</strong> uses the Hill cipher core with a 2x2 key.</li>'
      + '</ul></div></div>';

    const $ = function(s){ return root.querySelector(s); };
    const stage = $('#g-stage');
    const scoreEl = $('#g-score');
    const prog = $('#g-progress');

    function renderProgress() {
      prog.innerHTML = levels.map(function(l,i){
        const st = solved[l.id] === true ? 'done' : (solved[l.id] === false ? 'miss' : (i===idx ? 'active' : ''));
        return '<button class="g-dot ' + st + '" data-i="' + i + '" type="button">' + l.id + '</button>';
      }).join('');
      prog.querySelectorAll('.g-dot').forEach(function(b){
        b.addEventListener('click', function(){ idx = Number(b.dataset.i); render(); });
      });
    }

    function setScore() { scoreEl.textContent = 'score: ' + score + ' / ' + levels.length; }

    function mark(ok) {
      const L = levels[idx];
      if (solved[L.id] !== true) {
        solved[L.id] = ok;
        if (ok) score += 1;
        setScore();
      }
      renderProgress();
      const fb = $('#g-feedback');
      if (fb) {
        fb.className = 'g-feedback ' + (ok ? 'good' : 'bad');
        fb.textContent = !ok ? 'access denied. try again.' : (score === levels.length ? 'case closed. you cracked all 5 signals.' : 'access granted. signal decoded.');
      }
      if (ok) {
        const next = $('#g-next');
        if (next && idx < levels.length - 1) next.style.display = 'inline-block';
      }
    }

    function render() {
      const L = levels[idx];
      renderProgress();
      let html = '<div class="g-level">'
        + '<div class="g-level-head"><span class="tag on">level ' + L.id + ' / ' + levels.length + '</span><h3 style="margin:10px 0 6px">' + esc(L.title) + '</h3>'
        + '<p class="lede" style="margin-bottom:10px">' + esc(L.clue) + '</p></div>'
        + '<div class="out"><span class="lbl">intercepted</span><div class="val">' + esc(L.cipher) + '</div></div>';
      if (L.extra) html += '<div class="case-note" style="margin-top:8px">' + esc(L.extra) + '</div>';

      if (L.type === 'keys') {
        html += '<div class="g-choices" style="margin-top:14px">' + L.options.map(function(o){ return '<button class="g-choice" type="button" data-v="' + o + '">try key ' + o + '</button>'; }).join('') + '</div>'
          + '<div class="out" style="margin-top:12px"><span class="lbl">what the key gives you</span><div class="val" id="g-live">pick a key</div></div>'
          + '<div class="row" style="margin-top:12px"><button class="btn ghost" id="g-next" type="button" style="display:none">Next signal</button></div>';
      } else if (L.type === 'caesar') {
        html += '<div class="field" style="margin-top:14px"><label for="g-shift">Shift (try it)</label><input id="g-shift" class="slider" type="range" min="0" max="25" value="0"></div>'
          + '<div class="out"><span class="lbl">live decrypt</span><div class="val" id="g-live"></div></div>'
          + '<div class="row" style="margin-top:12px"><button class="btn" id="g-submit" type="button">Submit this shift</button><button class="btn ghost" id="g-next" type="button" style="display:none">Next signal</button></div>';
      } else if (L.type === 'choice') {
        html += '<div class="g-choices" style="margin-top:14px">' + L.options.map(function(o){
          return '<button class="g-choice" type="button" data-v="' + esc(o) + '">' + esc(o) + '</button>';
        }).join('') + '</div>'
        + '<div class="row" style="margin-top:12px"><button class="btn ghost" id="g-next" type="button" style="display:none">Next signal</button></div>';
      } else if (L.type === 'number') {
        html += '<div class="field" style="margin-top:14px"><label for="g-num">your answer (m)</label><input id="g-num" type="number" placeholder="enter m"></div>'
          + '<div class="row"><button class="btn" id="g-submit" type="button">Submit</button><button class="btn ghost" id="g-next" type="button" style="display:none">Next signal</button></div>';
      } else if (L.type === 'text') {
        html += '<div class="field" style="margin-top:14px"><label for="g-text">plaintext</label><input id="g-text" type="text" placeholder="type decrypted text"></div>'
          + '<div class="row"><button class="btn" id="g-submit" type="button">Submit</button><button class="btn ghost" id="g-next" type="button" style="display:none">Next signal</button></div>';
      }

      html += '<div id="g-feedback" class="g-feedback" style="margin-top:12px"></div>';
      html += '</div>';
      stage.innerHTML = html;

      if (L.type === 'keys') {
        stage.querySelectorAll('.g-choice').forEach(function(btn){
          btn.addEventListener('click', function(){
            const key = btn.getAttribute('data-v');
            // decrypt block by block so a wrong key shows its garbage instead of an error
            let out = '';
            for (let i = 0; i < L.cipher.length; i += 16) {
              const block = CC.DES.decryptBlock(key, L.cipher.slice(i, i + 16)).hex;
              out += CC.util.hexToBytes(block).map(function(b){ return b >= 32 && b < 127 ? String.fromCharCode(b) : '\u00b7'; }).join('');
            }
            const ok = key === L.answer;
            if (ok) out = CC.DES.decryptText(L.cipher, key).output;
            $('#g-live').textContent = out;
            stage.querySelectorAll('.g-choice').forEach(function(x){ x.classList.remove('picked','right','wrong'); });
            btn.classList.add('picked', ok ? 'right' : 'wrong');
            mark(ok);
          });
        });
      } else if (L.type === 'caesar') {
        const slider = $('#g-shift');
        const live = $('#g-live');
        const update = function(){ live.textContent = CC.Caesar.decrypt(L.cipher, Number(slider.value)).output; };
        slider.addEventListener('input', update); update();
        $('#g-submit').addEventListener('click', function(){ mark(Number(slider.value) === L.answer); });
      } else if (L.type === 'choice') {
        stage.querySelectorAll('.g-choice').forEach(function(btn){
          btn.addEventListener('click', function(){
            const v = btn.getAttribute('data-v');
            stage.querySelectorAll('.g-choice').forEach(function(x){ x.classList.remove('picked','right','wrong'); });
            btn.classList.add('picked');
            const ok = v.toUpperCase() === String(L.answer).toUpperCase();
            btn.classList.add(ok ? 'right' : 'wrong');
            mark(ok);
          });
        });
      } else if (L.type === 'number') {
        $('#g-submit').addEventListener('click', function(){ mark(Number($('#g-num').value) === L.answer); });
      } else if (L.type === 'text') {
        $('#g-submit').addEventListener('click', function(){ mark(String($('#g-text').value).trim().toUpperCase() === String(L.answer).toUpperCase()); });
      }

      const next = $('#g-next');
      if (next) next.addEventListener('click', function(){ idx = Math.min(levels.length-1, idx+1); render(); });
      if (solved[L.id] === true && next && idx < levels.length - 1) next.style.display = 'inline-block';
    }

    setScore();
    render();
  };
})();

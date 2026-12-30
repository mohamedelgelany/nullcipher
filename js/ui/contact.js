/* ===== Contact section: supervisor and team, appearing one after another ===== */
(function () {
  const CC = window.CC;

  CC.views.contact = function (root) {
    let step = 0;
    const next = () => `style="--i:${step++}"`;   // order of appearance
    const person = (file, name, role, cls = '') => `
      <figure class="cx-person cx-in ${cls}" ${next()}>
        <img src="img/${file}.jpg" alt="${name}" width="560" height="700">
        <figcaption><small>${role}</small><b>${name}</b></figcaption>
      </figure>`;

    root.innerHTML = `
      <div class="cx">
        <span class="eyebrow cx-in" ${next()}>Contact</span>
        <h2 class="cx-in" ${next()}>Every cipher on this page runs on code you can read.</h2>
        <p class="cx-in" ${next()}>Seven algorithms written from scratch in both JavaScript and Python, plus the attacks that break the weak ones. If you want the source, the test vectors or a walkthrough of any panel, ask us in the discussion.</p>

        <h3 class="cx-in" ${next()}>Supervisor</h3>
        ${person('supervisor', 'Eng. Ahmed Shawky', 'Under the supervision of', 'lead')}

        <h3 class="cx-in" ${next()}>Our team</h3>
        <div class="cx-team">
          ${person('abdelrahman-ahmed', 'Abdelrahman Ahmed', '1', 'num')}
          ${person('mohamed-hassan', 'Mohamed Hassan Mohamed', '2', 'num')}
          ${person('mohamed-saber', 'Mohamed Saber Mohamed Shaker', '3', 'num')}
        </div>

        <div class="cx-foot cx-in" ${next()}>
          <p>Faculty of Computers and Artificial Intelligence &middot; Sphinx University</p>
          <div class="cx-tags">
            <span class="tag on">Computer Security &amp; Cryptography</span>
            <span class="tag">Group project &middot; 2026</span>
            <span class="tag">Cybersecurity</span>
          </div>
          <p class="cx-fine">The project brief: implement Caesar, Playfair, Hill, DES, RSA, AES and hashing, explain how each one works, and show what breaks it. Everything is implemented and measured in the browser and in Python; nothing is a mock-up.</p>
        </div>
      </div>`;
  };
})();

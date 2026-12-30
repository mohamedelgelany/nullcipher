/* ===== Video page: plays when opened, pauses when you leave ===== */
(function () {
  window.CC.views.video = function (root) {
    root.innerHTML = `
      <div style="max-width:1000px;margin:0 auto;padding:clamp(24px,5vw,56px) 0">
        <h2 style="margin:0 0 18px">Can a hacker read your messages?</h2>
        <video controls playsinline preload="auto" src="video/story.mp4"
          style="display:block;width:100%;aspect-ratio:16/9;background:#000;border:1px solid var(--line);border-radius:14px"></video>
      </div>`;
    const video = root.querySelector('video');
    const sync = () => {
      if (root.classList.contains('active')) video.play().catch(() => {});
      else video.pause();
    };
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
    sync();
  };
})();

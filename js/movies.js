(() => {
  const reel = document.querySelector('#app-film video');
  if (!reel) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, stopped = false;
  function update() {
    if (!visible || document.hidden) {
      if (!document.fullscreenElement) reel.pause();
    } else if (!stopped && !reduced.matches && !reel.ended) {
      reel.play().catch(() => { reel.controls = true; });
    }
  }
  reel.addEventListener('pause', () => {
    if (visible && !document.hidden && !reel.ended) stopped = true;
  });
  reel.addEventListener('play', () => { stopped = false; });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
    update();
  }, { threshold: [0, 0.35] }).observe(reel);
  document.addEventListener('visibilitychange', update);
  if (location.hash === '#try') reel.scrollIntoView({block: 'center'});
})();

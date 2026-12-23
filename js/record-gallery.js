(() => {
  const board = document.querySelector('.rd-board');
  const gallery = document.querySelector('#lineup .eng-gallery');
  const jump = document.querySelector('#lineup a[href*="technology.html#domains"]');
  const setActivity = (link, id) => {
    const url = new URL(link.href);
    url.searchParams.set('activity', id);
    link.href = url.href;
  };
  if (gallery && jump) {
    const sync = () => {
      const active = gallery.querySelector('figure:not([hidden])');
      if (active) setActivity(jump, active.id);
    };
    new MutationObserver(sync).observe(gallery, {subtree:true,attributes:true,attributeFilter:['hidden']});
    sync();
  }
  if (!board) return;
  const inputs = [...board.querySelectorAll('input[name="platform-activity"]')];
  const requested = new URLSearchParams(location.search).get('activity');
  const target = inputs.find(el => el.dataset.figure === requested);
  if (target) {
    target.checked = true;
    target.closest('label').nextElementSibling.querySelector('img').loading = 'eager';
  }
  const render = () => {
    for (const radio of inputs) {
      radio.closest('label').nextElementSibling.classList.toggle('is-active',radio.checked);
      if (!radio.checked) continue;
      document.querySelectorAll('[data-lang-switch]').forEach(a => setActivity(a, radio.dataset.figure));
    }
  };
  board.addEventListener('change',render);
  window.addEventListener('pageshow',render);
  render();
})();

/* The decorative race loops silently and can be stopped independently of the A1 clock. */
(() => {
  const art = document.querySelector('[data-sx-art]');
  if (!art) return;
  const svg = art.querySelector('svg');
  const button = art.querySelector('[data-sx-toggle]');
  if (!svg || !button || typeof svg.pauseAnimations !== 'function') return;
  const icon = button.querySelector('span');
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  function sync() {
    if (paused || preference.matches) svg.pauseAnimations();
    else svg.unpauseAnimations();
    button.hidden = preference.matches;
    button.setAttribute('aria-label', paused ? 'Resume bike race animation' : 'Pause bike race animation');
    if (icon) icon.textContent = paused ? '▶' : 'Ⅱ';
  }
  button.addEventListener('click', () => { paused = !paused; sync(); });
  preference.addEventListener('change', sync);
  sync();
})();

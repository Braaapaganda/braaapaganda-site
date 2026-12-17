/* Date and official schedule link live in partials/moto-strip.html. */
(() => {
  const date = document.querySelector('[data-a1-start]');
  const timer = document.querySelector('[data-a1-timer]');
  const button = document.querySelector('[data-a1-pause]');
  if (!date || !timer || !button) return;
  const start = Date.parse(date.dateTime);
  if (!Number.isFinite(start)) return;
  let next = 0;
  let paused = false;
  function update() {
    clearTimeout(next);
    const remaining = start - Date.now();
    if (remaining <= 0) {
      timer.textContent = 'Countdown complete';
      timer.removeAttribute('aria-label');
      button.hidden = true;
      return;
    }
    const minutes = Math.ceil(remaining / 60000);
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor(minutes % 1440 / 60);
    const mins = minutes % 60;
    timer.textContent = `${days}d ${hours}h ${mins}m`;
    timer.setAttribute('aria-label', `${days} days, ${hours} hours, ${mins} minutes until Anaheim 1`);
    button.hidden = false;
    next = setTimeout(update, (remaining % 60000 || 60000) + 20);
  }
  button.addEventListener('click', () => {
    paused = !paused;
    button.textContent = paused ? 'Resume' : 'Pause';
    button.setAttribute('aria-label', paused ? 'Resume countdown updates' : 'Pause countdown updates');
    if (paused) clearTimeout(next);
    else update();
  });
  update();
})();

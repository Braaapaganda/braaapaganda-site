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
    const seconds = Math.ceil(remaining / 1000);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor(seconds % 86400 / 3600);
    const mins = Math.floor(seconds % 3600 / 60);
    const secs = seconds % 60;
    const pad = value => String(value).padStart(2, '0');
    timer.textContent = `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
    timer.setAttribute('aria-label', `${days} days, ${hours} hours, ${mins} minutes, ${secs} seconds until Anaheim 1`);
    button.hidden = false;
    next = setTimeout(update, (remaining % 1000 || 1000) + 20);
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

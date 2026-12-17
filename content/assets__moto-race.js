/* Render in SVG user coordinates so playback is not tied to SVG's native animation support. */
(() => {
  const art = document.querySelector('[data-sx-art]');
  if (!art) return;
  const red = art.querySelector('.sx-rider-red');
  const ink = art.querySelector('.sx-rider-ink');
  const gate = art.querySelector('[data-sx-gate]');
  const winner = art.querySelector('[data-sx-winner]');
  const button = art.querySelector('[data-sx-toggle]');
  if (!red || !ink || !gate || !winner || !button) return;
  const icon = button.querySelector('span');
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'braaapaganda-bike-motion';
  let choice = null;
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'play' || saved === 'pause') choice = saved;
  } catch {}
  const redFrames = [[48,179,0],[48,179,0],[90,177,-8],[125,143,-38],[177,76,-8],[243,159,28],[273,178,-8],[306,160,1],[352,177,0],[407,180,0],[445,180,0],[445,180,0],[48,179,0],[48,179,0]];
  const inkFrames = [[44,166,0],[44,166,0],[109,164,-12],[153,115,-20],[194,124,15],[222,149,19],[265,164,-4],[311,156,4],[343,165,0],[385,167,0],[423,167,0],[423,167,0],[44,166,0],[44,166,0]];
  const times = [0,.085,.17,.27,.37,.48,.57,.66,.76,.84,.90,.945,.965,1];
  const lerp = (a,b,t) => a + (b-a)*t;
  const clamp = t => Math.min(1, Math.max(0,t));
  let phase = 0, last = null, frame = 0, running = false;

  function render(t) {
    let i = 0;
    while (i < times.length - 2 && t >= times[i+1]) i++;
    const f = (t-times[i])/(times[i+1]-times[i]);
    const alpha = t < .9 ? 1 : t < .94 ? 1-clamp((t-.9)/.04) : t < .965 ? 0 : clamp((t-.965)/.035);
    for (const [el, points] of [[red,redFrames],[ink,inkFrames]]) {
      const [x,y,angle] = points[i].map((v,j) => lerp(v,points[i+1][j],f).toFixed(2));
      el.setAttribute('transform',`translate(${x} ${y}) rotate(${angle})`);
      el.setAttribute('opacity',alpha.toFixed(2));
    }
    let tilt = 88*clamp((t-.061)/.024);
    if (t >= .94) tilt *= 1-clamp((t-.94)/.025);
    gate.setAttribute('transform',`rotate(${tilt.toFixed(1)} 81 181)`);
    winner.setAttribute('opacity', t >= .837 && t < .965 ? '1' : '0');
  }
  function tick(now) {
    if (!running) return;
    if (last !== null) phase = (phase + Math.min(now-last,100)/5800)%1;
    last = now;
    render(phase);
    frame = window.requestAnimationFrame(tick);
  }
  function sync() {
    const play = choice === 'play' || (choice === null && !preference.matches);
    if (play && !running) {
      art.classList.add('is-race-active');
      render(phase);
      last = null;
      running = true;
      frame = window.requestAnimationFrame(tick);
    } else if (!play && running) {
      running = false;
      window.cancelAnimationFrame(frame);
    }
    if (choice === null && preference.matches) art.classList.remove('is-race-active');
    button.hidden = false;
    button.classList.toggle('is-play',!play);
    button.setAttribute('aria-label',play ? 'Pause bike race animation' : 'Play bike race animation');
    if (icon) icon.textContent = play ? 'Ⅱ' : 'Play';
  }
  button.addEventListener('click', () => {
    choice = running ? 'pause' : 'play';
    try { localStorage.setItem(key,choice); } catch {}
    sync();
  });
  if (preference.addEventListener) preference.addEventListener('change',sync);
  else if (preference.addListener) preference.addListener(sync);
  sync();
})();

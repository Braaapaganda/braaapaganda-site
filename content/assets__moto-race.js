/* Side-scrolling terrain and riders; distance increases without a finish or reset. */
(() => {
  const art = document.querySelector('[data-sx-art]');
  if (!art) return;
  const red = art.querySelector('.sx-rider-red');
  const ink = art.querySelector('.sx-rider-ink');
  const terrain = art.querySelector('[data-sx-terrain]');
  const fill = art.querySelector('[data-sx-fill]');
  const markers = art.querySelector('[data-sx-markers]');
  const roost = art.querySelector('[data-sx-roost]');
  const button = art.querySelector('[data-sx-toggle]');
  if (!red || !ink || !terrain || !fill || !markers || !roost || !button) return;
  const icon = button.querySelector('span');
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'braaapaganda-bike-motion';
  let choice = null;
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'play' || saved === 'pause') choice = saved;
  } catch {}

  // Each section has a different rhythm. Bumps blend to flat at each section edge.
  const rhythms = [
    [[12,106,41],[129,126,48],[267,45,12],[318,51,14]],
    [[24,149,45],[188,55,13],[248,54,17],[307,59,15]],
    [[16,76,23],[104,88,30],[210,148,55]],
    [[14,139,52],[172,109,40],[290,79,22]],
    [[23,92,27],[127,132,51],[277,43,13],[325,45,14]]
  ];
  const width = 400;
  function section(x) {
    const n = Math.floor(x/width);
    const choice = ((n*3 + Math.floor(n/3))%rhythms.length+rhythms.length)%rhythms.length;
    return {offset:x-n*width,features:rhythms[choice]};
  }
  function ground(x) {
    const {offset,features}=section(x);
    let y = 178 + 1.4*Math.sin(x/44);
    for (const [start,span,height] of features) {
      const phase = (offset-start)/span;
      if (phase>0 && phase<1) y -= height*Math.sin(Math.PI*phase)**1.55;
    }
    return y;
  }
  function airborne(x,strength) {
    const {offset,features}=section(x);
    let lift=0;
    for (const [start,span,height] of features) {
      if (height<25) continue;
      const phase=(offset-start-.39*span)/(.55*span);
      if(phase>0 && phase<1) lift=Math.max(lift,strength*height*Math.sin(Math.PI*phase)**1.6);
    }
    return lift;
  }
  const fmt=n=>n.toFixed(1);
  let distance = 63, last = null, frame = 0, running = false;
  function pose(rider,x,depth,strength) {
    const world=distance+x;
    const yAt=(v)=>ground(v)-depth-airborne(v,strength);
    const y=yAt(world);
    const slope=Math.atan2(yAt(world+10)-yAt(world-10),20)*180/Math.PI;
    const tilt=Math.max(-30,Math.min(30,slope));
    rider.setAttribute('transform',`translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(tilt)})`);
    return [x,y];
  }
  function render() {
    let path='';
    for(let x=20;x<=460;x+=5) path+=`${x===20?'M':'L'}${x} ${fmt(ground(distance+x))}`;
    terrain.setAttribute('d',path);
    fill.setAttribute('d',path+'L460 195H20Z');
    const offset=(distance*.45)%56;
    let marks='';
    for(let x=30-offset;x<460;x+=56) {
      if(x>=22) marks+=`M${fmt(x)} 54v7`;
    }
    markers.setAttribute('d',marks);
    const shift=34*Math.sin(distance/139);
    pose(ink,194-shift+7*Math.sin(distance/86),20,.19);
    const [x,y]=pose(red,194+shift,0,.38);
    roost.setAttribute('d',`M${fmt(x-29)} ${fmt(y-3)}l-10 2m2-7-8-1m4 8-12 1`);
    roost.setAttribute('opacity',airborne(distance+x,.38)>4?'.25':'1');
  }
  function tick(now) {
    if (!running) return;
    if (last !== null) distance += Math.min(Math.max(now-last,0),100)*.112;
    last = now;
    render();
    frame = window.requestAnimationFrame(tick);
  }
  function sync() {
    const play = choice === 'play' || (choice === null && !preference.matches);
    if (play && !running) {
      art.classList.add('is-race-active');
      render();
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

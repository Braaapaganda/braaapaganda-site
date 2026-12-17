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

  // Take off up one face and land beyond the crest of the second or third mound.
  // Entries are [takeoff x, landing x, height of the arc above its endpoint chord].
  const rhythms = [
    {features:[[18,72,34],[116,74,38],[217,85,46],[314,31,12],[351,32,12]],
     red:[[44,273,64]], ink:[[44,168,53],[243,284,21]]},
    {features:[[22,78,33],[117,75,36],[216,81,40],[319,61,27]],
     red:[[49,171,52],[244,364,47]], ink:[[49,271,60]]},
    {features:[[11,75,35],[112,78,36],[214,80,43],[306,32,12],[343,36,13]],
     red:[[39,269,66]], ink:[[39,168,51],[239,277,20]]},
    {features:[[20,74,37],[115,77,38],[218,75,43],[315,64,28]],
     red:[[45,274,64]], ink:[[45,168,54],[241,362,50]]},
    {features:[[13,79,37],[115,76,34],[213,84,42],[313,31,12],[348,32,13]],
     red:[[40,169,53],[238,280,20]], ink:[[40,273,64]]}
  ];
  const width = 400;
  function section(x) {
    const n = Math.floor(x/width);
    const index = ((n*3 + Math.floor(n/3))%rhythms.length+rhythms.length)%rhythms.length;
    const start = n*width;
    return {start,offset:x-start,layout:rhythms[index]};
  }
  function ground(x) {
    const {offset,layout}=section(x);
    let y = 178 + 1.4*Math.sin(x/44);
    for (const [start,span,height] of layout.features) {
      const phase = (offset-start)/span;
      if (phase>0 && phase<1) y -= height*Math.sin(Math.PI*phase)**1.55;
    }
    return y;
  }
  function bikeY(x,line) {
    const {start,offset,layout}=section(x);
    const dirt=ground(x);
    for (const [takeoff,landing,arc] of layout[line]) {
      if (offset<=takeoff || offset>=landing) continue;
      const t=(offset-takeoff)/(landing-takeoff);
      const a=ground(start+takeoff), b=ground(start+landing);
      const flight=a+(b-a)*t-4*arc*t*(1-t);
      return Math.min(dirt,flight);
    }
    return dirt;
  }
  const fmt=n=>n.toFixed(1);
  let distance = 63, last = null, frame = 0, running = false;
  function pose(rider,x,depth,line) {
    const world=distance+x;
    const yAt=(v)=>bikeY(v,line)-depth;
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
    pose(ink,194-shift+7*Math.sin(distance/86),13,'ink');
    const [x,y]=pose(red,194+shift,0,'red');
    roost.setAttribute('d',`M${fmt(x-29)} ${fmt(y-3)}l-10 2m2-7-8-1m4 8-12 1`);
    roost.setAttribute('opacity',ground(distance+x)-y>4?'.25':'1');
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

/* Side-scrolling terrain and riders; distance increases without a finish or reset. */
(() => {
  const art = document.querySelector('[data-sx-art]');
  if (!art) return;
  const roundLabel = art.querySelector('[data-sx-round-label]');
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

  // Official event order: supercrosslive.com/tickets/
  // Original side profiles inspired by supercrosslive.com/2027-track-maps/ — not course replicas.
  const rounds = [
    {"date":"2027-01-09","name":"Anaheim 1","label":"Linked rhythms","pattern":[0,2,5,1],"width":400,"height":1},
    {"date":"2027-01-16","name":"San Diego","label":"Tight rhythm","pattern":[1,5,4,2],"width":367,"height":1.04},
    {"date":"2027-01-23","name":"Anaheim 2","label":"Outside rhythm","pattern":[3,0,4,2],"width":425,"height":1},
    {"date":"2027-01-30","name":"San Antonio","label":"Parallel lanes","pattern":[2,5,1,3],"width":398,"height":1.08},
    {"date":"2027-02-06","name":"Tampa","label":"Whoops to rhythm","pattern":[5,4,0,1],"width":380,"height":0.94},
    {"date":"2027-02-13","name":"Glendale","label":"Long-to-short","pattern":[3,1,5,2],"width":435,"height":1.04},
    {"date":"2027-02-20","name":"Detroit","label":"Whoop lane","pattern":[5,3,5,0],"width":410,"height":1.01},
    {"date":"2027-02-27","name":"Arlington","label":"Big rhythm","pattern":[0,3,1,4],"width":442,"height":1.1},
    {"date":"2027-03-06","name":"Daytona","label":"Wide-open rhythm","pattern":[6,3,6,5],"width":525,"height":0.9},
    {"date":"2027-03-13","name":"Indianapolis","label":"Split lines","pattern":[1,3,5,4],"width":388,"height":1.11},
    {"date":"2027-03-20","name":"Seattle","label":"Long rhythm","pattern":[2,0,5,3],"width":456,"height":0.94},
    {"date":"2027-04-03","name":"Foxborough","label":"Outer-lane rhythm","pattern":[4,2,1,5],"width":408,"height":0.97},
    {"date":"2027-04-10","name":"Baltimore","label":"Rhythm to whoops","pattern":[3,5,0,4],"width":381,"height":1.08},
    {"date":"2027-04-17","name":"East Rutherford","label":"Staggered rhythms","pattern":[2,4,5,1],"width":421,"height":1.05},
    {"date":"2027-04-24","name":"Pittsburgh","label":"Long whoop section","pattern":[5,0,6,3],"width":464,"height":0.95},
    {"date":"2027-05-08","name":"Denver","label":"Main rhythm lane","pattern":[2,3,1,5],"width":394,"height":1.13},
    {"date":"2027-05-15","name":"Salt Lake City","label":"Finale rhythm","pattern":[3,5,2,0],"width":414,"height":1.06}
  ];
  const localDate = new Intl.DateTimeFormat('en-US',{
    timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'
  });
  const dayIndex = (year,month,day) => Date.UTC(year,month-1,day)/86400000;
  function roundFor(now) {
    const parts = Object.fromEntries(localDate.formatToParts(now).map(p=>[p.type, p.value]));
    const today = dayIndex(+parts.year,+parts.month,+parts.day);
    // Keep the just-run course through Sunday, then advance on Monday in Eastern time.
    return rounds.find((r,i) => i===rounds.length-1 || today<dayIndex(...r.date.split('-').map(Number))+2);
  }
  let round = rounds[0];
  function selectRound(now) {
    const selected = roundFor(now);
    round = selected;
    art.setAttribute('data-sx-round', selected.name);
    art.setAttribute('title', `${selected.name} · ${selected.label}. Original Supercross-inspired illustration, not an official course map.`);
    if (roundLabel) roundLabel.textContent = `SX / ${selected.name.toUpperCase()}`;
  }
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
     red:[[40,169,53],[238,280,20]], ink:[[40,273,64]]},
    {features:[[14,74,30],[108,86,37],[214,75,36],[300,14,12],[316,14,12],[332,14,12],[348,14,12],[364,14,12],[380,14,12]],
     red:[[38,166,49],[234,273,22]], ink:[[38,265,64]]},
    {features:[[25,85,31],[124,96,41],[237,114,49],[362,31,11]],
     red:[[53,190,54],[269,329,28]], ink:[[53,314,66]]}
  ];
  function section(x) {
    const width = round.width;
    const n = Math.floor(x/width);
    const pattern = round.pattern;
    const index = pattern[((n%pattern.length)+pattern.length)%pattern.length];
    const start = n*width;
    return {start,offset:(x-start)*400/width,layout:rhythms[index]};
  }
  function ground(x) {
    const {offset,layout}=section(x);
    let y = 178 + 1.4*Math.sin(x/44);
    for (const [start,span,height] of layout.features) {
      const phase = (offset-start)/span;
      if (phase>0 && phase<1) y -= height*round.height*Math.sin(Math.PI*phase)**1.55;
    }
    return y;
  }
  function bikeY(x,line) {
    const {start,offset,layout}=section(x);
    const dirt=ground(x);
    for (const [takeoff,landing,arc] of layout[line]) {
      if (offset<=takeoff || offset>=landing) continue;
      const t=(offset-takeoff)/(landing-takeoff);
      const a=ground(start+takeoff*round.width/400), b=ground(start+landing*round.width/400);
      const flight=a+(b-a)*t-4*arc*round.height*t*(1-t);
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
  selectRound(new Date());
  sync();
  window.setInterval(() => {
    const was = round;
    selectRound(new Date());
    if (running && was !== round) render();
  },60000);
})();

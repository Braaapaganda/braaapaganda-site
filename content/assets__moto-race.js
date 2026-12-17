/* Side-scrolling terrain and riders; distance increases without a finish or reset. */
(() => {
  const art = document.querySelector('[data-sx-art]');
  if (!art) return;
  const tower = art.querySelector('[data-sx-tower]');
  const roundLabel = art.querySelector('[data-sx-round-label]');
  const red = art.querySelector('.sx-rider-red');
  const black = art.querySelector('.sx-rider-black');
  const terrain = art.querySelector('[data-sx-terrain]');
  const fill = art.querySelector('[data-sx-fill]');
  const markers = art.querySelector('[data-sx-markers]');
  const roost = art.querySelector('[data-sx-roost]');
  const button = art.querySelector('[data-sx-toggle]');
  if (!red || !black || !terrain || !fill || !markers || !roost || !button) return;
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
  const rounds = window.bpaSupercrossRounds;
  if (!Array.isArray(rounds) || !rounds.length) return;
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
     red:[[44,273,64]], black:[[44,168,53],[243,284,21]]},
    {features:[[22,78,33],[117,75,36],[216,81,40],[319,61,27]],
     red:[[49,171,52],[244,364,47]], black:[[49,271,60]]},
    {features:[[11,75,35],[112,78,36],[214,80,43],[306,32,12],[343,36,13]],
     red:[[39,269,66]], black:[[39,168,51],[239,277,20]]},
    {features:[[20,74,37],[115,77,38],[218,75,43],[315,64,28]],
     red:[[45,274,64]], black:[[45,168,54],[241,362,50]]},
    {features:[[13,79,37],[115,76,34],[213,84,42],[313,31,12],[348,32,13]],
     red:[[40,169,53],[238,280,20]], black:[[40,273,64]]},
    {features:[[14,74,30],[108,86,37],[214,75,36],[300,14,12],[316,14,12],[332,14,12],[348,14,12],[364,14,12],[380,14,12]],
     red:[[38,166,49],[234,273,22]], black:[[38,265,64]]},
    {features:[[25,85,31],[124,96,41],[237,114,49],[362,31,11]],
     red:[[53,190,54],[269,329,28]], black:[[53,314,66]]}
  ];
  const spacing = 1.18;
  const roundWidth = () => round.width*spacing;
  function section(x) {
    const width = roundWidth();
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
  // Skimming uses the crest envelope, not the bottom of each whoop.
  const whoopRuns = new WeakMap();
  function runsFor(layout) {
    if (!whoopRuns.has(layout)) {
      const runs=[];
      let group=[];
      function flush() {
        if (group.length>=2) {
          const [first]=group[0], [x,w]=group[group.length-1];
          runs.push([first,x+w,Math.max(...group.map(t=>t[2]))]);
        }
        group=[];
      }
      for (const bump of layout.features) {
        const last=group[group.length-1];
        if (bump[1]>58 || bump[2]>18) { flush(); continue; }
        if (last && bump[0]-(last[0]+last[1])>19) flush();
        group.push(bump);
      }
      flush();
      whoopRuns.set(layout,runs);
    }
    return whoopRuns.get(layout);
  }
  function smooth(n) {
    const t=Math.max(0,Math.min(1,n));
    return t*t*(3-2*t);
  }
  function whoopProfile(x) {
    const {offset,layout}=section(x);
    for (const [a,b,height] of runsFor(layout)) {
      if (a < offset && offset < b) {
        return {
          weight:smooth((offset-a)/12)*smooth((b-offset)/12),
          deck:179+1.4*Math.sin(x/44)-height*round.height+1.35*Math.sin(offset/7)
        };
      }
    }
    return null;
  }
  function jumpType(x,line) {
    const {offset,layout}=section(x);
    const flight=layout[line].find(([a,b])=>a<offset&&offset<b);
    if (!flight) return '';
    const [a,b]=flight;
    const crests=layout.features.filter(([x,span,h])=>h>18&&x+span/2>a&&x+span/2<b).length;
    return crests>=3?'TRIPLE':crests===2?'DOUBLE':'';
  }
  let leader = '', cue = '', cueEnd = 0, previousJump = '';
  function showTiming(redX,blackX) {
    if (!tower) return;
    // Distance is monotonic, so cue duration follows play/pause without adding timers.
    const gap=redX-blackX;
    const redLine=jumpType(distance+redX,'red'), blackLine=jumpType(distance+blackX,'black');
    const event=redLine&&blackLine?`${redLine} / ${blackLine}`:redLine?`RED ${redLine}`:blackLine?`BLACK ${blackLine}`:'';
    if (event&&event!==previousJump&&distance>cueEnd) {
      cue=event;
      cueEnd=distance+126;
    }
    previousJump=event;
    if (Math.abs(gap)>7) {
      const next=gap>0?'RED':'BLACK';
      if (leader&&leader!==next) {
        cue='PASS FOR THE LEAD';
        cueEnd=distance+150;
      }
      leader=next;
    }
    const caption=distance<cueEnd?cue:leader==='BLACK'?'1 BLACK · 2 RED':'1 RED · 2 BLACK';
    if (tower.textContent!==caption) tower.textContent=caption;
  }
  function bikeY(x,line) {
    const {start,offset,layout}=section(x);
    const dirt=ground(x);
    for (const [takeoff,landing,arc] of layout[line]) {
      if (offset<=takeoff || offset>=landing) continue;
      const t=(offset-takeoff)/(landing-takeoff);
      const a=ground(start+takeoff*roundWidth()/400), b=ground(start+landing*roundWidth()/400);
      const flight=a+(b-a)*t-4*arc*round.height*t*(1-t);
      return Math.min(dirt,flight);
    }
    const whoops=whoopProfile(x);
    return whoops ? dirt-Math.max(0,dirt-whoops.deck)*whoops.weight : dirt;
  }
  const fmt=n=>n.toFixed(1);
  let distance = 63, last = null, frame = 0, running = false;
  function pose(rider,x,depth,line) {
    const world=distance+x;
    const yAt=(v)=>bikeY(v,line)-depth;
    const y=yAt(world);
    const slope=Math.atan2(yAt(world+10)-yAt(world-10),20)*180/Math.PI;
    const whoops=whoopProfile(world);
    const weight=whoops?.weight||0;
    const tilt=Math.max(-30,Math.min(30,slope))*(1-weight)-6*weight;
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
    const [blackX]=pose(black,194-shift+7*Math.sin(distance/86),13,'black');
    const [x,y]=pose(red,194+shift,0,'red');
    showTiming(x,blackX);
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

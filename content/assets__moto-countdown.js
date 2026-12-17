/* The calendar's start values are verified race starts, stored as UTC instants. */
(() => {
  const date = document.querySelector('[data-a1-start]');
  const timer = document.querySelector('[data-a1-timer]');
  const button = document.querySelector('[data-a1-pause]');
  const label = document.querySelector('[data-sx-race-label]');
  const link = document.querySelector('[data-sx-race-link]');
  if (!date || !timer || !button) return;
  const schedule = 'https://www.supercrosslive.com/tickets/';
  const stayFor = 4 * 60 * 60 * 1000;
  const fallback = {name:'Anaheim 1', start:date.dateTime};
  const a1Text = date.textContent;
  const a1Label = label?.textContent || 'A1 // Anaheim Supercross';
  const a1Href = link?.getAttribute('href') || schedule;
  const rows = (window.bpaSupercrossRounds || []).map(r => ({...r, at:Date.parse(r.start)}))
    .filter(r => Number.isFinite(r.at)).sort((a,b) => a.at-b.at);
  if (!rows.length && Number.isFinite(Date.parse(fallback.start))) rows.push({...fallback, at:Date.parse(fallback.start)});
  if (!rows.length) return;
  const fmtDay = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'});
  const fmtTime = new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'});
  let handle, current, paused=false, frozen=null;
  const stateFor = now => rows.find(r => now < r.at+stayFor) || null;
  function paintRound(r) {
    current=r;
    frozen=null;
    if (!r) {
      if (label) label.textContent='2027 Supercross';
      if (link) link.setAttribute('href',schedule);
      date.removeAttribute('datetime');
      date.textContent='Official schedule';
      return;
    }
    const first=r.name==='Anaheim 1';
    if (label) label.textContent=first?a1Label:r.name;
    if (link) link.setAttribute('href',first?a1Href:(r.url || schedule));
    date.dateTime=new Date(r.at).toISOString();
    date.textContent=first?a1Text:`${fmtDay.format(r.at)} · ${fmtTime.format(r.at).replace(/:00(?=\s)/,'').replace(/\bAM\b/,'a.m.').replace(/\bPM\b/,'p.m.')} ET`;
  }
  const pad = value => String(value).padStart(2,'0');
  function paintValue(ms,r) {
    const s=Math.ceil(ms/1000), d=Math.floor(s/86400), h=Math.floor(s%86400/3600), m=Math.floor(s%3600/60), sec=s%60;
    timer.textContent=`${d}d ${pad(h)}h ${pad(m)}m ${pad(sec)}s`;
    timer.setAttribute('aria-label',`${d} days, ${h} hours, ${m} minutes, ${sec} seconds until ${r.name}`);
  }
  function tick() {
    clearTimeout(handle);
    const now=Date.now(), r=stateFor(now);
    if (r!==current) paintRound(r);
    if (!r || now>=r.at) {
      timer.textContent=r?'Race day':'Season schedule';
      timer.removeAttribute('aria-label');
      button.hidden=true;
      if (r) handle=setTimeout(tick,Math.min(60000,r.at+stayFor-now));
      return;
    }
    const ms=r.at-now;
    if (paused && frozen===null) frozen=ms;
    paintValue(paused?frozen:ms,r);
    button.hidden=false;
    button.textContent=paused?'Resume':'Pause';
    button.setAttribute('aria-label',paused?'Resume countdown updates':'Pause countdown updates');
    handle=setTimeout(tick,paused?Math.min(60000,ms):((ms%1000 || 1000)+20));
  }
  button.addEventListener('click',()=>{paused=!paused;frozen=null;tick();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
  tick();
})();

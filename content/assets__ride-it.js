/* Original one-button rhythm game. No network, ads, or tracking. */
(() => {
  'use strict';
  const get=id=>document.getElementById('ride-'+id);
  const canvas=get('canvas'),stage=get('stage');
  if(!canvas||!stage)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const start=get('start'),jumpButton=get('jump'),restart=get('reset');
  const status=get('status'),distanceEl=get('distance'),scoreEl=get('score'),bestEl=get('best');
  const W=canvas.width,H=canvas.height,viewX=185,floor=264,span=820;
  const motifs=[
    [[227,96,45],[350,98,51],[478,104,56]],
    [[224,102,50],[355,103,48],[491,114,57]],
    [[235,104,48],[373,98,54],[500,103,53]]
  ];
  const colors={ink:'#20221f',muted:'#706c60',red:'#a61923',paper:'#f4f1e9',dirt:'#e0d9c9'};
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  let mode='ready',raf=0,prev=null,x=66,y=0,vy=0,air=false,from=0,points=0,best=0;
  let angle=0,combo=0,speed=230,feedbackUntil=0;
  try{best=Math.max(0,Number(localStorage.getItem('bpa-ride-best'))||0);}catch{}
  function features(world){
    const cell=Math.floor(world/span),config=motifs[((cell%motifs.length)+motifs.length)%motifs.length];
    return {loc:world-cell*span,config};
  }
  function ground(world,tires=false){
    const {loc,config}=features(world);let h=0;
    for(const [a,w,tall] of config){
      const p=(loc-a)/w;
      if(p>0&&p<1)h=Math.max(h,tall*Math.sin(Math.PI*p)**1.42);
    }
    if(loc>=626&&loc<794){
      const p=((loc-626)%28)/28;
      const whoop=13*Math.sin(Math.PI*p)**1.35;
      const skim=9*Math.min(1,(loc-626)/12,(794-loc)/12);
      h=Math.max(h,tires?Math.max(whoop,skim):whoop);
    }
    return floor-h;
  }
  function slopeAt(world){return (ground(world+9,true)-ground(world-9,true))/18;}
  function message(s){if(status.textContent!==s)status.textContent=s;}
  function setMode(next){
    mode=next;start.textContent=next==='playing'?'Pause':next==='paused'?'Resume':'Start riding';
    jumpButton.disabled=next!=='playing';restart.disabled=next==='ready';
    if(next==='playing'){prev=null;raf=requestAnimationFrame(loop);message('Riding. Time your jump on the ramp.');}
    else{cancelAnimationFrame(raf);message(next==='paused'?'Paused.':'Ready to ride.');draw();}
  }
  function fresh(){
    x=66;y=ground(x,true);vy=0;air=false;points=0;angle=0;combo=0;speed=230;feedbackUntil=0;
    updateHud();
  }
  function updateHud(){
    const d=Math.max(0,Math.floor((x-66)/9))+' m';
    if(distanceEl.textContent!==d)distanceEl.textContent=d;
    if(scoreEl.textContent!==String(points))scoreEl.textContent=String(points);
    if(bestEl.textContent!==String(best))bestEl.textContent=String(best);
  }
  function jump(){
    if(mode!=='playing'||air)return;
    const ramp=clamp(-slopeAt(x),0,1.12);
    vy=-232-166*ramp;from=x;air=true;y-=2;
  }
  function gradeLanding(now,slope,impact){
    let cleared=0;
    for(let cell=Math.floor(from/span);cell<=Math.floor(x/span);cell++){
      for(const [ramp,width] of motifs[cell%motifs.length]){
        const peak=cell*span+ramp+width/2;
        if(peak>from&&peak<x)cleared++;
      }
    }
    if(slope>.15&&cleared&&impact<440){
      combo++;points+=cleared*75+combo*25;
      message(cleared>=3?'Clean triple!':cleared===2?'Clean double!':'Clean landing!');
      if(points>best){best=points;try{localStorage.setItem('bpa-ride-best',String(best));}catch{}}
    }else{
      combo=0;
      if(slope<-.16&&impact>230){speed*=.69;message('Cased it. Jump a little later.');}
      else message('Landed. Aim for the next downslope.');
    }
    feedbackUntil=now+1750;
  }
  function step(dt,now){
    speed+=(Math.min(310,230+(x-66)*.015)-speed)*Math.min(1,dt*2.4);
    x+=speed*dt;
    const target=ground(x,true),slope=slopeAt(x);
    if(air){vy+=630*dt;y+=vy*dt;if(y>=target&&vy>=0){gradeLanding(now,slope,vy);air=false;vy=0;y=target;}}
    else y=target;
    const desired=air?clamp(vy/530,-.40,.36):clamp(Math.atan(slope),-.48,.48);
    angle+=(desired-angle)*Math.min(1,dt*11);
    if(feedbackUntil&&now>feedbackUntil){feedbackUntil=0;message('Riding. Time your jump on the ramp.');}
    updateHud();
  }
  function line(x1,y1,x2,y2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
  function bike(bx,by){
    ctx.save();ctx.translate(bx,by-12);ctx.rotate(angle);
    ctx.lineWidth=3;ctx.strokeStyle=colors.ink;ctx.lineCap='round';ctx.lineJoin='round';
    for(const wheel of [-23,23]){
      ctx.beginPath();ctx.arc(wheel,0,12,0,Math.PI*2);ctx.stroke();
      const turn=x/12,dx=8*Math.cos(turn),dy=8*Math.sin(turn);
      ctx.lineWidth=1.2;line(wheel-dx,-dy,wheel+dx,dy);ctx.lineWidth=3;
    }
    ctx.strokeStyle=colors.red;ctx.beginPath();ctx.moveTo(-23,0);ctx.lineTo(-8,-14);ctx.lineTo(9,-13);ctx.lineTo(23,0);ctx.lineTo(-3,2);ctx.closePath();ctx.stroke();
    ctx.strokeStyle=colors.ink;line(23,0,11,-21);
    line(9,-22,17,-23);line(-12,-14,-1,-14);line(-4,-9,1,7);
    ctx.strokeStyle=colors.red;ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(-4,-16);ctx.lineTo(0,-28);ctx.lineTo(9,-22);ctx.lineTo(16,-23);ctx.stroke();
    ctx.beginPath();ctx.moveTo(-4,-17);ctx.lineTo(6,-13);ctx.lineTo(1,0);ctx.stroke();
    ctx.fillStyle=colors.red;ctx.beginPath();ctx.arc(3,-35,6.5,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=colors.ink;ctx.lineWidth=1.4;line(7,-35,13,-34);ctx.restore();
  }
  function draw(){
    ctx.clearRect(0,0,W,H);ctx.fillStyle=colors.paper;ctx.fillRect(0,0,W,H);
    const camera=x-viewX;
    ctx.strokeStyle='#dbd5c6';ctx.lineWidth=1;
    for(let gx=-(camera*.5%48);gx<W;gx+=48)line(gx,40,gx,280);
    for(let gy=52;gy<290;gy+=38)line(0,gy,W,gy);
    ctx.fillStyle=colors.muted;ctx.font='700 15px monospace';ctx.fillText('SX / RHYTHM PRACTICE',16,25);
    ctx.beginPath();ctx.moveTo(0,ground(camera));
    for(let sx=4;sx<=W;sx+=4)ctx.lineTo(sx,ground(camera+sx));
    ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fillStyle=colors.dirt;ctx.fill();
    ctx.beginPath();ctx.moveTo(0,ground(camera));
    for(let sx=4;sx<=W;sx+=4)ctx.lineTo(sx,ground(camera+sx));
    ctx.strokeStyle=colors.ink;ctx.lineWidth=2;ctx.stroke();
    const m=Math.floor(camera/span);
    ctx.strokeStyle='#a29881';ctx.lineWidth=1;
    for(let cell=m;cell<=m+2;cell++){
      const sx=cell*span+626-camera;
      if(sx>-30&&sx<W){line(sx,282,sx,301);ctx.fillStyle=colors.muted;ctx.font='12px monospace';ctx.fillText('WHOOPS',sx+5,300);}
    }
    bike(viewX,y);
    if(mode!=='playing'){
      ctx.fillStyle='#f4f1e9e8';ctx.fillRect(0,70,W,66);
      ctx.fillStyle=colors.ink;ctx.textAlign='center';ctx.font='700 28px Arial,sans-serif';
      ctx.fillText(mode==='paused'?'Paused':'Ready to ride',W/2,110);ctx.textAlign='left';
    }
  }
  function loop(now){
    if(mode!=='playing')return;
    if(prev!==null)step(clamp((now-prev)/1000,0,.04),now);
    prev=now;draw();raf=requestAnimationFrame(loop);
  }
  start.addEventListener('click',()=>{
    if(mode==='playing')setMode('paused');
    else{setMode('playing');stage.focus({preventScroll:true});}
  });
  jumpButton.addEventListener('click',jump);
  restart.addEventListener('click',()=>{cancelAnimationFrame(raf);fresh();setMode('playing');stage.focus({preventScroll:true});});
  stage.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Space'){e.preventDefault();if(mode==='playing')jump();else setMode('playing');}
    if(e.key.toLowerCase()==='p'){e.preventDefault();setMode(mode==='playing'?'paused':'playing');}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')setMode('paused');});
  fresh();setMode('ready');
})();

/* Original one-button rhythm game. No network, ads, or tracking. */
(() => {
  'use strict';
  const get=id=>document.getElementById('ride-'+id);
  const canvas=get('canvas'),stage=get('stage');
  if(!canvas||!stage)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const start=get('start'),jumpButton=get('jump'),restart=get('reset');
  const status=get('status'),distanceEl=get('distance'),scoreEl=get('score'),bestEl=get('best'),gapEl=get('gap');
  const W=canvas.width,H=canvas.height,viewX=185,floor=264,span=820,finishX=4116;
  const motifs=[
    [[227,96,45],[350,98,51],[478,104,56]],
    [[224,102,50],[355,103,48],[491,114,57]],
    [[235,104,48],[373,98,54],[500,103,53]]
  ];
  const colors={ink:'#20221f',muted:'#706c60',red:'#a61923',paper:'#f4f1e9',dirt:'#e0d9c9'};
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  let mode='ready',raf=0,prev=null,x=66,y=0,vy=0,air=false,from=0,points=0,best=0;
  let angle=0,combo=0,speed=230,feedbackUntil=0,boost=0,winner='';
  const black={x:66,y:0,vy:0,angle:0,air:false,speed:235};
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
    mode=next;start.textContent=next==='playing'?'Pause':next==='paused'?'Resume':next==='finished'?'Race again':'Start racing';
    jumpButton.disabled=next!=='playing';restart.disabled=next==='ready';
    if(next==='playing'){prev=null;raf=requestAnimationFrame(loop);message('Race on. Time your jump on the ramp.');}
    else{cancelAnimationFrame(raf);message(next==='paused'?'Paused.':next==='finished'?`${winner} wins. Race again?`:'Ready to race.');draw();}
  }
  function fresh(){
    x=66;y=ground(x,true);vy=0;air=false;points=0;angle=0;combo=0;speed=230;feedbackUntil=0;boost=0;winner='';
    Object.assign(black,{x:66,y:ground(66,true),vy:0,angle:0,air:false,speed:235});
    updateHud();
  }
  function updateHud(){
    const d=Math.min(450,Math.max(0,Math.floor((x-66)/9)))+' m';
    const gap=Math.round((x-black.x)/9);
    const place=winner?`${winner} wins`:!gap?'Side by side':`${gap>0?'Red':'Black'} leads by ${Math.abs(gap)} m`;
    if(gapEl&&gapEl.textContent!==place)gapEl.textContent=place;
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
      boost=cleared>=3?52:cleared===2?36:20;
      message(cleared>=3?'Clean triple!':cleared===2?'Clean double!':'Clean landing!');
      if(points>best){best=points;try{localStorage.setItem('bpa-ride-best',String(best));}catch{}}
    }else{
      combo=0;
      if(slope<-.16&&impact>230){speed*=.69;message('Cased it. Jump a little later.');}
      else message('Landed. Aim for the next downslope.');
    }
    feedbackUntil=now+1750;
  }
  function stepBlack(dt){
    black.speed+=(Math.min(270,233+(black.x-66)*.012)+8*Math.sin(black.x/330)-black.speed)*Math.min(1,dt*2);
    black.x+=black.speed*dt;
    const target=ground(black.x,true),slope=slopeAt(black.x),{loc,config}=features(black.x);
    if(!black.air&&slope<-.20&&config.some(([a,w])=>loc>=a+w*.25&&loc<a+w*.31)){
      black.air=true;black.vy=-232-143*clamp(-slope,0,1.1);black.y=target-2;
    }
    if(black.air){
      black.vy+=630*dt;black.y+=black.vy*dt;
      if(black.y>=target&&black.vy>=0){black.vy=0;black.air=false;black.y=target;}
    }else black.y=target;
    const desired=black.air?clamp(black.vy/530,-.40,.36):clamp(Math.atan(slope),-.48,.48);
    black.angle+=(desired-black.angle)*Math.min(1,dt*11);
  }
  function step(dt,now){
    const oldX=x,oldBlackX=black.x;
    boost=Math.max(0,boost-dt*10);
    speed+=(Math.min(270,230+(x-66)*.012)+boost-speed)*Math.min(1,dt*2.4);
    x+=speed*dt;
    stepBlack(dt);
    const target=ground(x,true),slope=slopeAt(x);
    if(air){vy+=630*dt;y+=vy*dt;if(y>=target&&vy>=0){gradeLanding(now,slope,vy);air=false;vy=0;y=target;}}
    else y=target;
    const desired=air?clamp(vy/530,-.40,.36):clamp(Math.atan(slope),-.48,.48);
    angle+=(desired-angle)*Math.min(1,dt*11);
    if(feedbackUntil&&now>feedbackUntil){feedbackUntil=0;message('Riding. Time your jump on the ramp.');}
    if(x>=finishX||black.x>=finishX){
      const redCross=x>=finishX?(finishX-oldX)/(x-oldX):Infinity;
      const blackCross=black.x>=finishX?(finishX-oldBlackX)/(black.x-oldBlackX):Infinity;
      winner=redCross<=blackCross?'Red':'Black';
      updateHud();setMode('finished');return;
    }
    updateHud();
  }
  function line(x1,y1,x2,y2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
  // Same original modern bike and rider silhouette as the site masthead.
  const bikeParts=[["c",-21,-9.3,8.6,"#20221f",2.5,"#f4f1e9"],["c",22,-9.3,8.6,"#20221f",2.5,"#f4f1e9"],["c",-21,-9.3,5.8,"#76796f",0.95,"none"],["c",22,-9.3,5.8,"#76796f",0.95,"none"],["p","M-21-15v11m-5-8 10 5m-10 0 10-5m38-3v11m-5-8 10 5m-10 0 10-5","#76796f",0.7,"none"],["p","M-22-10l19-6 7 3-23 5z","none",0,"#55594e"],["p","M-16-20l11-1 13 2-4 8h-9l-3-5z","#20221f",1.3,"#686b60"],["p","M-3-15h4l3 2-2 3h-5l-2-2z","none",0,"#d2ccbc"],["p","M7-23l3 2 11 13m-10-15L24-9M9-23l1-5 5-2 3 1","#34372f",2,"none"],["p","M-27-23l18-3 14 1 5 4-7 3-13-1-7-2-9 1z","none",0,"accent"],["p","M-9-25l7-1 16 1-2 3-10 1-12-2z","none",0,"#20221f"],["p","M-13-23l13 2-4 5-10-1-6-4z","none",0,"#f4f1e9"],["p","M1-22l12-2 6 4-6 3-7 3-4-2 2-4z","none",0,"accent"],["p","M12-28l6 2 4 7-7-1z","none",0,"#f4f1e9"],["p","M14-27l4 1 3 5","accent",1.7,"none"],["p","M13-19l9-1 5 1 5 4-10-2-7 1z","none",0,"accent"],["p","M-6-23l-3-6 8-12 6 1 3 6-5 6-3 4z","none",0,"accent"],["p","M-7-28l10 2 1 4-4 7-5 2-3-2 4-5-1-2-5-2z","none",0,"#282b24"],["p","M-5-16l5-1 3 2-1 3-9 1-1-3z","none",0,"#40433a"],["p","M3-38l6 3 3 5 7 1-1 2-9-1-6-6z","none",0,"accent"],["p","M16-30l4 1 1 2-4 1-2-2z","none",0,"#20221f"],["p","M5-39l-1-5 3-5 6-1 5 2 2 4 6 1-1 2-4 1 1 3-4 2-6-4-4 1z","none",0,"accent"],["p","M13-45l7 1 3 2-4 2-6-3z","none",0,"#f4f1e9"],["p","M18-40l4 2-1 2-4-1","#20221f",1.25,"none"]];
  const bikePaths=bikeParts.map(p=>p[0]==='p'?new Path2D(p[1]):null);
  function bike(bx,by,tilt,accent,size=1.38){
    const paint=c=>c==='accent'?accent:c;
    ctx.save();ctx.translate(bx,by);ctx.rotate(tilt);ctx.scale(size,size);
    ctx.lineCap='round';ctx.lineJoin='round';
    bikeParts.forEach((p,i)=>{
      if(p[0]==='c'){
        ctx.beginPath();ctx.arc(p[1],p[2],p[3],0,Math.PI*2);
        if(p[6]!=='none'){ctx.fillStyle=paint(p[6]);ctx.fill();}
        if(p[4]!=='none'){ctx.strokeStyle=paint(p[4]);ctx.lineWidth=p[5];ctx.stroke();}
      }else{
        if(p[4]!=='none'){ctx.fillStyle=paint(p[4]);ctx.fill(bikePaths[i]);}
        if(p[2]!=='none'){ctx.strokeStyle=paint(p[2]);ctx.lineWidth=p[3];ctx.stroke(bikePaths[i]);}
      }
    });
    const turn=x/12, dx=4.6*Math.cos(turn), dy=4.6*Math.sin(turn);
    ctx.strokeStyle='#55594e';ctx.lineWidth=.85;
    for(const wheel of [-21,22])line(wheel-dx,-9.3-dy,wheel+dx,-9.3+dy);
    ctx.restore();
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
    const flag=finishX-camera;
    if(flag>=0&&flag<W){
      ctx.strokeStyle=colors.ink;ctx.lineWidth=2;line(flag,118,flag,ground(finishX));
      for(let row=0;row<3;row++)for(let col=0;col<5;col++){
        ctx.fillStyle=(row+col)%2===0?colors.ink:colors.paper;ctx.fillRect(flag+col*8,118+row*8,8,8);
      }
    }
    bike(black.x-camera,black.y-13,black.angle,colors.ink,1.22);
    bike(viewX,y,angle,colors.red);
    if(mode!=='playing'){
      ctx.fillStyle='#f4f1e9e8';ctx.fillRect(0,70,W,66);
      ctx.fillStyle=colors.ink;ctx.textAlign='center';ctx.font='700 28px Arial,sans-serif';
      ctx.fillText(mode==='paused'?'Paused':mode==='finished'?`${winner} wins`:'Red vs. Black',W/2,110);ctx.textAlign='left';
    }
  }
  function loop(now){
    if(mode!=='playing')return;
    if(prev!==null)step(clamp((now-prev)/1000,0,.04),now);
    prev=now;if(mode==='playing'){draw();raf=requestAnimationFrame(loop);}
  }
  start.addEventListener('click',()=>{
    if(mode==='playing')setMode('paused');
    else{if(mode==='finished')fresh();setMode('playing');stage.focus({preventScroll:true});}
  });
  jumpButton.addEventListener('click',jump);
  restart.addEventListener('click',()=>{cancelAnimationFrame(raf);fresh();setMode('playing');stage.focus({preventScroll:true});});
  stage.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Space'){e.preventDefault();if(mode==='playing')jump();else{if(mode==='finished')fresh();setMode('playing');}}
    if(e.key.toLowerCase()==='p'&&(mode==='playing'||mode==='paused')){e.preventDefault();setMode(mode==='playing'?'paused':'playing');}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')setMode('paused');});
  fresh();setMode('ready');
})();

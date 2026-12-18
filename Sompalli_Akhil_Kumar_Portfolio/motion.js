/* Automatic motion stays subtle. The drag offset is independent of the idle turn. */
(()=>{
  'use strict';
  const canvas=document.querySelector('#knot'),ctx=canvas.getContext('2d');
  const btn=document.querySelector('#toggle'),mql=matchMedia('(prefers-reduced-motion: reduce)');
  const detail=document.querySelector('dialog'),control=btn.parentElement;
  if(!ctx)return;
  let play=!mql.matches, visible=true, time=0, previous=0,raf=0;
  let pitch=0, yaw=0,hoverX=0,hoverY=0,tx=0,ty=0,drag=null;
  let worker,render,inFlight=false,dirty=true,startTime=0,maxSize=840,first=true;
  let slow=0,resolution=0;
  function showButton(){
    const label=play?'Pause animation':'Play animation';
    btn.setAttribute('aria-label',label);btn.title=label;
    btn.querySelector('use').setAttribute('href',play?'#pause':'#play');
  }
  function schedule(){
    if(raf||inFlight||!visible||detail.open||document.hidden||(!play&&!dirty))return;
    raf=requestAnimationFrame(frame);
  }
  function update(){dirty=true;schedule()}
  function display(size,buffer){
    if(canvas.width!==size){canvas.width=canvas.height=size}
    ctx.putImageData(new ImageData(new Uint8ClampedArray(buffer),size,size),0,0);
    if(first){
      canvas.classList.add('loaded');control.hidden=false;first=false;
    }
    const elapsed=performance.now()-startTime;
    if(elapsed>72&&maxSize>480&&++slow>=6){maxSize-=120;slow=0}
    inFlight=false;schedule();
  }
  function frame(now){
    raf=0;
    if(!visible||document.hidden||detail.open||inFlight||(!play&&!dirty))return;
    if(!dirty&&now-previous<32){schedule();return}
    const dt=previous?Math.max(0,Math.min(.085,(now-previous)/1000)):0;
    previous=now;
    if(play&&!drag){
      time+=dt;
      hoverX+=(tx-hoverX)*.17;hoverY+=(ty-hoverY)*.17;
    }
    const {sin}=Math;
    const pose=[4+time*.68,.1+.24*sin(.4*time)+pitch+hoverX,.24+.31*sin(.31*time)+yaw+hoverY,.43+.12*sin(.42*time)+.088*time,.995+.013*sin(.78*time)];
    const size=Math.min(maxSize,Math.max(480,Math.floor(canvas.clientWidth*Math.min(1.55,devicePixelRatio*1.32))));
    startTime=performance.now();dirty=false;inFlight=true;
    if(worker){worker.postMessage({pose,size});return}
    if(render){
      if(size!==resolution){resolution=size;render=globalThis.createSculpture(size)}
      display(size,render(...pose).buffer);
    }else{inFlight=false;dirty=true}
  }
  function fallback(){
    if(worker)worker.terminate();
    worker=null;inFlight=false;maxSize=640;
    const el=document.createElement('script');
    el.src='sculpture.js';
    el.onload=()=>{render=globalThis.createSculpture(maxSize);resolution=maxSize;update()};
    document.head.append(el);
  }
  btn.onclick=()=>{play=!play;previous=0;showButton();update()};
  mql.addEventListener('change',e=>{play=!e.matches;showButton();update()});
  function home(){yaw=pitch=hoverX=hoverY=tx=ty=time=0;update()}
  canvas.addEventListener('keydown',e=>{
    if(e.key==='Home')home();
    else if(e.key==='ArrowLeft')yaw-=.15;
    else if(e.key==='ArrowRight')yaw+=.15;
    else if(e.key==='ArrowUp')pitch+=.15;
    else if(e.key==='ArrowDown')pitch-=.15;
    else if(e.key===' ')btn.click();else return;
    e.preventDefault();update();
  });
  canvas.addEventListener('dblclick',home);
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,yaw,pitch,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(drag&&drag.id===e.pointerId){
      yaw=drag.yaw+(e.clientX-drag.x)*4.8/canvas.clientWidth;
      pitch=drag.pitch-(e.clientY-drag.y)*4.8/canvas.clientHeight;
      update();
    }else if(play&&e.pointerType==='mouse'){
      tx=(.5-e.offsetY/canvas.clientHeight)*.45;ty=(e.offsetX/canvas.clientWidth-.5)*.5;
    }
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;tx=ty=0;update()});
  canvas.addEventListener('pointerleave',()=>{tx=ty=0});
  document.addEventListener('visibilitychange',()=>{previous=0;schedule()});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;previous=0;schedule()}).observe(canvas);
  detail.addEventListener('close',schedule);
  addEventListener('resize',update);
  showButton();
  try{
    if(location.protocol==='file:')throw new Error('Use local renderer');
    worker=new Worker('renderer.js');
    worker.onmessage=e=>display(e.data.size,e.data.buffer);
    worker.onerror=e=>{e.preventDefault();fallback()};
    schedule();
  }catch{fallback()}
})();

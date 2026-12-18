'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const modal=$('#case'), nav=$('#nav'), cv=$('#cv'), resumeBtn=$('#resumeBtn'), menuBtn=$('#menuBtn');
const pages=all('main>section'), links=all('#nav>a,.desktop a'), mast=$('#masthead');
function activeSection(){
  let current=pages[0];
  for(const el of pages)if(el.getBoundingClientRect().top-(el.id==='about'?$('.dome').offsetHeight:0)<Math.min(innerHeight*.4,280))current=el;
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)current=pages[pages.length-1];
  mast.classList.toggle('scrolled',scrollY>16);
  links.forEach(a=>{
    if(a.hash==='#'+current.id||(current.id==='background'&&a.hash==='#about'&&a.closest('.desktop')))a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  })
}
activeSection();
addEventListener('scroll',activeSection,{passive:true});
addEventListener('resize',activeSection);
function menus(which){
  const r=which==='resume',m=which==='menu';
  cv.hidden=!r;
  menuBtn.setAttribute('aria-expanded',m);
  resumeBtn.setAttribute('aria-expanded',r);
  menuBtn.querySelector('use').setAttribute('href',m?'#close':'#menu');
  nav.classList.toggle('open',m);mast.classList.toggle('open',m||r);
}
resumeBtn.onclick=()=>menus(cv.hidden?'resume':'');
menuBtn.onclick=()=>menus(nav.classList.contains('open')?'':'menu');
addEventListener('click',e=>{if(!e.target.closest('#menuBtn,#resumeBtn'))menus('')});
addEventListener('focusin',e=>{if(!e.target.closest('header')||(nav.classList.contains('open')&&!e.target.closest('#nav,#menuBtn'))||(!cv.hidden&&!e.target.closest('.resumes')))menus('')});
addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(!cv.hidden)resumeBtn.focus();
  if(nav.classList.contains('open'))menuBtn.focus();
  menus('');
});
matchMedia('(max-width:740px)').addEventListener('change',()=>menus(''));
for(const btn of all('.filters button')){
  btn.onclick=()=>{
    all('.filters button').forEach(b=>b.setAttribute('aria-pressed',b===btn));
    const type=btn.dataset.type;
    all('article').forEach(a=>{a.hidden=type!=='all'&&!a.dataset.types.split(' ').includes(type)});
  }
}
let reset;
$('#copyBtn').onclick=async()=>{
  const text=$('.email a').textContent;
  let copied=false;
  try{await navigator.clipboard.writeText(text);copied=true}
  catch{
    const input=document.createElement('textarea');input.value=text;
    document.body.appendChild(input);input.select();
    try{copied=document.execCommand('copy')}catch{}
    input.remove();
  }
  clearTimeout(reset);
  $('#status').textContent=copied?'Email copied':'Select and copy the email address';
  if(!copied){
    const selection=window.getSelection();
    selection.selectAllChildren($('.email a'));
  }
  reset=setTimeout(()=>$('#status').textContent='',2900);
};
const select=(label,choices)=>`<div class="options" role="group" aria-label="${label}">${choices.map((s,i)=>`<button aria-pressed="${i===0}">${s}</button>`).join('')}</div>`;
const range=(id,name,min,max,step,value)=>`<div class="output"><label for="${id}">${name}</label><output id="${id}Out" for="${id}"></output></div><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">`;
function options(change){
  const btns=all('.options button');
  btns.forEach((btn,i)=>btn.onclick=()=>{btns.forEach(b=>b.setAttribute('aria-pressed',b===btn));change(i)});
  change(0);
}
const projects={
 vision:{
   intro:'A model can earn a high score by predicting an empty mask on clean surfaces. To check whether it actually found defects, I measured missed defects and false alarms separately across 1,709 validation images.',
   method:'I trained four U-Net variants on 9,684 images and combined their predictions. Tuning the probability threshold and minimum mask area for each class raised the composite validation score from 0.7560 to 0.7670. I used this same split for tuning, so the score still needs independent testing.',
   demo:`<h3>Compare defect classes</h3><small>Validation results · Scale from 0% to 25%</small>${select("Defect class",['A','B','C','D'])}
     <div class="output">Miss rate <em></em></div><div class="meter"><i></i></div>
     <div class="output">False alarm rate <em></em></div><div class="meter"><i></i></div>`,
   link:['file','Read the case study','assets/SurfaceGuard_Validation_Case_Study.pdf'],
   start(){
     const results=[[24.1,5.3,39,162],[22.9,2.2,11,48],[5.2,13.7,32,615],[3.1,4.1,8,256]];
     options(i=>{
       const [miss,alarm,count,total]=results[i];
       [miss,alarm].forEach((n,j)=>{
         all('.output em')[j].textContent=n.toFixed(1)+'%';
         all('.meter i')[j].style.width=(n*4)+'%';
       });
       $('.result').textContent=`The ensemble missed ${count} of ${total} images with a class ${'ABCD'[i]} defect. It flagged ${alarm}% of images without this defect.`.trim();
     });
   }
 },
 trek:{
   intro:'A trekker needs a seat, an administrator needs to approve departures and staff need to know who has checked in. I gave each group its own dashboard and enforced access rules in the Flask API.',
   method:'I separated the JavaScript interface from the API in the second release, used JWTs to verify roles and moved reminders, monthly reports and CSV exports to Celery and Redis.',
   demo:`<h3>Try the booking rule</h3><small>Illustrative departure · 12 places in total</small>
     ${range('taken','Places already booked',0,12,1,9)}
     ${range('need','Group size',1,12,1,3)}`,
   link:['github','View code on GitHub','https://github.com/23f2004730/trekking_management_application'],
   start(){
     function check(){
       const used=+$('#taken').value,group=+$('#need').value,left=12-used;
       $('#takenOut').value=used;$('#needOut').value=group;
       $('.result').textContent=left>=group?`Booking accepted. ${left-group} of 12 places would remain.`:left===0?'Booking declined. This departure is full.':`Booking declined. Only ${left} of 12 places available.`;
     }
     all('.demo input').forEach(el=>el.oninput=check);check();
   }
 },
 warehouse:{
   intro:'Sales, product and customer records came from separate ERP and CRM systems. I built a SQL Server warehouse that keeps a copy of the source data and gives analysts a consistent way to report revenue.',
   method:'The final star schema links each sale to a customer and a product. SQL views handle the joins once, so separate reports use the same totals.',
   demo:`<h3>Follow a sale through the warehouse</h3><small>Illustrative records for one customer</small>${select('Warehouse layer',['Bronze','Silver','Gold'])}<p id="row"></p>`,
   link:['github','View code on GitHub','https://github.com/SompalliAkhilkumar/sql_data_warehousing_project'],
   start(){
     const rows=[
       ['Raw customer IDs', '“ C-104 ” and “C-104”','Keep both original sale records, worth ₹1,200 and ₹800. The first customer ID has extra spaces.'],
       ['Clean customer IDs','C-104 and C-104','Trim surrounding spaces, check for missing values and match both sales to the same customer.'],
       ['Revenue by customer','C-104 · ₹2,000','Join both sales to the customer dimension and sum the two amounts. The report now shows one total for C-104.']
     ];
     options(i=>{const [label,record,description]=rows[i];$('#row').innerHTML=`${label}<br><strong>${record}</strong>`;$('.result').textContent=description});
   }
 },
 equipment:{
   intro:'Two machines can be the same age and have very different workloads. I cleaned 138,000 equipment sales records and calculated each machine’s age at sale and average hours of use per year.',
   method:'I found that the categorical encoder had seen validation records. I refitted it on the training data alone before comparing predictions from LightGBM, XGBoost and CatBoost and combining them in an ensemble.',
   demo:`<h3>Compare machine usage</h3><small>Example calculation using illustrative inputs</small>${range('age','Machine age in years',1,25,1,8)}${range('hours','Total operating hours',0,30000,250,12000)}`,
   start(){
     function calculate(){
       const age=+$('#age').value,hours=+$('#hours').value;
       $('#ageOut').value=age;$('#hoursOut').value=hours.toLocaleString('en-IN');
       const annual=(hours/age).toLocaleString('en-IN',{maximumFractionDigits:1});
       $('.result').innerHTML=`<strong>${annual} hours per year</strong><br>The model uses this average to compare machines of different ages.`;
     }
     all('.demo input').forEach(el=>el.oninput=calculate);calculate();
   }
 }
};
for(const btn of all('[data-project]')){
  btn.onclick=()=>{
    const p=projects[btn.dataset.project];
    $('#projectTitle').textContent=btn.textContent.trim();
    $('#details').innerHTML=`<p>${p.intro}</p><p>${p.method}</p><div class="demo">${p.demo}<p class="result" aria-live="polite"></p></div>${p.link?`<a class="btn primary" href="${p.link[2]}" target="_blank" rel="noopener"><svg><use href="#${p.link[0]}"/></svg>${p.link[1]}</a>`:''}`;
    p.start();modal.showModal();modal.scrollTop=0;
  }
}
$('#dismiss').onclick=()=>modal.close();
modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const box=modal.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close();
});
const allowTilt=matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)');
for(const card of all('article')){
  const art=card.querySelector('.art');
  card.addEventListener('pointermove',event=>{
    if(!allowTilt.matches)return;
    const rect=card.getBoundingClientRect();
    const x=(event.clientX-rect.left)/rect.width-.5, y=(event.clientY-rect.top)/rect.height-.5;
    art.style.setProperty('--rx',(-y*8).toFixed(2)+'deg');
    art.style.setProperty('--ry',(x*9).toFixed(2)+'deg');
  });
}
menuBtn.addEventListener('keydown',event=>{
  if(event.key==='Tab'&&!event.shiftKey&&nav.classList.contains('open')){
    event.preventDefault();links[0].focus();
  }
});
/* Motion follows the pointer and the visitor's motion settings. */
(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),bot=$('#bot'),wrapper=$('.mascot');
  const ctx=bot.getContext('2d'),draw=robotEngine(bot.width),hero=$('.hero'),face=$('.face');
  const belt=$('.belt'),toggle=$('#beltBtn');
  let moving=!reduced.matches,shown=true,clock=1.8,x=-.18,y=.08,px=x,py=y,wave=0,last=0,raf=0;
  const refresh=()=>{if(!raf&&shown&&!document.hidden)raf=requestAnimationFrame(frame)};
  function frame(now){
    raf=0;
    if(!shown||document.hidden||scrollY>innerHeight*1.18)return;
    const dt=Math.min(.07,(now-last)/1000);
    if(dt<.04){refresh();return}
    last=now;
    if(!reduced.matches)clock+=dt;
    px+=(x-px)*.18;py+=(y-py)*.18;
    wave=Math.max(0,wave-dt*1.22);
    const nod=Math.sin(wave*2*Math.PI)*Math.sin(wave*Math.PI);
    const pixels=draw(clock,px,py,nod);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),bot.width,bot.height),0,0);
    bot.classList.add('loaded');
    if(!reduced.matches||wave>0)refresh();
  }
  function beltState(){
    toggle.setAttribute('aria-label',moving?'Pause skills':'Play skills');
    toggle.querySelector('use').setAttribute('href',moving?'#pause':'#play');
    belt.style.animationPlayState=moving?'running':'paused';
  }
  toggle.onclick=()=>{moving=!moving;beltState()};
  wrapper.addEventListener('click',()=>{wave=1;refresh()});
  new IntersectionObserver(([e])=>{shown=e.isIntersecting;refresh()}).observe(wrapper);
  document.addEventListener('visibilitychange',refresh);
  reduced.addEventListener('change',()=>{moving=!reduced.matches;beltState();refresh();read()});
  document.addEventListener('pointermove',e=>{
    if(reduced.matches||e.pointerType==='touch')return;
    x=2*e.clientX/innerWidth-1;y=1-2*e.clientY/innerHeight;
    if(shown){
      hero.style.setProperty('--mx',x*8+'px');
      hero.style.setProperty('--my',-y*6+'px');
    }
    face.style.setProperty('--ex',x*65+'%');face.style.setProperty('--ey',-y*70+'%');
  },{passive:true});
  const bio=$('.bio p'),words=bio.textContent.split(' ').map(word=>{
    const s=document.createElement('span');s.textContent=word+' ';return s;
  });
  bio.replaceChildren(...words);
  function read(){
    if(scrollY<=innerHeight*1.18)refresh();
    const box=bio.getBoundingClientRect();
    const reveal=Math.min(1.06,(innerHeight*.89-box.top)/(box.height+innerHeight*.12));
    words.forEach((el,i)=>el.style.opacity=reduced.matches?1:Math.max(.39,Math.min(1,(reveal*words.length-i)*.64+.39)));
  }
  addEventListener('scroll',read,{passive:true});addEventListener('resize',read);
  beltState();read();refresh();
})();

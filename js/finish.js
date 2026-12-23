(() => {
 const menu=document.querySelector('.locale');
 const summary=menu.querySelector('summary');
 const controls=document.querySelectorAll('.menu-toggle,.sub-toggle');
 const close=()=>{menu.open=false;};
 document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))close();});
 document.addEventListener('focusin',e=>{if(!menu.contains(e.target))close();});
 menu.addEventListener('toggle',()=>{
   if(menu.open) controls.forEach(b=>{if(b.getAttribute('aria-expanded')==='true')b.click();});
 });
 menu.addEventListener('keydown',e=>{
   if(e.key==='Escape' && menu.open){ e.stopPropagation(); close(); summary.focus(); }
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     e.preventDefault();
     if(e.target!==summary){summary.focus();return;}
     menu.open=true;menu.querySelector('a').focus();
   }
 });
 const example=document.querySelector('.spin-example');
 if(!example)return;
 const q=s=>example.querySelector(s);
 const slider=q('input'), button=q('.spin-switch button'), canvas=q('canvas'),ctx=canvas.getContext('2d');
 const en=document.documentElement.lang==='en';
 const sprites=new Map();
 let frame=23;
 function render(){
    const angle=Number(slider.value);
    frame=Math.max(0,Math.min(47,Math.round((angle+45)*47/90)));
    example.style.setProperty('--tilt',angle+'deg');
    q('output').value=(angle>0?'+':'')+angle+'°';
    const key=Math.floor(frame/8);
    const draw=()=>{
      if(Math.floor(frame/8)!==key)return;
      ctx.clearRect(0,0,640,416);
      ctx.drawImage(sprites.get(key),frame%4*640,Math.floor(frame%8/4)*416,640,416,0,0,640,416);
    };
    if(!sprites.has(key)){
      const sprite=new Image();
      sprites.set(key,sprite);
      sprite.onload=draw;
      sprite.src=example.dataset.root+'motion-'+key+'.webp';
    }else if(sprites.get(key).naturalWidth)draw();
 }
 button.onclick=()=>{
   const active=example.classList.toggle('pressed');
   button.setAttribute('aria-pressed',active);
   button.textContent=active?(en?'Release':'펴기'):(en?'Squeeze':'쥐기');
 };
 const space=q('.spin-space'), depth=q('#spin-z'), coords=q('.spin-coords');
 let x=0,y=0;
 function move(a,b){
   const constrain=n=>Math.min(100,Math.max(-100,Math.round(n)));
   x=constrain(a);y=constrain(b);
   const left=50+x*.28,top=50-y*.23,z=+depth.value;
   space.style.setProperty('--left',left+'%');space.style.setProperty('--top',top+'%');
   space.style.setProperty('--scale',1+z*.002);
   q('.spin-lines line').setAttribute('x2',left);q('.spin-lines line').setAttribute('y2',top);
   coords.textContent='X '+x+'   Y '+y;
   q('output[for="spin-z"]').value=z===0?'0':(z>0?'+':'')+z;
   depth.setAttribute('aria-valuetext',z===0?(en?'Center':'중심'):(z>0?(en?'Closer ':'가까이 '):(en?'Farther ':'멀리 '))+Math.abs(z));
 }
 function point(e){
   const r=space.getBoundingClientRect();
   move(((e.clientX-r.left)/r.width-.5)*100/.28,(.5-(e.clientY-r.top)/r.height)*100/.23);
 }
 space.onpointerdown=e=>{if(e.isPrimary){space.setPointerCapture(e.pointerId);point(e)}};
 space.onpointermove=e=>{if(space.hasPointerCapture(e.pointerId))point(e)};
 space.onkeydown=e=>{
   const pair={ArrowUp:[0,10],ArrowDown:[0,-10],ArrowLeft:[-10,0],ArrowRight:[10,0]}[e.key];
   if(pair){e.preventDefault();move(x+pair[0],y+pair[1])}
 };
 q('.spin-reset').onclick=()=>{
   slider.value=depth.value=0;move(0,0);render();
   if(example.classList.contains('pressed'))button.click()
 };
 function compare(lift){
   const target=lift?75:35;
   const again=lift?y===target && x===0 && +slider.value===0:+slider.value===target && x===0 && y===0;
   const from=space.querySelector('.spin-frame');
   from.getAnimations().forEach(a=>a.cancel());
   const before=from.getBoundingClientRect();
   depth.value=0;
   slider.value=lift||again?0:target;
   move(0,lift&&!again?target:0);render();
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const after=from.getBoundingClientRect();
     from.animate([{translate:(before.left-after.left)+'px '+(before.top-after.top)+'px'},{translate:'0 0'}],{duration:450,easing:'ease-in-out'});
   }
 }
 q('[data-lift]').onclick=()=>compare(true);
 q('[data-turn]').onclick=()=>compare(false);
 depth.oninput=()=>move(x,y);move(0,0);
 slider.oninput=render;
 render();
})();


// Keep native playback available without script. Put the toolbar below the picture
// so neither a call nor a grip state is hidden by the browser's playback overlay.
(()=>{
 const en=document.documentElement.lang==='en';
 const L=(k,e)=>en?e:k;
 const icons={
  play:'M7 5 L19 12 L7 19Z',pause:'M8 5V19 M16 5V19',
  sound:'M4 9H8L13 5V19L8 15H4Z M16 9Q19 12 16 15 M19 6Q25 12 19 18',
  quiet:'M4 9H8L13 5V19L8 15H4Z M17 10L21 14M21 10L17 14',
  wide:'M4 9V4H9 M15 4H20V9 M20 15V20H15 M9 20H4V15'
 };
 function icon(button,key,label){
  if(button.dataset.icon===key)return;
  button.setAttribute('aria-label',label);
  button.title=label;button.dataset.icon=key;
  button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[key]+'"/></svg>';
 }
 for(const box of document.querySelectorAll('.motion-player,.concept-screen[data-concept-film]')){
  const videos=[...box.querySelectorAll('video')];
  const visible=()=>videos.find(v=>!v.hidden);
  const controls=document.createElement('div');
  controls.className='deck-bar';
  box.after(controls);
  function make(tag){
   const e=document.createElement(tag);
   controls.append(e);
   if(tag==='button')e.type='button';
   return e;
  }
  const play=make('button'),slider=make('input'),clock=make('span'),sound=make('button'),wide=make('button');
  slider.type='range';slider.min='0';slider.step='.05';
  slider.setAttribute('aria-label',L('재생 위치','Playback position'));
  const stamp=x=>'0:'+String(Math.floor(x)).padStart(2,'0');
  function refresh(){
   const v=visible();
   if(!v)return;
   icon(play,v.paused?'play':'pause',v.paused?L('재생','Play'):L('일시 정지','Pause'));
   icon(sound,v.muted?'quiet':'sound',v.muted?L('소리 켜기','Unmute'):L('소리 끄기','Mute'));
   const end=Number.isFinite(v.duration)?v.duration:v.querySelector('track')?24:20;
   slider.max=end;slider.value=v.currentTime;if(v.paused&&v.currentTime>0){const start=box.querySelector('.motion-start');if(start&&!v.ended)start.hidden=true;}
   const value=stamp(v.currentTime)+' / '+stamp(end);
   clock.textContent=value;
   slider.setAttribute('aria-valuetext',value);
   slider.style.setProperty('--pct',v.currentTime*100/end+'%');
  }
  const toggle=()=>{const v=visible();if(v.paused)v.play().catch(()=>{v.controls=true;});else v.pause();};
  play.onclick=toggle;
  slider.oninput=()=>{const v=visible();v.currentTime=Number(slider.value);refresh();};
  sound.onclick=()=>{const v=visible();v.muted=!v.muted;refresh();};
  icon(wide,'wide',L('전체 화면','Fullscreen'));
  wide.onclick=()=>{
   const v=visible();
   if(v.requestFullscreen){v.controls=true;v.requestFullscreen().catch(()=>v.controls=false);}
   else if(v.webkitEnterFullscreen)v.webkitEnterFullscreen();
  };
  if(!document.fullscreenEnabled&&!videos[0].webkitEnterFullscreen)wide.hidden=true;
  const observer=new MutationObserver(refresh);
  for(const video of videos){
    video.controls=false;
    video.addEventListener('click',toggle);
    video.addEventListener('fullscreenchange',()=>{video.controls=document.fullscreenElement===video;});
    for(const event of ['play','pause','volumechange','durationchange','timeupdate','seeked']) video.addEventListener(event,refresh);
    observer.observe(video,{attributes:true,attributeFilter:['hidden']});
    video.addEventListener('error',()=>{video.controls=true;});
  }
  refresh();
 }
})();

(() => {
  const group=document.getElementById('nav-product');
  if(!group)return;
  const overview=group.querySelector('a[href$="rehaptic.html"]');
  const activities=group.querySelector('a[href$="#lineup"]');
  if(overview?.hasAttribute('aria-current') && activities){
    const update=()=>{
      const section=['#lineup','#planned-activities'].includes(location.hash);
      (section?overview:activities).removeAttribute('aria-current');
      (section?activities:overview).setAttribute('aria-current',section?'location':'page');
    };
    window.addEventListener('hashchange',update);
    update();
  }
  const toggle=document.querySelector('.menu-toggle');
  matchMedia('(min-width:901px)').addEventListener('change',()=>{
    if(toggle.getAttribute('aria-expanded')==='true')toggle.click();
  });
})();

(() => {
  const root=document.querySelector('.motion-console');
  if(!root)return;
  const el=selector=>root.querySelector(selector);
  const en=document.documentElement.lang.startsWith('en');
  const board=el('.mc-board'), lift=el('[data-lift]'), turn=el('[data-turn]'), press=el('[data-press]');
  const angle=el('#angle'),z=el('#spin-z'),depth=el('#lever-depth');
  let x=0,y=0,drag=null;
  const clamp=n=>Math.max(-100,Math.min(100,Math.round(n)));
  const signed=n=>(n>0?'+':'')+n;
  function render(){
    const tilt=+angle.value, zoom=+z.value, level=+depth.value;
    const a=50+x*.29,b=50-y*.224;
    board.style.setProperty('--gx',a+'%');
    board.style.setProperty('--gy',b+'%');
    board.style.setProperty('--gz',1+zoom*.0016);
    board.style.setProperty('--rot',tilt+'deg');
    board.style.setProperty('--push',level/100);
    el('.mc-grid line').setAttribute('x2',a);
    el('.mc-grid line').setAttribute('y2',b);
    el('.mc-position').textContent='X '+signed(x)+'   Y '+signed(y);
    el('.mc-state b').textContent=level===0?(en?'Released':'펼침'):(en?'Pressed':'눌림');
    board.classList.toggle('engaged',level>0);
    for(const [input,reading] of [[angle,signed(tilt)+'°'],[z,signed(zoom)],[depth,level+'%']]){
      el('output[for="'+input.id+'"]').value=reading;
      input.setAttribute('aria-valuetext',reading);
    }
    lift.setAttribute('aria-pressed',y===80);
    turn.setAttribute('aria-pressed',tilt===35);
    press.setAttribute('aria-pressed',level>0);
    press.textContent=level>0?(en?'Release':'펴기'):(en?'Squeeze':'쥐기');
  }
  function preset(fn){
    board.classList.add('preset');
    fn();
    render();
  }
  lift.onclick=()=>preset(()=>{y=y===80?0:80;});
  turn.onclick=()=>preset(()=>{angle.value=+angle.value===35?0:35;});
  press.onclick=()=>preset(()=>{depth.value=+depth.value?0:100;});
  el('[data-home]').onclick=()=>preset(()=>{x=y=0;angle.value=z.value=depth.value=0;});
  function manual(){board.classList.remove('preset');render();}
  for(const input of [angle,z,depth])input.oninput=manual;
  board.onkeydown=e=>{
    const d={ArrowUp:[0,10],ArrowDown:[0,-10],ArrowLeft:[-10,0],ArrowRight:[10,0]}[e.key];
    if(!d)return;
    e.preventDefault();
    x=clamp(x+d[0]);y=clamp(y+d[1]);manual();
  };
  board.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    board.setPointerCapture(e.pointerId);
    const r=board.getBoundingClientRect();
    const onGrip=e.target.closest('.mc-object');
    if(!onGrip){
      x=clamp(((e.clientX-r.left)/r.width-.5)*100/.29);
      y=clamp((.5-(e.clientY-r.top)/r.height)*100/.224);
    }
    drag={id:e.pointerId,x,y,left:e.clientX,top:e.clientY,r};
    manual();
  };
  board.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    x=clamp(drag.x+(e.clientX-drag.left)*100/(drag.r.width*.29));
    y=clamp(drag.y-(e.clientY-drag.top)*100/(drag.r.height*.224));
    manual();
  };
  board.onlostpointercapture=board.onpointercancel=board.onpointerup=()=>{drag=null;};
  render();
})();

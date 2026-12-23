(() => {
  const demo=document.querySelector('.signal-demo');
  if (demo) setupInput(demo);
  const root = document.querySelector('.motion-lab');
  if (!root) return;
  const en = document.documentElement.lang.startsWith('en');
  const L = (ko,eng) => en ? eng : ko;
  const one = s => root.querySelector(s);
  const videos = [...root.querySelectorAll('video')];
  const tabs = [...root.querySelectorAll('[data-gyro]')];
  const start = one('.motion-start');
  const sound = one('.motion-sound');
  const cues = en ? [1.906,5.239,8.140,10.907,13.619,17.528,20.311,22.864]
                  : [1.603,4.803,8.317,11.580,13.894,17.377,20.639,22.800];
  const destinations = [[0,0],[0,-1],[1,0],[-1,1],[0,0],[-1,0],[1,-1],[-1,-1]];
  const cache = new Map();
  const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t));
  let selected = 0, frameId;
  const coverTime = [en ? 11.49 : 12.14, 6.9375];
  // Follow the same cue and contact times as the films. No live sensor readings.
  function pose(t,side) {
    if (!selected) {
      let y = 0;
      cues.forEach((end,i) => {
        const dt = t-end-.14;
        y += destinations[i][side]*ease(dt/.38)*(1-ease((dt-.69)/.23));
      });
      return [y,Math.abs(y)<.04 ? 'idle' : y>0 ? 'up' : 'down'];
    }
    let swing,press;
    if (t<5) {
      const p=t-2.5*side;
      swing=.30*ease(p/.38)*(1-ease((p-1.9)/.5));
      press=ease((p-.57)/.26)*(1-ease((p-1.6)/.22));
    } else {
      const dt=t-(6.875+side*2.5+5*Math.max(0,Math.min(2,Math.round((t-6.875-side*2.5)/5))));
      const track=.46*ease((dt+1.65)/.68)*(1-ease((dt+.68)/.32));
      swing=track+ease((dt+.65)/.70)*(1-ease((dt-.12)/.63));
      press=ease((dt+.34)/.25)*(1-ease((dt-.52)/.21));
    }
    return [swing,press>.2?'hold':swing>.04?'swing':'free'];
  }
  const labels = {
    up:L('올리기','Raise'), down:L('내리기','Lower'), idle:L('정면','Forward'),
    hold:L('쥐기','Squeeze'), swing:L('이동','Move'), free:L('펴기','Release')
  };
  const drawHands = [...root.querySelectorAll('.motion-pad')].map((pad,side) => {
    const canvas=pad.querySelector('canvas'), ctx=canvas.getContext('2d');
    const fallback=pad.querySelector('img'), state=pad.querySelector('strong');
    let last=-1;
    return t => {
      const [y,act]=pose(t,side);
      if (pad.dataset.act!==act) {
        pad.dataset.act=act;
        state.textContent=labels[act];
      }
      const n=Math.max(0,Math.min(47,Math.round(23+24*y)));
      if (last===n) return;
      last=n;
      pad.style.setProperty('--move',(-y*14)+'%');
      pad.style.setProperty('--sweep',(selected?y*(side?-10:10):0)+'%');
      const k=Math.floor(n/8);
      if (!cache.has(k)) {
        const img=new Image();
        img.src=root.dataset.motionRoot+'motion-'+k+'.webp';
        cache.set(k,img);
      }
      const sprite=cache.get(k);
      const paint=() => {
        if (last!==n || !sprite.naturalWidth) return;
        ctx.clearRect(0,0,640,416);
        ctx.drawImage(sprite,n%4*640,Math.floor(n%8/4)*416,640,416,0,0,640,416);
        canvas.hidden=false;
        fallback.hidden=true;
      };
      if (sprite.complete) paint();
      else sprite.addEventListener('load',paint,{once:true});
    };
  });
  function draw() {
    cancelAnimationFrame(frameId);
    const v=videos[selected];
    const time = v.paused && !v.played.length && !v.currentTime ? coverTime[selected] : v.currentTime;
    drawHands.forEach(hand=>hand(time));
    if (!v.paused && !v.ended) frameId=requestAnimationFrame(draw);
  }
  function play() {
    const v=videos[selected];
    v.muted=false;
    v.play().catch(()=>{ if (v===videos[selected] && v.paused) start.hidden=false; });
  }
  start.onclick=play;
  sound.onclick=() => { videos[selected].currentTime=0; play(); };
  tabs.forEach((btn,i)=>btn.onclick=()=>{
    if (i===selected) { if (videos[i].paused) play(); return; }
    const old=videos[selected];
    const running=!old.paused;
    old.pause();
    old.hidden=true;
    selected=i;
    const current=videos[i];
    current.hidden=false;
    if (current.currentTime) current.currentTime=0;
    tabs.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
    start.hidden=false;
    one('.motion-caption p').textContent=i ?
      L('쥐는 순간 빛이 켜집니다. 팔을 휘둘러 블록을 가르고, 손을 펴면 빛이 꺼집니다.','Squeeze to light the blade. Swing through the block and release to turn the light off.') :
      L('구호가 끝나면 깃발을 올리거나 내리고, 다시 정면으로 돌아옵니다.','Follow the spoken call, then return both flags to the starting position.');
    sound.textContent=i?L('다시 듣기','Replay'):L('구호 듣기','Hear calls');
    draw();
    if (running) { current.muted=old.muted; current.play().catch(()=>{}); }
  });
  videos.forEach((v,i)=>{
    v.addEventListener('play',()=>{if(i===selected){ start.hidden=true; draw(); }});
    v.addEventListener('ended',()=>{ if(i===selected) start.hidden=false; });
    ['pause','seeked','timeupdate'].forEach(ev=>v.addEventListener(ev,()=>{ if(i===selected) draw(); }));
  });
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) videos[selected].pause();
    else draw();
  }).observe(one('.motion-player'));
})();

function setupInput(demo) {
  const q=s=>demo.querySelector(s);
  const input=q('input'), toggle=q('.signal-toggle'), film=q('canvas'), ctx=film.getContext('2d');
  const node=q('.signal-dot'), wire=q('.wire'), length=wire.getTotalLength();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const en=document.documentElement.lang.startsWith('en');
  const frames=[0,1].map(i=>{
    const img=new Image();
    img.onload=()=>paint(+input.value);
    img.src=demo.dataset.art+'signal-'+i+'.webp';
    return img;
  });
  let raf, running=false, shown=false, began=0, phase=0, last=-1;
  function paint(amount) {
    const value=amount/100, n=Math.round(value*23), sprite=frames[Math.floor(n/12)];
    if (sprite.naturalWidth && last!==n) {
      ctx.clearRect(0,0,800,560);
      ctx.drawImage(sprite,n%4*800,Math.floor(n%12/4)*560,800,560,0,0,800,560);
      last=n; film.hidden=false; q('img').hidden=true;
    }
    const x=245+21*value,y=133+32*value;
    demo.style.setProperty('--pin-x',x/8+'%');
    demo.style.setProperty('--pin-y',y/8+'cqw');
    q('.signal-drag output').value=amount+'%';
    q('.lever-mark').setAttribute('transform','translate('+x+' '+y+')');
    q('.lever-line').setAttribute('d','M120 70 H192 L'+x+' '+y);
    q('.water').setAttribute('transform','translate(0 '+(356-176*value)+')');
    q('.signal-arc').setAttribute('stroke-dashoffset',100-amount);
    wire.style.opacity=.12+.88*value;
    const dot=wire.getPointAtLength(length*((phase%1350)/1350));
    node.setAttribute('cx',dot.x);node.setAttribute('cy',dot.y);
    node.style.opacity=running?value:0;
    q('.signal-number').textContent=amount+'%';
    input.value=amount; input.setAttribute('aria-valuetext',amount+'%');
    input.style.setProperty('--level',amount+'%');
  }
  function animate(now) {
    if (!running || !shown) return;
    phase=(now-began)%7200;
    const t=phase/7200;
    const ease=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)));
    const pos=42*ease(t/.19)+46*ease((t-.28)/.20)-88*ease((t-.63)/.31);
    paint(Math.round(pos));
    raf=requestAnimationFrame(animate);
  }
  function update() {
    cancelAnimationFrame(raf);
    toggle.classList.toggle('playing',running);
    toggle.setAttribute('aria-label',running?(en?'Pause':'일시 정지'):(en?'Play':'재생'));
    if(running && shown) {began=performance.now()-phase;raf=requestAnimationFrame(animate);}
    else node.style.opacity=0;
  }
  input.oninput=()=>{running=false;update();paint(+input.value);};
  toggle.onclick=()=>{running=!running;update();};
  const lever=q('.lever-touch');
  let hold=0,started=0;
  function release(){
    if(!started)return;
    started=0;cancelAnimationFrame(hold);
    lever.classList.remove('holding');
  }
  function press(){
    if(started)return;
    running=false;update();
    started=performance.now();
    lever.classList.add('holding');
    const from=+input.value>=95?0:+input.value;
    function deepen(){
      const amount=Math.min(100,from+25+Math.round((performance.now()-started)/12));
      paint(amount);
      if(amount<100)hold=requestAnimationFrame(deepen);
    }
    deepen();
  }
  lever.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    lever.setPointerCapture(e.pointerId);press();
  };
  lever.onpointerup=lever.onlostpointercapture=lever.onpointercancel=lever.onblur=release;
  lever.onclick=e=>{if(e.detail===0&&!started){press();release()}};
  lever.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)press()}};
  lever.onkeyup=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();release()}};
  const movie=document.querySelector('#how-it-works video');
  const jump=document.querySelector('.mechanism-jump');
  if(jump&&movie)jump.addEventListener('click',event=>{
    if(event.metaKey||event.altKey||event.ctrlKey||event.shiftKey)return;
    if(movie.paused) document.querySelector('#how-it-works .film-start')?.click();
  });
  running=!reduced.matches;
  paint(running?0:65);
  new IntersectionObserver(([e])=>{shown=e.isIntersecting;update();}).observe(demo);
  reduced.addEventListener('change',e=>{if(e.matches){running=false;update();}});
}

(() => {
  const root = document.querySelector('.try-studio');
  if (!root) return;
  const en = document.documentElement.lang.startsWith('en');
  const L = (ko,eng) => en ? eng : ko;
  const q = selector => root.querySelector(selector);
  const controls = [...root.querySelectorAll('[data-demo]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const dialog = document.querySelector('.try-film');
  const reel = dialog.querySelector('video');
  const open = document.querySelector('.try-watch');
  const instruction = q('#try-beat p').textContent;
  let active='fly', visible=false, frame=0, elapsed=0, last=0, lastTap=-1;
  const pause = () => {cancelAnimationFrame(frame);frame=0;last=0;};
  open.onclick=()=>{
    pause();
    dialog.showModal();
    dialog.querySelector('.activity-reel-start').hidden=true;
    reel.controls=true;
    reel.play().catch(()=>{reel.controls=true;});
  };
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.onclose=()=>{reel.pause();open.focus({preventScroll:true});resume();};

  let audio=null, sound=false;
  const audioBtn=q('[data-audio]');
  function tone(hz) {
    if(!sound)return;
    const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime;
    osc.frequency.value=hz;osc.connect(gain);gain.connect(audio.destination);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.08,t+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.36);osc.start();osc.stop(t+.4);
  }
  audioBtn.hidden=!window.AudioContext;
  audioBtn.onclick=()=>{
    audio=audio||new AudioContext();audio.resume();
    sound=!sound;audioBtn.setAttribute('aria-pressed',sound);
    audioBtn.textContent=sound?L('소리 끄기','Mute'):L('소리 켜기','Sound on');tone(523);
  };
  const air=q('[data-air]'), cloud=q('[data-storm]');
  const sky=q('#try-fly p'), skyHint=sky.textContent;
  // A round has one fixed lane. Never derive the next cloud from the last input.
  const course=[1,0,0,1,0,1,1,0];
  let round=0, clearing=false, passTimer, nextTimer, falling;
  function readySky(){
    clearTimeout(passTimer);clearTimeout(nextTimer);
    falling?.cancel();
    const x=course[round]?689:211;
    cloud.setAttribute('transform','translate('+x+' 108)');
    cloud.style.visibility='visible';
    air.setAttribute('transform','translate(450 227)');
    sky.textContent=skyHint;clearing=false;
  }
  function resetSky(){round=0;readySky()}
  function nextCloud(){round=(round+1)%course.length;readySky()}
  function steer(side){
    if(clearing){
      if(!motion.matches)return;
      nextCloud();
    }
    const storm=course[round];
    if(side===storm){
      air.setAttribute('transform','translate('+(side?555:345)+' 290) rotate('+(side?4:-4)+')');
      sky.textContent=storm?L('오른쪽에 비가 와요. 왼손을 쥐어 보세요.','Rain on the right. Squeeze left.'):
        L('왼쪽에 비가 와요. 오른손을 쥐어 보세요.','Rain on the left. Squeeze right.');
      return;
    }
    clearing=true;
    air.setAttribute('transform','translate('+(side?683:217)+' 268) rotate('+(side?6:-6)+')');
    tone(side?659:523);
    sky.textContent=side?L('오른쪽으로 피했어요.','You steered right, clear of the rain.'):
      L('왼쪽으로 피했어요.','You steered left, clear of the rain.');
    const still=motion.matches || !cloud.animate;
    if(!still){
      const x=storm?689:211;
      falling=cloud.animate([108,620].map(y=>({transform:'translate('+x+'px,'+y+'px)'})),
        {delay:250,duration:820,fill:'forwards',easing:'ease-in'});
    }
    passTimer=setTimeout(()=>{
      cloud.style.visibility='hidden';
      air.setAttribute('transform','translate(450 227)');
      // Let the return finish before introducing a new obstacle.
      nextTimer=setTimeout(nextCloud,still?360:730);
    },still?800:1140);
  }
  resetSky();
  const slider=q('#try-pour input');
  const stream=q('[data-stream]');
  let previous=42,cut;
  function pour(){
    const depth=+slider.value;
    const y=391-2.68*depth;
    q('[data-fluid]').setAttribute('transform','translate(0 '+y+')');
    q('#try-pour output').value=depth+'%';
    slider.setAttribute('aria-valuetext',depth+'%');
    if(!motion.matches && depth>previous){
      stream.setAttribute('d','M365 136 Q449 107 461 '+y);
      stream.setAttribute('opacity','.92');
    }else stream.setAttribute('opacity','0');
    previous=depth;
    clearTimeout(cut);cut=setTimeout(()=>stream.setAttribute('opacity','0'),220);
    const inside=y>=184 && y<=227;
    if(inside && !q('#try-pour').classList.contains('in-band'))tone(784);
    q('#try-pour').classList.toggle('in-band',inside);
    q('#try-pour p').textContent=inside ? L('노란 띠에 닿았어요. 이 깊이를 유지해 보세요.','In the yellow band. Keep the same depth.') :
      y>227 ? L('조금 더 깊게 눌러 물 높이를 올려 보세요.','Press a little deeper to raise the water level.') :
      L('물 높이가 띠보다 높아요. 살짝 풀어 보세요.','The water is above the band. Ease off a little.');
  }
  slider.oninput=pour;
  const melody=[0,1,0,0,1,1,0,1], interval=1160;
  const notes=q('[data-notes]'), ripple=q('[data-ripple]');
  const ns='http://www.w3.org/2000/svg';
  function create(tag,props,parent){
    const node=document.createElementNS(ns,tag);
    for(const k in props)node.setAttribute(k,props[k]);
    parent.append(node);return node;
  }
  const playNotes=q('[data-beat-play]'), rings=[q('[data-ring="0"]'),q('[data-ring="1"]')];
  const lead=interval*2, windowMs=260, columns=[298,602];
  let autoplay=!motion.matches, paused=false;
  const nodes=Array.from({length:4},()=>{
    const g=create('g',{},notes);
    create('path',{d:'M-26 -10L-14 -124H14L26 -10Z'},g);
    create('circle',{r:50,opacity:.23},g);
    create('circle',{r:39,stroke:'#f1fbff','stroke-width':3},g);
    create('path',{d:'M6 -20V8C6 18 -13 22 -16 11S-2 -2 1 0V-21L20 -25V-15L6 -12Z',fill:'white'},g);
    return g;
  });
  const beatAt=index=>melody[(index+melody.length)%melody.length];
  function draw(){
    const first=Math.max(0,Math.floor((elapsed-lead)/interval));
    rings.forEach(r=>r.classList.remove('on-beat'));
    nodes.forEach((g,i)=>{
      const j=first+i, side=beatAt(j), delta=elapsed-lead-interval*j;
      const y=384+delta*390/lead;
      if(y < -53 || y>545 || j===lastTap){g.setAttribute('opacity','0');return}
      if(Math.abs(delta)<=windowMs)rings[side].classList.add('on-beat');
      g.setAttribute('opacity',y>432?Math.max(0,(530-y)/98):1);
      g.setAttribute('fill',side?'url(#laneB)':'url(#laneA)');
      g.firstElementChild.setAttribute('fill',side?'url(#tailRight)':'url(#tailLeft)');
      g.setAttribute('transform','translate('+columns[side]+' '+y+')');
    });
  }
  function tick(now){
    if(last)elapsed+=Math.min(100,now-last);
    last=now;draw();frame=requestAnimationFrame(tick);
  }
  function resume(){
    pause();
    playNotes.hidden=active!=='beat';
    playNotes.textContent=!autoplay?L('▶ 음표 재생','▶ Play notes'):paused?L('▶ 계속하기','▶ Resume'):L('Ⅱ 일시 정지','Ⅱ Pause');
    if(active==='beat'&&visible&&!document.hidden&&!dialog.open&&autoplay&&!paused)frame=requestAnimationFrame(tick);
  }
  function beginBeat(){
    paused=false;lastTap=-1;elapsed=autoplay?260:lead;
    q('#try-beat p').textContent=autoplay?instruction:L('고리 위 음표를 누르거나 음표 재생을 선택하세요.','Tap the note on the ring or select Play notes.');
    draw();resume();
  }
  playNotes.onclick=()=>{
    if(!autoplay){autoplay=true;beginBeat();return}
    paused=!paused;resume();
  };
  function tap(side){
    if(paused)return;
    const index=Math.max(0,Math.round((elapsed-lead)/interval));
    const delta=elapsed-lead-index*interval;
    const status=q('#try-beat p');
    if(index===lastTap)return;
    if(Math.abs(delta)>windowMs){status.textContent=instruction;return}
    if(beatAt(index)!==side){status.textContent=L('음표가 있는 쪽을 눌러 보세요.','Tap the side with the note.');return;}
    status.textContent=L('고리에 맞춰 눌렀어요. 다음 음표를 따라가 보세요.','Right on the ring. Follow the next note.');
    tone(side?784:523);lastTap=index;
    ripple.setAttribute('transform','translate('+columns[side]+' 384)');
    if(!autoplay)elapsed+=interval;
    if(!motion.matches && ripple.animate)ripple.animate([{opacity:1},{opacity:0}],{duration:460});
    draw();
  }
  function choose(slug){
    if(slug!==active && (slug==='fly'||active==='fly'))resetSky();
    active=slug;
    controls.forEach(button=>{
      const selected=button.dataset.demo===slug;
      button.setAttribute('aria-pressed',String(selected));
      q('#try-'+button.dataset.demo).hidden=!selected;
    });
    if(slug==='beat')beginBeat();
    else resume();
  }
  controls.forEach(b=>b.onclick=()=>choose(b.dataset.demo));
  root.querySelectorAll('[data-hand]').forEach(b=>b.onclick=()=>{
    if(active==='fly')steer(+b.dataset.hand);
    if(active==='beat')tap(+b.dataset.hand);
  });
  for(const slug of ['fly','beat']){
    const area=q('#try-'+slug+' .try-art');
    area.onclick=e=>{
      const bounds=area.getBoundingClientRect(),side=+(e.clientX>bounds.left+bounds.width/2);
      q('#try-'+slug+' [data-hand="'+side+'"]').click();
    };
  }
  const glass=q('#try-pour .try-art');
  function fill(e){
    const box=glass.getBoundingClientRect();
    slider.value=Math.round((391-(e.clientY-box.top)*490/box.height)/2.68);
    pour();
  }
  glass.onpointerdown=e=>{if(e.isPrimary){glass.setPointerCapture(e.pointerId);fill(e)}};
  glass.onpointermove=e=>{if(glass.hasPointerCapture(e.pointerId))fill(e)};

  q('[data-again]').onclick=()=>{
    if(active==='fly'){
      resetSky();
    }else if(active==='pour'){slider.value=42;pour()}
    else choose(active)
  };
  root.addEventListener('keydown',e=>{
    if(active==='pour'||e.target===slider||!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    if(!e.repeat)q('#try-'+active+' [data-hand="'+(e.key==='ArrowRight'?1:0)+'"]').click();
  });
  new IntersectionObserver(list=>{visible=list[list.length-1].isIntersecting;resume();}).observe(root);
  document.addEventListener('visibilitychange',resume);
  motion.addEventListener('change',()=>{autoplay=!motion.matches;resetSky();choose(active)});
})();

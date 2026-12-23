(() => {
  const en = document.documentElement.lang.startsWith('en');
  const L = (k, e) => en ? e : k;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lab = document.getElementById('engineering');
  if (lab) {
    const q = s => lab.querySelector(s);
    const choices = [...lab.querySelectorAll('[data-step]')];
    const slider = q('input'), play = q('[data-play]');
    const stage=q('.eng-scene');
    function drag(event) {
      if(!stage.hasPointerCapture(event.pointerId)) return;
      const bounds=q(mode===0?'.eng-cad':'.eng-scene').getBoundingClientRect();
      let fraction=(event.clientX-bounds.left)/bounds.width;
      if(mode===0) fraction=(fraction-.19)/.62;
      if(mode===2) fraction=(fraction-.09)/.82;
      render(Math.round(Math.max(0,Math.min(1,fraction))*Number(slider.max)));
    }
    stage.onpointerdown=e=>{
      if(e.button!==0 || !e.isPrimary)return;
      if(mode===1){
        const r=stage.getBoundingClientRect();
        const hit=[[332,66],[263,112],[194,159],[126,205]].findIndex(([x,y])=>Math.hypot((e.clientX-r.left)*720/r.width-x,(e.clientY-r.top)*504/r.height-y)<24);
        if(hit!==-1){fingers[hit].click();return}
      }
      stop();stage.setPointerCapture(e.pointerId);drag(e);
    };
    stage.onpointermove=drag;
    // A smooth animation curve for the web illustration only.
    const wave=Array.from({length:31},(_,i)=>Math.round(100*Math.sin(Math.PI*i/30)**2));
    q('.eng-plot polyline').setAttribute('points',wave.map((v,i)=>[i*20,100-v].join(',')).join(' '));
    const ends = [
      [L('입체 모델','3D model'),L('도면','Drawing')],
      [L('펴기','Open'),L('누르기','Press')],
      ['0.0 s','3.0 s']
    ];
    const notes = [
      q('.eng-note').textContent,
      L('기구와 기판의 형상은 설계 자료를 따랐습니다. 부품 간격과 이동은 설명용입니다.','Based on the mechanical and board designs. Spacing and motion are illustrative.'),
      L('레버를 누르면 선이 올라가고, 손가락을 펴면 다시 내려옵니다. 설명용 예시입니다.','The line rises when you press and falls when you release. The signal is illustrative.')
    ];
    const positions = [49,100,11];
    let mode=0, raf=0;
    const solid=q('.eng-cad img'), wire=q('.eng-wire'),base=solid.getAttribute('src').split('engineering/')[0];
    const finger=q('.eng-finger'), ctx=finger.getContext('2d'),images=[];
    let activeFinger=0;
    function drawFinger(){
      const id=activeFinger, image=images[id], amount=mode===2?wave[positions[2]]:positions[1], step=Math.round(amount*.11);
      q('.eng-depth').textContent=L('레버 ','Lever ')+(id+1)+'   ·   '+amount+'%';
      if(!image){
        const sprite=images[id]=new Image();
        sprite.onload=()=>{if(id===activeFinger)drawFinger()};
        sprite.src=base+'finger-'+id+'.webp';
        return;
      }
      if(!image.naturalWidth)return;
      ctx.clearRect(0,0,720,504);
      ctx.drawImage(image,step%4*720,Math.floor(step/4)*504,720,504,0,0,720,504);
      if(mode===2)return;
      const p=[[864,223],[711,325],[558,428],[406,530]];
      p.forEach(([x,y],i)=>{
        const chosen=id===i;
        ctx.beginPath();ctx.arc(x*.45-57,y*.45-34,18,0,2*Math.PI);
        ctx.fillStyle=chosen?'#80efff':'#0e3358';ctx.fill();
        ctx.strokeStyle='#a1eaff';ctx.lineWidth=1.6;ctx.stroke();
        ctx.font='bold 20px sans-serif';ctx.fillStyle=chosen?'#062540':'#e8faff';ctx.textAlign='center';ctx.fillText(i+1,x*.45-57,y*.45-27)
      });
    }
    const cams=[...lab.querySelectorAll('[data-cam]')],fingers=[...lab.querySelectorAll('[data-finger]')];
    cams.forEach(b=>b.onclick=()=>{
      stop();const name=b.dataset.cam;
      cams.forEach(c=>c.setAttribute('aria-pressed',b===c));
      solid.src=base+(name==='draft'?'engineering/closed':name+'-solid')+'.webp';
      wire.src=base+'engineering/'+name+'.webp';
    });
    fingers.forEach((b,i)=>b.onclick=()=>{
      stop();activeFinger=i;
      fingers.forEach(c=>c.setAttribute('aria-pressed',c===b));
      render(reduced.matches?100:0);
      if(!reduced.matches)start();
    });
    const cursor=document.createElementNS('http://www.w3.org/2000/svg','path');
    cursor.setAttribute('stroke','#b1f2ff');cursor.setAttribute('stroke-width','1.5');
    q('.eng-plot svg').prepend(cursor);
    function render(value) {
      positions[mode] = value;
      slider.value=value;
      if (mode===0) lab.style.setProperty('--cut', (19+value*.62)+'%');
      if (mode===1) {
        lab.style.setProperty('--spread', value/100);
        drawFinger();
      }
      if (mode<2) {
        slider.setAttribute('aria-valuetext',ends[mode][1]+' '+value+'%');
        return;
      }
      const depth=wave[value];
      drawFinger();
      cursor.setAttribute('d','M'+value*20+' 0V100');
      q('.eng-time').textContent=(value/10).toFixed(1)+' s';
      q('[data-pct]').textContent=depth+'%';
      const dot=q('.eng-plot circle');
      dot.setAttribute('cx',value*20);dot.setAttribute('cy',100-depth);
      slider.setAttribute('aria-valuetext',(value/10).toFixed(1)+' s, '+depth+'%');
    }
    function stop() {
      cancelAnimationFrame(raf);raf=0;
      play.setAttribute('aria-label',L('재생','Play'));
      play.classList.remove('running');
    }
    function start() {
      if (raf) return stop();
      const finish = mode===2 ? 30 : 100;
      const from = positions[mode]===finish?0:positions[mode];
      const duration = mode===2 ? 3000 : 2200;
      const at = performance.now();
      play.classList.add('running');
      play.setAttribute('aria-label',L('일시 정지','Pause'));
      function tick(time) {
        const v=Math.min(finish,from+Math.max(0,time-at)*finish/duration);
        render(Math.round(v));
        if(v>=finish) stop();
        else raf=requestAnimationFrame(tick);
      }
      raf=requestAnimationFrame(tick);
    }
    function switchTo(i,animate=false) {
      stop();mode=i;lab.dataset.mode=i;
      choices.forEach((btn,j)=>btn.setAttribute('aria-pressed',j===i));
      q('.eng-note').textContent=notes[i];
      slider.previousElementSibling.textContent=ends[i][0];
      slider.nextElementSibling.textContent=ends[i][1];
      slider.max=i===2?30:100;
      slider.setAttribute('aria-label',choices[i].lastChild.textContent);
      render(positions[i]);
      if(animate && !reduced.matches && i>0){render(0);start();}
    }
    slider.oninput=()=>{stop();render(+slider.value);};
    play.onclick=start;
    choices.forEach((btn,i)=>btn.onclick=()=>switchTo(i,true));
    function fromLink(){switchTo(location.hash==='#signal'?2:0);}
    fromLink();
    window.addEventListener('hashchange',()=>{if(['#signal','#engineering'].includes(location.hash))fromLink();});
    new IntersectionObserver(entries=>{if(!entries[entries.length-1].isIntersecting)stop();}).observe(lab);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  }

  const gallery=document.querySelector('.eng-gallery');
  if (gallery) {
    const choices = [...gallery.querySelectorAll('[data-choice]')];
    const screens = [...gallery.querySelectorAll('figure')];
    let current, inView=false, paused=false;
    screens.forEach(screen=>{
      const film=screen.querySelector('video');
      const sound=screen.querySelector('.clip-audio');
      if(sound){
        const updateSound=()=>{
          sound.setAttribute('aria-pressed',String(!film.muted));
          sound.textContent=film.muted?L('소리 켜기','Sound on'):L('소리 끄기','Mute');
        };
        film.addEventListener('volumechange',updateSound);
        sound.onclick=()=>{
          film.muted=!film.muted;
          updateSound();
          if(!film.muted){
            paused=false;
            film.play().catch(()=>{film.controls=true;});
          }
        };
      }
      const transport=screen.querySelector('.eng-transport');
      const toggle=transport.querySelector('.eng-toggle');
      const expand=transport.querySelector('.eng-full');
      const range=transport.querySelector('input');
      const counter=transport.querySelector('span');
      function sync(){
        toggle.setAttribute('aria-label',film.paused?L('재생','Play'):L('일시 정지','Pause'));
        toggle.classList.toggle('running',!film.paused);
        range.disabled=!film.duration;
        if(film.duration){
          range.value=Math.round(film.currentTime*1000/film.duration);
          counter.textContent='0:'+String(Math.floor(film.currentTime)).padStart(2,'0');
          range.setAttribute('aria-valuetext',film.currentTime.toFixed(1)+' s / '+film.duration.toFixed(1)+' s');
        }
      }
      toggle.onclick=()=>{
        if(film.paused){paused=false;film.play().catch(()=>{film.controls=true;});}
        else{paused=true;film.pause();}
      };
      range.oninput=()=>{if(film.duration)film.currentTime=film.duration*range.value/1000;};
      expand.hidden=!(document.fullscreenEnabled || film.webkitEnterFullscreen);
      expand.onclick=async()=>{
        try{
          if(document.fullscreenEnabled){await film.requestFullscreen();film.controls=true;}
          else film.webkitEnterFullscreen();
        }catch{film.controls=true;}
      };
      film.addEventListener('fullscreenchange',()=>{film.controls=!!document.fullscreenElement;});
      film.onclick=e=>{if(!film.controls)toggle.click();};
      film.controls=false;
      transport.hidden=false;
      ['play','pause','timeupdate','loadedmetadata'].forEach(event=>film.addEventListener(event,sync));
      sync();
    });
    const auto=()=>{if(inView && !paused && !reduced.matches && !document.hidden)current.play().catch(()=>{});};
    function select(i) {
      if(current){current.pause();current.muted=true;}
      choices.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
      screens.forEach((screen,j)=>screen.hidden=j!==i);
      current=screens[i].querySelector('video');
      if(current.preload==='none')current.preload='metadata';
      paused=false;
      auto();
    }
    choices.forEach((b,i)=>b.onclick=()=>select(i));
    function linked(){
      const target=['#planned-activities','#v3'].includes(location.hash)?'#flag-signals':location.hash;
      const i=screens.findIndex(item=>'#'+item.id===target);
      if(i>=0){select(i);gallery.scrollIntoView({block:'start',behavior:'instant'});}
      else if(!current)select(1);
    }
    linked();
    window.addEventListener('hashchange',linked);
    new IntersectionObserver(entries=>{
      const e=entries[entries.length-1];
      inView=e.isIntersecting && e.intersectionRatio>=.24;
      if(inView)auto();else current.pause();
    },{threshold:[0,.24]}).observe(gallery.querySelector('.eng-screen'));
  }
})();

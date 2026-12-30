(() => {
  const doc=document.documentElement;
  const mobile=matchMedia('(max-width: 720px)');
  const reduction=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(n)=>Math.max(0,Math.min(n,1));
  const smooth=(n)=>{const x=clamp(n);return x*x*(3-2*x);};
  const between=(p,start,end)=>smooth((p-start)/(end-start));
  const sequences=[...document.querySelectorAll('[data-sequence]')].map(root=>({
    root,
    sticky:root.querySelector('.sticky'),
    stage:root.querySelector('[data-stage]'),
    imgs:[...root.querySelectorAll('[data-scene-image]')],
    notes:[...root.querySelectorAll('[data-note]')],
    active:-1
  }));
  const hero=document.querySelector('.hero');
  let scheduled=false;
  let entering;
  function motionPref() {
    doc.classList.toggle('enhanced',!reduction.matches);
    if (reduction.matches) {
      entering?.disconnect();
      for (const sequence of sequences) {
        sequence.active=-1;
        sequence.notes.forEach(el=>el.removeAttribute('aria-hidden'));
        sequence.imgs.forEach(el=>el.removeAttribute('aria-hidden'));
      }
      return;
    }
    entering?.disconnect();
    entering=new IntersectionObserver(entries=>{
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('is-entered');
        entering.unobserve(entry.target);
      }
    },{threshold:.19});
    for (const element of document.querySelectorAll('[data-enter],.drawing-plate')) entering.observe(element);
    update();
  }

  function update() {
    scheduled=false;
    if(reduction.matches) return;
    const h=innerHeight;
    const narrow=mobile.matches;
    if (hero) {
      const r=hero.getBoundingClientRect();
      if (r.bottom>0) {
        const p=clamp(-r.top/(r.height||1));
        hero.style.setProperty('--hero-image-y',`${(narrow?17:37)*p}px`);
        hero.style.setProperty('--hero-zoom',`${1.001+.12*p}`);
        hero.style.setProperty('--stamp',`${p*35}deg`);
      }
    }
    for(const scene of sequences) {
      const r=scene.root.getBoundingClientRect();
      if (r.top>h+150||r.bottom<-150) continue;
      const hSticky=scene.sticky.offsetHeight;
      const p=clamp(((narrow?.06*h:0)-r.top)/Math.max(1,r.height-hSticky));
      const isA=scene.root.dataset.sequence==='a';
      const alpha2=between(p,isA?.17:.19,isA?.40:.39);
      const alpha3=between(p,isA?.56:.55,isA?.78:.74);
      const shrink=between(p,.58,.98);
      scene.root.style.setProperty('--progress',p);
      if(isA) {
        scene.root.style.setProperty('--inset',`${(narrow?27:Math.min(innerWidth*.18,300))*shrink}px`);
        scene.root.style.setProperty('--stage-top',`${(narrow?19:68)*shrink}px`);
      } else {
        scene.root.style.setProperty('--b-clip',`${shrink*(narrow?3:8)}%`);
        scene.root.style.setProperty('--b-move',`${shrink*(narrow?-8:-22)}px`);
      }
      scene.stage.style.setProperty('--mark-y',`${(narrow?-15:-36)*p}px`);
      scene.stage.style.setProperty('--mark-angle',`${(isA?-35:50)*p}deg`);
      const opacity=[1,alpha2,alpha3];
      for(const [i,image] of scene.imgs.entries()) {
        image.style.setProperty('--scene-opacity',opacity[i]);
        image.style.setProperty('--layer',i);
        image.style.setProperty('--scene-zoom',1.04+(narrow?.08:.17)*p+(i===1?.025:0));
        image.style.setProperty('--scene-y',`${(i-1)*(narrow?17:39)*p}px`);
      }
      const active=alpha3>=.5?2:alpha2>=.5?1:0;
      if(scene.active!==active) {
        scene.active=active;
        scene.notes.forEach((note,i)=>{
          note.classList.toggle('is-current',i===active);
          note.setAttribute('aria-hidden',String(i!==active));
        });
        scene.imgs.forEach((image,i)=>image.setAttribute('aria-hidden',String(i!==active)));
      }
      scene.root.closest('.skin').classList.toggle('is-lit',p>.22);
    }
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  reduction.addEventListener('change',motionPref);
  motionPref();
  addEventListener('load',schedule,{once:true});

  if ('IntersectionObserver' in window) {
    const light=new IntersectionObserver(entries=>{
      for (const entry of entries) entry.target.classList.toggle('is-lit',entry.isIntersecting);
    },{threshold:.38});
    for(const el of document.querySelectorAll('.materials,.interest')) light.observe(el);
  }

  const tabs=[...document.querySelectorAll('[role="tab"]')];
  function showTab(i,focus=false) {
    for (const [j,tab] of tabs.entries()) {
      const panel=document.getElementById(tab.getAttribute('aria-controls'));
      tab.tabIndex=i===j?0:-1;
      tab.setAttribute('aria-selected',String(i===j));
      panel.hidden=i!==j;
      panel.classList.toggle('mat-reveal',i===j);
    }
    if(focus) tabs[i].focus();
  }
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>showTab(i));
    tab.addEventListener('keydown',event=>{
      const next={ArrowRight:(i+1)%tabs.length,ArrowDown:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowUp:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
      if(next===undefined) return;
      event.preventDefault();
      showTab(next,true);
    });
  });

  const range=document.getElementById('drawing-angle');
  range?.addEventListener('input',()=>range.closest('.drawing-plate').style.setProperty('--angle',range.value));
  for(const link of document.querySelectorAll('[data-locale]')) {
    link.addEventListener('click',()=>{
      if(location.hash && document.getElementById(location.hash.slice(1))) link.hash=location.hash;
    });
  }

  const wizard=document.querySelector('[data-wizard]');
  if(!wizard) return;
  const panels=[...wizard.querySelectorAll('[data-step]')];
  const steps=[...wizard.querySelectorAll('.steps li')];
  const channel=document.getElementById('demo-channel');
  let stage=0;
  function updateChannel() {
    for(const el of wizard.querySelectorAll('[data-channel]')) el.hidden=el.dataset.channel!==channel.value;
  }
  function display(i) {
    stage=clamp(i/3)*3;
    panels.forEach((panel,index)=>{
      panel.hidden=stage!==index;
      panel.classList.toggle('is-entered',stage===index);
    });
    steps.forEach((step,index)=>{
      if(index===stage) step.setAttribute('aria-current','step');
      else step.removeAttribute('aria-current');
    });
    if(stage===2) {
      wizard.querySelector('[data-interest-summary]').textContent=document.getElementById('demo-interest').value;
      wizard.querySelector('[data-channel-summary]').textContent=channel.selectedOptions[0].textContent;
    }
    panels[stage].querySelector('h4').focus({preventScroll:true});
  }
  channel.addEventListener('change',updateChannel);
  wizard.addEventListener('click',event=>{
    if(event.target.closest('[data-next]')) display(stage+1);
    if(event.target.closest('[data-back]')) display(stage-1);
    if(event.target.closest('[data-reset]')) display(0);
  });
})();

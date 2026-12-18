// Coordinates the header, title and lazy sections without changing their scroll positions.
export function mountHomeMotion(home) {
  const events = new AbortController();
  const {signal} = events;
  const header = home.closest('.j-universe').querySelector('header');
  const nav = header.querySelector('nav');
  const spring = 'linear(0, .31 8%, .89 18%, 1.16 28%, 1.02 44%, .97 55%, 1.005 78%, 1)';
  function highlight(e) {
    const link = e.target.closest('a');
    if (!link) return;
    const a = link.offsetLeft;
    const forward = a > Number.parseFloat(nav.style.getPropertyValue('--a') || 0);
    nav.style.setProperty('--a', a+'px');
    nav.style.setProperty('--b', (nav.clientWidth-a-link.offsetWidth)+'px');
    nav.classList.toggle('j-forward',forward);
    nav.classList.add('j-highlight');
  }
  const hide = () => nav.classList.remove('j-highlight');
  nav.addEventListener('pointerover',highlight,{signal});
  nav.addEventListener('focusin',highlight,{signal});
  nav.addEventListener('pointerleave',hide,{signal});
  nav.addEventListener('focusout',hide,{signal});

  for (const surface of [header, ...home.querySelectorAll('.j-actions a')]) {
    let wobble;
    surface.addEventListener('pointermove',e=>{
      const rect = surface.getBoundingClientRect();
      const x = (e.clientX-rect.left)/rect.width;
      const y = (e.clientY-rect.top)/rect.height;
      surface.style.setProperty('--shine', (100*x)+'%');
      if (Math.abs(e.movementX)+Math.abs(e.movementY)<6 || wobble?.playState==='running') return;
      const pressure = Math.min(10, Math.abs(e.movementY)*.6+3);
      const corner = 'border'+(y<.5?'Top':'Bottom')+(x<.5?'Left':'Right')+'Radius';
      const r = rect.height/2;
      wobble=surface.animate([
        {[corner]:r+'px'},
        {[corner]:(r+pressure)+'px '+(r-pressure)+'px',offset:.14,easing:spring},
        {[corner]:r+'px'}
      ],{duration:650});
    },{signal});
  }

  home.addEventListener('pointerover',e=>{
    if(!e.target.matches('.j-letter')) return;
    e.target.animate([
      {transform:'scale(1,1)'},
      {transform:'scale(1.22,.63)',offset:.1,easing:spring},
      {transform:'scale(1,1)'}
    ],{duration:960});
  },{signal});
  home.addEventListener('pointerdown',e=>{
    const control = e.target.closest('.j-actions a, .j-utility button, .j-stop button, .j-home section button.rounded-chip');
    if(control) control.animate([{scale:'.85 1.14'},{scale:'1 1'}],{duration:620,easing:spring});
  },{signal});

  const shown = new WeakSet();
  const observer = new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries) {
      if(!isIntersecting) continue;
      observer.unobserve(target);
      const children = target.querySelectorAll(':scope > div, :scope > header, :scope > h2');
      children.forEach((el,i)=>{
        el.animate([
          {translate:'0 36px',opacity:.18,scale:'.97 .94'},
          {translate:'0 0',opacity:1,scale:'1 1'}
        ], {duration:720,delay:Math.min(i,4)*76,fill:'backwards',easing:'cubic-bezier(.18,.94,.27,1.14)'});
      });
      target.querySelectorAll(':scope > .grid > a').forEach((el,i)=>{
        el.animate([{scale:'1.04 .42',opacity:0},{scale:'1 1',opacity:1}],
          {duration:690,delay:100+i*8,fill:'backwards',easing:spring});
      });
    }
  },{threshold:0,rootMargin:'0px 0px -6% 0px'});
  function track() {
    for (const section of home.querySelectorAll(':scope > div > section')) {
      if (!shown.has(section)) {
        shown.add(section);
        observer.observe(section);
      }
    }
  }
  const lazy = new MutationObserver(track);
  for (const slot of home.querySelectorAll(':scope > div')) lazy.observe(slot,{childList:true});
  track();

  const stops = [...home.querySelectorAll('.j-stop')];
  let frame = 0;
  function follow() {
    frame = 0;
    const h = window.innerHeight;
    const coords = stops.map(el=>el.getBoundingClientRect().top);
    for(let i=0;i<stops.length;i++){
      const y = coords[i];
      if(y < -130 || y > h+100) continue;
      const f = Math.min(1,Math.max(0,(h-y)/(h*.56)));
      const ease = .5-.5*Math.cos(Math.PI*f);
      const side = i%2===0 ? -1 : 1;
      const travel = side*(1-ease)*Math.min(320,innerWidth*.32);
      const jump = Math.sin(f*Math.PI);
      const node = stops[i];
      node.style.setProperty('--travel',travel+'px');
      node.style.setProperty('--lift',-jump*24+'px');
      node.style.setProperty('--turn',side*jump*32+'deg');
      node.style.setProperty('--split',Math.sin(ease*Math.PI)*74+'px');
    }
  }
  function queue() { if(!frame) frame=requestAnimationFrame(follow); }
  const size = new ResizeObserver(queue);
  size.observe(home);
  window.addEventListener('scroll',queue,{passive:true,signal});
  window.addEventListener('resize',queue,{signal});
  follow();
  return ()=>{
    events.abort();
    cancelAnimationFrame(frame);
    size.disconnect();
    lazy.disconnect();
    observer.disconnect();
    nav.classList.remove('j-forward','j-highlight');
    nav.style.removeProperty('--a');
    nav.style.removeProperty('--b');
  };
}

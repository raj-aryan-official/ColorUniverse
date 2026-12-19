import { useEffect, useId, useRef } from 'react';
import PropTypes from 'prop-types';

// The shell deforms independently of the links, keeping their hit areas stable.
export function JellyNavSkin({ reduced }) {
  const svg = useRef(null);
  const id = useId();
  useEffect(() => {
    const root = svg.current;
    const header = root.parentElement;
    const nav = header.querySelector('nav');
    const path = root.querySelector('path');
    const shine = root.querySelector('ellipse');
    const listeners = new AbortController();
    const {signal} = listeners;
    let frame = 0, last = 0, width, height, radius, step, sides;
    let hover = null;
    function highlight(link) {
      if (reduced || !link?.offsetWidth) {
        nav.classList.remove('j-highlight');
        return;
      }
      const left = link.offsetLeft;
      const right = nav.clientWidth - left - link.offsetWidth;
      const from = parseFloat(nav.style.getPropertyValue('--a'));
      nav.classList.toggle('j-forward', left > from);
      nav.style.setProperty('--a', left+'px');
      nav.style.setProperty('--b', right+'px');
      nav.classList.add('j-highlight');
    }
    function restore() {
      highlight(hover || nav.querySelector('a:focus-visible') || nav.querySelector('[aria-current]'));
    }
    nav.addEventListener('pointerover', e=>{
      hover = e.target.closest('a');
      restore();
    },{signal});
    nav.addEventListener('pointerleave',()=>{hover=null;restore();},{signal});
    nav.addEventListener('focusin',e=>highlight(e.target.closest('a')),{signal});
    nav.addEventListener('focusout',()=>{if(!signal.aborted) restore();},{signal});
    const current = new MutationObserver(restore);
    current.observe(nav,{attributes:true,subtree:true,attributeFilter:['aria-current']});

    function render() {
      const edge = (side, reverse) => {
        const points = sides[side];
        const base = side ? height : 0;
        let d = '';
        for(let n=1;n<points.length;n++){
          const i = reverse ? points.length-1-n : n;
          const prev = i+(reverse ? 1 : -1);
          const x = radius+step*i;
          const middle = x+(reverse ? 1 : -1)*step*.5;
          const y = base+points[i].y;
          d+='C'+middle+' '+(base+points[prev].y)+' '+middle+' '+y+' '+x+' '+y;
        }
        return d;
      };
      const arc = 'A'+radius+' '+radius+' 0 0 1 ';
      path.setAttribute('d','M'+radius+' 0'+edge(0,false)+arc+(width-radius)+' '+height+
        edge(1,true)+arc+radius+' 0Z');
    }
    function tick(now) {
      frame=0;
      const dt = Math.min(1.45,(now-last)/16.667);
      last=now;
      let energy=0;
      for(const points of sides){
        for(let i=1;i<points.length-1;i++){
          const p=points[i];
          const wave=points[i-1].y+points[i+1].y-2*p.y;
          p.v=(p.v+(.18*wave-.105*p.y)*dt)*Math.pow(.81,dt);
          energy+=Math.abs(p.v)+Math.abs(p.y);
        }
        for(const p of points) p.y=Math.max(-9,Math.min(9,p.y+p.v*dt));
      }
      if(energy>.12) frame=requestAnimationFrame(tick);
      else for(const row of sides) for(const p of row) p.y=p.v=0;
      render();
    }
    function impulse(x,side,force) {
      const row=sides[side];
      for(let i=1;i<row.length-1;i++){
        const distance=(x-radius-i*step)/46;
        row[i].v+=force*Math.exp(-distance*distance);
      }
      if(!frame){last=performance.now();frame=requestAnimationFrame(tick);}
    }
    function resize() {
      width=header.clientWidth;
      height=header.clientHeight;
      if(!width || !height) return;
      radius=height/2;
      const count=Math.max(6,Math.ceil((width-height)/23));
      step=(width-height)/count;
      sides=[0,1].map(()=>Array.from({length:count+1},()=>({v:0,y:0})));
      render();
      restore();
    }
    const size = new ResizeObserver(resize);
    size.observe(header);
    size.observe(nav);
    resize();
    if(!reduced){
      function react(e) {
        if(!sides) return;
        const box=header.getBoundingClientRect();
        const x=Math.max(radius+step,Math.min(width-radius-step,e.clientX-box.left));
        const side=Number(e.clientY-box.top>height/2);
        shine.setAttribute('cx',x);
        if(e.type==='pointerdown'){
          impulse(x,0,4.5);
          impulse(x,1,-4.5);
        } else {
          const speed=Math.hypot(e.movementX,e.movementY);
          impulse(x,side,(side?1:-1)*Math.min(1.75,speed*.075));
        }
      }
      header.addEventListener('pointermove',react,{signal,passive:true});
      header.addEventListener('pointerdown',react,{signal,passive:true});
      const intro=setTimeout(()=>{if(sides){impulse(width/2,0,-4);impulse(width/2,1,4);}},390);
      signal.addEventListener('abort',()=>clearTimeout(intro));
    }
    return ()=>{
      listeners.abort();
      current.disconnect();
      size.disconnect();
      cancelAnimationFrame(frame);
      nav.classList.remove('j-highlight','j-forward');
    };
  },[reduced]);

  return (
    <svg ref={svg} className="cu-nav-skin" aria-hidden="true" width="100%" height="100%">
      <defs>
        <linearGradient id={id+'-fill'} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--nav-top)" />
          <stop offset=".53" stopColor="var(--frost)" />
          <stop offset="1" stopColor="var(--nav-bottom)" />
        </linearGradient>
        <path id={id+'-shape'} />
        <clipPath id={id+'-clip'}><use href={'#'+id+'-shape'} /></clipPath>
      </defs>
      <use href={'#'+id+'-shape'} fill={'url(#'+id+'-fill)'} />
      <g clipPath={'url(#'+id+'-clip)'}>
        <use href={'#'+id+'-shape'} stroke="var(--jam)" strokeWidth="13" opacity=".12" fill="none" />
        <use href={'#'+id+'-shape'} stroke="var(--jam)" strokeWidth="4" opacity=".3" fill="none" />
        <ellipse cx="24%" cy="5" rx="62" ry="2.5" fill="white" />
      </g>
    </svg>
  );
}
JellyNavSkin.propTypes={ reduced:PropTypes.bool.isRequired };

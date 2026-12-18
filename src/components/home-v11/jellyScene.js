import { converter, formatHex } from 'culori';

const hsl = converter('hsl');
const tau = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const paths = {
  drop: 'M0 -92 C52 -92 83 -61 94 -15 C108 40 98 75 55 83 C31 88 21 80 0 86 C-26 94 -39 82 -60 83 C-105 82 -110 41 -95 -12 C-83 -60 -52 -92 0 -92Z',
  star: 'M-22 -76 Q0 -122 24 -75 L39 -44 L76 -38 Q123 -31 88 5 L61 30 L67 68 Q75 114 30 90 L0 73 L-36 92 Q-76 110 -68 63 L-62 29 L-89 2 Q-121 -32 -75 -39 L-39 -45Z',
  heart: 'M0 -55 C-48 -115 -122 -60 -93 4 C-80 38 -31 76 -8 89 Q0 94 10 88 C43 65 95 23 97 -20 C100 -75 44 -100 0 -55Z',
  bead: 'M0 -99 A99 99 0 1 1 -.01 -99Z',
};

function ellipse(ctx, x, y, rx, ry, fill, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, tau);
  ctx.fillStyle = fill;
  ctx.fill();
}

// Cache the refracted rim and studio reflections once per pigment.
function glass(shape, pigment, size) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = size;
  const c = tile.getContext('2d');
  c.translate(size / 2, size / 2);
  c.scale(size / 220, size / 220);
  const outline = new Path2D(paths[shape]);
  c.clip(outline);
  c.fillStyle = pigment;
  c.fill(outline);
  const light = c.createRadialGradient(-22, -22, 7, -3, -5, 108);
  for (const [stop, color] of [[0,'#ffffff26'],[.62,'#ffffff02'],[.82,'#30003238'],[.94,'#fff6'],[1,'#ffffffb0']]) light.addColorStop(stop,color);
  c.fillStyle = light;
  c.fill(outline);
  const base = c.createLinearGradient(0,-95,0,92);
  base.addColorStop(0,'#ffffffaa');
  base.addColorStop(.3,'#ffffff00');
  base.addColorStop(.68,'#33002518');
  base.addColorStop(.88,'#fffcf560');
  base.addColorStop(1,'#45002b48');
  c.fillStyle = base;
  c.fill(outline);
  c.lineJoin = 'round';
  for (const [width,color] of [[14,'#fffdff28'],[7,'#ffffff83'],[3,'#28002735']]) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke(outline);
  }
  if (shape === 'star') {
    ellipse(c,-53,-27,22,6,'#fffc',-.24);
    ellipse(c,-6,-64,14,7,'#fffd',-1.1);
  } else {
    const heart = shape === 'heart';
    c.fillStyle='#ffffffd9';
    c.fill(new Path2D(heart ? 'M-83 -24 Q-76 -69 -37 -63 Q-30 -57 -47 -52 Q-63 -48 -74 -23 Q-81 -15 -83 -24' : 'M-78 -34 C-72 -57 -35 -84 -16 -78 C-8 -75 -16 -68 -30 -65 Q-54 -59 -66 -36 Q-76 -23 -78 -34'));
    ellipse(c,heart?47:3,heart?-54:-74,7,3.8,'#fffffff5',.13);
    ellipse(c,76,6,6,23,'#ffffff66',.18);
    ellipse(c,67,37,4,5,'#fffc');
  }
  ellipse(c,-27,68,26,4,'#ffffff87',.1);
  if (shape === 'drop') {
    for (const [x,y,r] of [[-78,23,4],[-66,34,2],[53,-46,4],[60,-34,1.8],[37,56,2],[-49,-43,2.5]]) {
      ellipse(c,x,y,r,r,'#ffffff4d');
      ellipse(c,x-1,y-1,r*.47,r*.35,'#fffe');
    }
  }
  return tile;
}

function face(c, gazeX, gazeY, blink, happy) {
  c.save();

  for (const sign of [-1,1]) {
    ellipse(c,sign*53,20,13,6,'#ff658b9c');
    c.save();
    c.translate(sign*33 + gazeX*5,3 + gazeY*4);
    c.scale(1,blink ? .14 : 1);
    ellipse(c,0,0,14,17,'#fffafd');
    c.translate(gazeX*4,gazeY*4);
    ellipse(c,0,0,9.8,12.8,'#210e29');
    ellipse(c,-2.8,-6,3.9,4.2,'white');
    ellipse(c,3,5,2,2,'#ffeaffce');
    c.restore();
  }
  c.beginPath();
  c.moveTo(-9,13);
  c.bezierCurveTo(-5,24,6,24,9,13);
  c.strokeStyle='#240c29';
  c.lineWidth=4.3;
  c.lineCap='round';
  c.stroke();
  if(happy) {
    c.fillStyle='#240c29';
    c.fill();
    ellipse(c,0,18,5,2,'#ff8999');
  }
  c.restore();
}

export function mountJellies(canvas, initial, callbacks) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  let state = initial, images, previous, change = -1000;
  let width, height, unit, ratio, frame, last = 0, visible = true;
  let touch, preview, over = false, px = 0, py = 0;
  let x = 0, y = 0, vx = 0, vy = 0, spring = 0, speed = 0;
  const start = performance.now();
  let introDone = initial.reduce || window.scrollY > 0;
  let orbit = [];
  if (!introDone) {
    const swatches = canvas.closest('.j-stage').querySelectorAll('.j-baby');
    orbit = [...swatches].map(el => glass('drop',el.style.getPropertyValue('--pigment'),144));
  }
  let hit = -2000, selected = 0, burst = null, loose = null;
  const positions = [];
  const shapes = ['drop','star','heart'];
  let exchange = null;
  function tradePlaces(slot) {
    if (!slot || exchange) return;
    [shapes[0],shapes[slot]] = [shapes[slot],shapes[0]];
    if (!state.reduce) exchange = {slot,start:performance.now()};
    images=paint(state.hex);
    previous=null;
  }
  function splash(i) {
    if (state.reduce || !positions[i]) return;
    selected = i;
    hit = performance.now();
    burst = { ...positions[i], tile:images[3] };
    wake();
  }
  const gazes = Array.from({length:3}, () => ({x:0,y:0}));
  let pointer;
  const point = (e) => {
    pointer = {clientX:e.clientX, clientY:e.clientY};
    const rect = canvas.getBoundingClientRect();
    px = e.clientX - rect.left - width/2;
    py = e.clientY - rect.top - height/2;
  };
  function paint(hex) {
    const hue = hsl(hex).h || 0;
    const tint = delta => formatHex({mode:'hsl', h:hue+delta, s:.93, l:.63});
    return [glass(shapes[0],hex,680),glass(shapes[1],tint(117),256),glass(shapes[2],tint(-80),256),glass('bead',hex,120)];
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    unit = Math.min(height*.38, width*.208);
    ratio = Math.min(2,window.devicePixelRatio || 1);
    canvas.width = Math.round(width*ratio);
    canvas.height = Math.round(height*ratio);
    if (pointer) point(pointer);
    wake();
  }
  function wake() {
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (!visible || !unit) return;
    const dt = clamp((now-last)/16.667,.25,2);
    last = now;
    const t = state.reduce ? 0 : now/1000;
    const u = unit, spread = Math.min(width*.37,u*2.7);
    const dx = touch ? clamp(px-touch.x,-width*.28,width*.28) : 0;
    const dy = touch ? clamp(py-touch.y,-u*.3,u*.3) : 0;
    vx = (vx+(dx-x)*.14*dt)*Math.pow(.76,dt);
    vy = (vy+(dy-y)*.14*dt)*Math.pow(.76,dt);
    x += vx*dt;
    y += vy*dt;
    if (state.reduce) { x=dx; y=dy; vx=vy=0; }
    speed = (speed+((touch ? .13 : 0)-spring)*.16*dt)*Math.pow(.8,dt);
    spring += speed*dt;
    const bounce = state.reduce ? 0 : clamp(spring,-.18,.24);
    const fade = state.reduce ? 1 : clamp((now-change)/420,0,1);
    ctx.setTransform(ratio,0,0,ratio,width*ratio/2,height*ratio/2);
    ctx.clearRect(-width/2,-height/2,width,height);
    const age = now-hit;
    const intro = introDone || state.reduce ? 1 : clamp((now-start)/1250,0,1);
    if (intro < 1) {
      // A single revolution gathers back into the subject as the palette appears.
      const energy = Math.sin(Math.PI * intro);
      for (let j=0; j<orbit.length; j++) {
        const a = tau * (j / orbit.length + intro * .92);
        const size = u * (.13 + .09*Math.sin(a)) * energy;
        ctx.save();
        ctx.translate(Math.cos(a)*spread*energy,Math.sin(a)*u*energy);
        ctx.rotate(.35*Math.cos(a));
        ctx.drawImage(orbit[j],-size,-size,size*2,size*2);
        ctx.scale(size/110,size/110);
        face(ctx,0,0,false,true);
        ctx.restore();
      }
    } else if (!introDone) {
      introDone=true;
      orbit=[];
    }
    const unfold = 1 - (1-intro)**3 * Math.cos(intro*10);
    // The selected shape takes the central place while the old one arcs behind it.
    const turn = exchange && !state.reduce ? clamp((now-exchange.start)/660,0,1) : 1;
    const blend = .5 - Math.cos(Math.PI*turn)*.5;
    const pieces = [
      [3,-spread*.71,-u*.86,.095],[3,spread*.66,u*.67,.14],[3,spread*1.12,-u*.78,.065],
      [1,-spread*unfold,u*.23,.37],[2,spread*unfold,-u*.15,.41],[0,x,y,1],
    ];
    if (exchange) {
      const middle = pieces[5], side = pieces[2+exchange.slot];
      for(let k=1; k<=3; k++){
        const delta = (side[k]-middle[k])*(1-blend);
        middle[k]+=delta;
        side[k]-=delta;
      }
      const arc = Math.sin(Math.PI*turn)*u;
      middle[2]-=arc*.5;
      side[2]+=arc*.45;
      if(turn===1) exchange=null;
    }
    // Stretch a neck of pigment from the origin until surface tension breaks.
    if (!state.reduce && touch && Math.abs(x)>u*.45 && !loose) {
      const sign = Math.sign(x);
      const d = Math.abs(x)/u;
      const neck = Math.max(.025, .22 - d*.12);
      ctx.save();
      ctx.scale(sign*u,u);
      ctx.fillStyle = preview || state.hex;
      ctx.beginPath();
      ctx.moveTo(0,-.19);
      ctx.bezierCurveTo(d*.42,-neck,d*.82,y/u-neck,d,y/u-.55);
      ctx.lineTo(d,y/u+.55);
      ctx.bezierCurveTo(d*.82,y/u+neck,d*.42,neck,0,.19);
      ctx.fill();
      ctx.restore();
      ctx.drawImage(images[3],-u*.24,-u*.24,u*.48,u*.48);
      if (d>1.18) loose = {time:now};
    }
    if (loose) {
      const f = clamp((now-loose.time)/680,0,1);
      const radius = .24*u*(1-f*f);
      ctx.drawImage(images[3],x*f-radius,y*f-Math.sin(f*Math.PI)*.64*u-radius,2*radius,2*radius);
      if(f===1 && !touch) loose=null;
    }
    if (burst && age < 740 && !state.reduce) {
      const f = age/740;
      for (let n=0;n<11;n++) {
        const a = tau*n/11 + .21;
        const dist = burst.r*(.78+(.9+n%3*.33)*(1-(1-f)**3));
        const size = (4+n%4*2)*(1-f*f);
        ctx.drawImage(burst.tile,burst.bx+dist*Math.cos(a)-size,
          burst.cy+dist*Math.sin(a)+u*f*f*.65-size,size*2,size*2);
      }
    }
    for (const [i,bx,by,scale] of pieces) {
      const progress = clamp((age-(i===selected ? 0 : 85))/650,0,1);
      const hop = state.reduce ? 0 : Math.sin(progress*Math.PI*2)*((1-progress)**2);
      const active = i===selected;
      const r = u*scale*(i ? Math.max(.01,unfold) : .55+.45*unfold);
      const shift = Math.sin(t*1.9+bx*.01+i);
      const cy = by + u*(i ? .07 : .047)*shift - u*hop*(active ? .46 : .16);
      if (i!==3) positions[i] = {bx,cy,r};
      ctx.save();
      if (i!==3) {
        ctx.save();
        ctx.translate(bx,u*1.06);
        ctx.scale(r*1.03,r*.115);
        const shade=ctx.createRadialGradient(0,0,0,0,0,1);
        shade.addColorStop(0,state.dark?'#0007':'#33143242');
        shade.addColorStop(1,'#31153000');
        ellipse(ctx,0,0,1,1,shade);
        ctx.restore();
      }
      ctx.translate(bx,cy);
      const angle = i===1 ? -.26+.1*shift : i===2 ? .26+.11*shift : i===0 ? clamp(vx*.006,-.24,.24)+.042*shift : 0;
      ctx.rotate(angle + (i ? (1-unfold)*(i===1 ? -2 : 2) : 0));
      const stretch = (i ? 1 : 1+bounce+.015*shift) - hop*(active ? .26 : .14);
      ctx.scale(r/100*stretch,r/100/stretch);
      if (previous && fade<1) ctx.drawImage(previous[i],-110,-110,220,220);
      ctx.globalAlpha=fade;
      ctx.drawImage(images[i],-110,-110,220,220);
      ctx.globalAlpha=1;
      if (i !== 3) {
        // Convert the cursor to this character's local axes, including tilt.
        const dx = px - bx, dy = py - cy;
        const distance = Math.hypot(dx, dy, r * .62);
        const tx = over ? (dx*Math.cos(angle) + dy*Math.sin(angle)) / distance : 0;
        const ty = over ? (dy*Math.cos(angle) - dx*Math.sin(angle)) / distance : 0;
        const gaze = gazes[i];
        const follow = state.reduce ? 1 : 1 - Math.pow(.7,dt);
        gaze.x += (tx - gaze.x) * follow;
        gaze.y += (ty - gaze.y) * follow;
        face(ctx,gaze.x,gaze.y,(t+i*.7)%4.3>4.15,!!touch || (active && age<460));
      }
      ctx.restore();
    }
    if (fade===1) previous=null;
    if(!state.reduce || fade<1) wake();
  }
  const events = new AbortController();
  const listen = (name, fn) => canvas.addEventListener(name,fn,{signal:events.signal});
  const options = {signal:events.signal, passive:true};
  const resetGaze = () => {
    pointer = null;
    over = false;
    wake();
  };
  function skipIntro() {
    introDone = true;
    orbit = [];
  }
  window.addEventListener('keydown',e=>{ if(e.key==='Escape') skipIntro(); },options);
  window.addEventListener('pointerdown',skipIntro,options);
  window.addEventListener('blur',resetGaze,options);
  document.documentElement.addEventListener('pointerleave',resetGaze,options);
  window.addEventListener('scroll',()=>{
    if (pointer && visible && !touch) {
      point(pointer);
      wake();
    }
  },options);
  window.addEventListener('pointermove',e=>{
    if ((!visible && !touch) || !e.isPrimary || (touch && touch.id !== e.pointerId)) return;
    point(e);
    over=true;
    if(touch && Math.abs(px-touch.x)>6){
      const hue = touch.hue+(px-touch.x)*540/width;
      const next = formatHex({mode:'hsl',h:hue,s:.89,l:.56});
      if(next!==preview && performance.now()-touch.last>32) {
        preview=next;
        images=paint(next);
        previous=null;
        touch.last=performance.now();
      }
    }
    wake();
  },options);
  listen('pointerdown',e=>{
    if(e.button!==0 || touch) return;
    point(e);
    selected = positions.findIndex(p => Math.hypot(px-p.bx,py-p.cy) < p.r*1.14);
    if(selected < 0) selected = 0;
    canvas.setPointerCapture(e.pointerId);
    touch={x:px,y:py,hue:hsl(state.hex).h||0,last:-100,id:e.pointerId};
    speed=.1;
    wake();
  });
  function end(e) {
    if(!touch || touch.id!==e.pointerId) return;
    const tap=Math.hypot(px-touch.x,py-touch.y)<7;
    touch=null;
    if(e.type==='pointerup' && preview) callbacks.current.pick(preview.toUpperCase());
    else if(e.type==='pointerup' && tap) {
      splash(selected);
      tradePlaces(selected);
      callbacks.current.random();
    }
    else images=paint(state.hex);
    preview=null;
    if (e.pointerType === 'touch' || e.type === 'pointercancel') resetGaze();
    speed=-.085;
    wake();
  }
  listen('pointerup',end);
  listen('pointercancel',end);
  listen('lostpointercapture',end);
  const size = new ResizeObserver(resize);
  const observer = new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible) wake();
  });
  images=paint(initial.hex);
  size.observe(canvas);
  observer.observe(canvas);
  resize();
  return {
    absorb(button, pigment) {
      if (state.reduce) return;
      const a = button.getBoundingClientRect();
      const b = canvas.getBoundingClientRect();
      const seed = button.querySelector('.j-bean').cloneNode(true);
      seed.classList.add('j-leap');
      Object.assign(seed.style,{left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px'});
      seed.style.setProperty('--pigment',pigment);
      document.body.append(seed);
      const dx = b.left+b.width/2-a.left-a.width/2;
      const dy = b.top+b.height/2-a.top-a.height/2;
      const jump = seed.animate([
        {transform:'scale(1.2,.7)'},
        {transform:'translate('+dx*.48+'px,'+(dy*.78-60)+'px) rotate(35deg) scale(.84,1.26)', offset:.5},
        {transform:'translate('+dx+'px,'+dy+'px) scale(.25)'}
      ],{duration:430,easing:'ease-in-out'});
      jump.onfinish = jump.oncancel = () => {
        seed.remove();
        if(!events.signal.aborted) splash(0);
      };
    },
    update(next){
      if(state.hex!==next.hex){
        if (performance.now()-hit>500 && positions[0]) splash(0);
        previous=images;
        images=paint(next.hex);
        change=performance.now();
        speed=.08;
      }
      state=next;
      wake();
    },
    dispose(){
      events.abort();
      size.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
    }
  };
}

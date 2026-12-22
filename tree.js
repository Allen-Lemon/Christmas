(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stage = $('stage');
  const pine = $('pine').getContext('2d');
  const sky = $('sky').getContext('2d');
  const lights = $('lights').getContext('2d');
  const motion = $('motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = 2 * Math.PI;
  const { sin, cos } = Math;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  let seed = 2525;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const range = (a, b) => a + (b - a) * random();
  const pick = list => list[Math.floor(random() * list.length)];
  let width, height, size, cx, cy, skyW, skyH;
  let yaw = 0, pitch = .028, zoom = 1, time = 0;
  let running = !reduced.matches, active = true, dirty = true, frame, last = 0;

  function sprite(n, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = n;
    paint(canvas.getContext('2d'));
    return canvas;
  }
  function disc(ctx, x, y, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.arc(x,y,r,0,tau); ctx.fill();
  }
  function stamp(ctx, image, x, y, w, h = w) {
    ctx.drawImage(image,x-w/2,y-h/2,w,h);
  }
  function light(color) {
    return sprite(80,c => {
      const g=c.createRadialGradient(40,40,0,40,40,40);
      g.addColorStop(0,'white'); g.addColorStop(.09,'#f0ffff'); g.addColorStop(.2,color);
      g.addColorStop(.45,color+'59'); g.addColorStop(1,color+'00');
      disc(c,40,40,40,g);
    });
  }
  const ice = light('#41dcff'), iris = light('#9b66ff'), pink = light('#ff67d6'), sun = light('#ffca77');
  const glint = sprite(128,c => {
    stamp(c,ice,64,64,110);
    c.fillStyle='#fff'; c.beginPath();
    for(let i=0;i<8;i++) {
      const r=i%2?5:64;
      c.lineTo(64+r*sin(i*tau/8),64+r*cos(i*tau/8));
    }
    c.closePath(); c.fill();
  });
  const star = sprite(256,c => {
    const vertices=Array.from({length:10},(_,i)=>{
      const a=i*tau/10, r=i%2?57:121;
      return [128+r*sin(a),132-r*cos(a)];
    });
    for(let i=0;i<10;i++) {
      const a=vertices[i], b=vertices[(i+1)%10];
      const g=c.createLinearGradient(128,132,...(i%2?b:a));
      g.addColorStop(0,i%2?'#ffa8e5':'#fff'); g.addColorStop(1,i%2?'#ff8a72':'#ffe386');
      c.fillStyle=g;c.strokeStyle='#fff7da';c.lineWidth=2;
      c.beginPath();c.moveTo(128,132);c.lineTo(...a);c.lineTo(...b);c.closePath();c.fill();c.stroke();
    }
  });
  function bauble(color, shade) {
    return sprite(80,c => {
      const g=c.createRadialGradient(27,20,1,34,32,47);
      g.addColorStop(0,'#ffffff');g.addColorStop(.27,color);g.addColorStop(.75,shade);g.addColorStop(1,color);
      disc(c,40,40,37,g);
      c.strokeStyle='#edffffbd';c.lineWidth=2;c.stroke();
      disc(c,26,19,6,'white');disc(c,58,57,3,'#faf4ff');
    });
  }
  const globes=[bauble('#ff8bdb','#790d68'),bauble('#7feaff','#17369b'),bauble('#ffe3a8','#b85e37')];
  const flakes=Array.from({length:385},()=>({x:random(),y:random(),r:range(.35,1.7),speed:range(2,15),phase:random()*tau}));
  function atmosphere() {
    sky.clearRect(0,0,skyW,skyH);
    const n=Math.min(flakes.length,Math.ceil(skyW*skyH/1900));
    for(let i=0;i<n;i++) {
      const p=flakes[i];
      const x=p.x*skyW+10*sin(time*.33+p.phase), y=((p.y*skyH+time*p.speed)%(skyH+10))-5;
      sky.globalAlpha=.5+.36*sin(time*1.3+p.phase);
      if(i%13===0) stamp(sky,glint,x,y,p.r*12);
      else if(i%5===0) stamp(sky,iris,x,y,p.r*8);
      else disc(sky,x,y,p.r*.75,'#e1ebff');
    }
    sky.globalAlpha=1;
  }

  // All tiers, garlands and photo anchors share the same camera and perspective.
  const world=[], bulbs=[];
  const level=t=>-.356+.68*t;
  const radius=t=>.014+.307*t;
  function point(a,r,y,w,image,alpha=1,twinkle=false) {
    world.push({x:r*sin(a), z:r*cos(a), y, w, image, alpha, twinkle, phase:random()*tau});
  }
  // Branches are little fans of points that get brighter at their tips.
  for(let j=0;j<13;j++) {
    const t=.06+.078*j, n=9+2*j;
    const offset=range(0,tau);
    for(let b=0;b<n;b++) {
      const a=offset+(b+random()*.3)*tau/n;
      const len=radius(t)*range(.89,1.06);
      for(let i=0;i<15;i++) {
        const f=random();
        const y=level(t)-(.08+.055*t)*(1-f)+range(-.012,.012);
        const r=len*(.22+.78*f);
        const color=pick([ice,ice,ice,iris,iris,pink]);
        point(a+range(-.14,.14),r,y,range(.004,.025),color,range(.2,.68),i%9===0);
      }
    }
  }
  // A double helix of fine lights winds around the tree.
  for(let i=0;i<=900;i++) {
    const t=.015+.97*i/900, a=t*4.15*tau-2.3;
    const r=radius(t)*1.08+.015, y=level(t);
    const color=sin(a*.49)>.2 ? pink : ice;
    point(a,r,y,i%10===0?.041:.013,color,.92,i%10===0);
    if(i%2===0) point(a+.02,r+.006,y-.012,.008,iris,.84);
    if(i%3===0) point(a+range(-.06,.06),r+range(-.015,.015),y+range(-.017,.017),range(.005,.015),color,.72);
  }
  for(let i=0;i<72;i++) {
    const t=range(.09,.99);
    point(i*2.4,radius(t)*1.07+.007,level(t),range(.012,.026)*(t+.6),pick(globes));
  }
  const dust=Array.from({length:210},()=>{
    const t=random();
    return {x:(radius(t)+range(.035,.18))*(random()<.5?1:-1),y:level(t),phase:random()*tau,r:range(.004,.025)};
  });
  function base(s) {
    const y=cy+s*.379;
    const r=Math.min(s*.423,width*.48);
    const gradient=pine.createLinearGradient(cx-r,y,cx+r,y);
    gradient.addColorStop(0,'#49e7ff');gradient.addColorStop(.42,'#9e9aff');gradient.addColorStop(1,'#ff8bf2');
    stamp(pine,iris,cx,y,2.05*r,.15*s);
    for(let i=0;i<4;i++) {
      pine.beginPath();pine.ellipse(cx,y,r*(1-i*.097),s*(.06-.006*i),0,0,tau);
      pine.lineWidth=i===1?1.4:.7;pine.strokeStyle=gradient;pine.globalAlpha=i===1?.9:.4;
      pine.setLineDash(i===2?[2,5]:[]);pine.stroke();
    }
    pine.setLineDash([]);pine.globalAlpha=1;
    for(let i=0;i<6;i++) {
      const a=i*tau/6+yaw;
      stamp(pine,i%2?ice:pink,cx+r*.9*sin(a),y+s*.054*cos(a),.059*s,.015*s);
    }
  }
  const slots=[
    [.245,-.24],[.485,-.8],[.418,.85],[.739,-.93],[.79,.94],[.822,-.06]
  ];
  const anchors=slots.concat(slots.map(([t,a])=>[t,a+Math.PI])).map(([t,a])=>{
    const r=radius(t)+.033;
    return {x:r*sin(a), y:level(t), z:r*cos(a), a};
  });
  function project(o,s,C,S,cp,sp) {
    const z=o.z*C-o.x*S;
    o.depth=z*cp-o.y*sp;
    o.k=2.7/(2.7-o.depth);
    o.x2=cx+(o.x*C+o.z*S)*o.k*s;
    o.y2=cy+(o.y*cp+z*sp)*o.k*s;
  }
  function placePhotos(s,C,S,cp,sp) {
    const nodes=$('ornaments').children;
    const placed=[];
    for(let i=0;i<nodes.length;i++) {
      const o=anchors[i], el=nodes[i];
      const facing=cos(o.a+yaw);
      if(facing<.03) { el.hidden=true; continue; }
      project(o,s,C,S,cp,sp);
      const side=clamp(s*.086*o.k*(.78+.22*facing),30,104);
      const target=Math.max(48,side);
      const {x2:x,y2:y}=o;
      // Keep a finger-sized hit area even when a bauble is small or turns away.
      if(x<0 || x>width || y<0 || y>height || placed.some(p=>Math.hypot(p.x-x,p.y-y)<(p.target+target)*.5)) {
        el.hidden=true; continue;
      }
      placed.push({x,y,target});
      el.hidden=false;
      el.style.setProperty('--side',side+'px');
      el.style.transform=`translate3d(${x-target/2}px,${y-target/2}px,0) rotate(${sin(o.a+yaw)*7}deg)`;
      el.style.opacity=clamp(facing*3,.36,1);
    }
  }
  function drawPine() {
    dirty=false;
    bulbs.length=0;
    const s=size*zoom, C=cos(yaw), S=sin(yaw), cp=cos(pitch), sp=sin(pitch);
    pine.clearRect(0,0,width,height);
    base(s);
    for(const o of world) project(o,s,C,S,cp,sp);
    world.sort((a,b)=>a.depth-b.depth);
    for(const o of world) {
      const w=o.w*o.k*s;
      if(o.x2 < -w || o.x2 > width+w || o.y2 < -w || o.y2 > height+w) continue;
      pine.globalAlpha=o.alpha*clamp(.68+2*o.depth,.18,1);
      stamp(pine,o.image,o.x2,o.y2,w);
      if(o.twinkle && o.depth>0) bulbs.push(o);
    }
    pine.globalAlpha=1;
    const y=cy-.406*s*cp;
    stamp(pine,pink,cx,y,s*.31);stamp(pine,sun,cx,y,s*.22);
    stamp(pine,star,cx,y,s*.122*(.9+.1*cos(yaw*2)),s*.124);
    placePhotos(s,C,S,cp,sp);
  }
  function twinkle() {
    lights.clearRect(0,0,width,height);
    lights.globalCompositeOperation='lighter';
    const s=size*zoom;
    for(const d of dust) {
      lights.globalAlpha=.46+.37*sin(time*1.6+d.phase);
      stamp(lights,d.r>.022?glint:iris,cx+s*(d.x+.012*cos(time*.7+d.phase)),cy+s*(d.y+.015*sin(time*.55+d.phase)),s*d.r);
    }
    for(const o of bulbs) {
      const f=(.5+.5*sin(o.phase+time*2.5))**3;
      lights.globalAlpha=f*.78;
      if(f>.06) stamp(lights,glint,o.x2,o.y2,o.w*s*1.65);
    }
    lights.globalAlpha=.64+.25*sin(time*2);
    stamp(lights,glint,cx,cy-.406*s*cos(pitch),s*.21);
    lights.globalAlpha=1;
  }
  function render(now) {
    frame=0;
    if(!active || document.hidden) return;
    if(!dirty && now-last<32) { schedule(); return; }
    if(running) time+=Math.min((now-last)/1000,.08);
    last=now;
    if(dirty) drawPine();
    atmosphere(); twinkle();
    if(running) schedule();
  }
  function schedule() { if(!frame) frame=requestAnimationFrame(render); }
  function invalidate() { dirty=true; schedule(); }
  function resize() {
    const dpr=Math.min(devicePixelRatio||1,2);
    for(const ctx of [sky,pine,lights]) {
      const canvas=ctx.canvas;
      const {width:w,height:h}=canvas.getBoundingClientRect();
      canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      if(ctx===sky) {skyW=w; skyH=h;} else {width=w; height=h;}
    }
    size=Math.min(height*.992,width*1.13);
    cx=width*.5;cy=height*.51;
    invalidate();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(stage); observer.observe(document.body);
  document.addEventListener('visibilitychange',invalidate);
  document.addEventListener('card-overlay',e=>{active=!e.detail; if(active) invalidate();});
  function setMotion(on) {
    running=on;
    motion.title=on?'暂停动画':'播放动画';
    motion.setAttribute('aria-label',motion.title);
    motion.querySelector('use').setAttribute('href',on?'#pause':'#play');
    invalidate();
  }
  motion.onclick=()=>setMotion(!running);
  reduced.addEventListener('change',()=>setMotion(!reduced.matches));
  setMotion(!reduced.matches);

  function magnify(factor) {zoom=clamp(zoom*factor,.65,2.6); invalidate();}
  function rotate(x,y=0) {yaw+=x; pitch=clamp(pitch+y,-.24,.2); invalidate();}
  function reset() {yaw=0; pitch=.028; zoom=1; invalidate();}
  document.addEventListener('card-photos',reset);
  $('in').onclick=()=>magnify(1.2);
  $('out').onclick=()=>magnify(1/1.2);
  $('spin').onclick=()=>rotate(Math.PI/6);
  $('reset').onclick=reset;
  stage.addEventListener('keydown',e=>{
    if(e.ctrlKey || e.metaKey || e.altKey) return;
    const keys={ArrowLeft:()=>rotate(-.2),ArrowRight:()=>rotate(.2),ArrowUp:()=>rotate(0,-.07),ArrowDown:()=>rotate(0,.07),'+':()=>magnify(1.1),'=':()=>magnify(1.1),'-':()=>magnify(1/1.1),Home:reset};
    if(Object.hasOwn(keys,e.key)) {e.preventDefault(); keys[e.key]();}
  });
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    magnify(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-100,100)*.002));
  },{passive:false});
  // Capture on the pressed element, not the stage: a tap must still click its photo.
  const fingers=new Map();
  let start, dragged=false;
  stage.onpointerdown=e=>{
    if(e.button!==0 || fingers.size>=2) return;
    e.target.setPointerCapture(e.pointerId);
    if(fingers.size===0) {start=e; dragged=false;} else dragged=true;
    fingers.set(e.pointerId,e);
  };
  stage.onpointermove=e=>{
    const prev=fingers.get(e.pointerId);
    if(!prev) return;
    if(!dragged && Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<7) return;
    dragged=true;
    fingers.set(e.pointerId,e);
    if(fingers.size===2) {
      const other=[...fingers.values()].find(t=>t.pointerId!==e.pointerId);
      const distance=t=>Math.max(10,Math.hypot(other.clientX-t.clientX,other.clientY-t.clientY));
      magnify(distance(e)/distance(prev));
    } else rotate((e.clientX-prev.clientX)*5/size,(e.clientY-prev.clientY)*1.3/size);
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>fingers.delete(e.pointerId);
  stage.addEventListener('click',e=>{if(dragged && e.detail>0) e.stopPropagation();},true);
  resize();
})();

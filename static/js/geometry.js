// Coordinates and products are kept at full precision. Round only at display time.
export const TAU = Math.PI * 2;
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const onCircle = angle => ({x: Math.cos(angle), y: Math.sin(angle)});
export const initialPoints = () => [-2.28, -.45, .9, 2.6].map(onCircle);
export function products([a,b,c,d],scale=1) {
  const lengths = {AB:distance(a,b)*scale, BC:distance(b,c)*scale, CD:distance(c,d)*scale, AD:distance(a,d)*scale, AC:distance(a,c)*scale, BD:distance(b,d)*scale};
  const left=lengths.AC*lengths.BD, first=lengths.AB*lengths.CD, second=lengths.AD*lengths.BC;
  return {lengths, left, right:first+second, first, second, gap:first+second-left};
}
export function construction(points) {
  const a=points[0], c=points[2];
  const m=products(points);
  const t=m.lengths.AB*m.lengths.CD/(m.lengths.BD*m.lengths.AC);
  return {x:a.x+(c.x-a.x)*t, y:a.y+(c.y-a.y)*t, t};
}
// K for the direct similarity △ABK ∼ △DBC (A↔D, B↔B, K↔C).
// For a convex quadrilateral this K need not lie on AC; it does exactly when
// the four vertices are concyclic, which is the converse of Ptolemy's theorem.
export function similarityPoint(points) {
  const [a,b,c,d]=points;
  const ax=a.x-b.x, ay=a.y-b.y, dx=d.x-b.x, dy=d.y-b.y;
  const den=dx*dx+dy*dy;
  const zx=(ax*dx+ay*dy)/den, zy=(ay*dx-ax*dy)/den;
  const cx=c.x-b.x, cy=c.y-b.y;
  return {x:b.x+zx*cx-zy*cy, y:b.y+zx*cy+zy*cx};
}
export function distanceToSegment(p,a,c) {
  const vx=c.x-a.x, vy=c.y-a.y, len2=vx*vx+vy*vy;
  const t=len2?Math.max(0,Math.min(1,((p.x-a.x)*vx+(p.y-a.y)*vy)/len2)):0;
  return {distance:Math.hypot(p.x-(a.x+vx*t),p.y-(a.y+vy*t)), t};
}
export function projectDistinctToCircle(points) {
  // Keep A–D identities while restoring a distinct positive circular order.
  const first=Math.atan2(points[0].y,points[0].x),angles=[first];
  for(let i=1;i<4;i++){
    let angle=Math.atan2(points[i].y,points[i].x);
    while(angle<first)angle+=TAU;
    angles.push(Math.max(angles[i-1]+.055,Math.min(first+TAU-.055*(4-i),angle)));
  }
  return angles.map(onCircle);
}
export function angleAt(a,b,c) {
  const u={x:a.x-b.x,y:a.y-b.y},v={x:c.x-b.x,y:c.y-b.y};
  return Math.acos(Math.max(-1,Math.min(1,(u.x*v.x+u.y*v.y)/(Math.hypot(u.x,u.y)*Math.hypot(v.x,v.y)))));
}
export function presetPoints(name) {
  if(name==='square') return [-3*Math.PI/4,-Math.PI/4,Math.PI/4,3*Math.PI/4].map(onCircle);
  if(name==='rectangle') return [{x:-.6,y:-.8},{x:.6,y:-.8},{x:.6,y:.8},{x:-.6,y:.8}];
  if(name==='template25') return [{x:-1,y:0},{x:-.8432,y:-.5376},{x:1,y:0},{x:-.28,y:.96}];
  return [-2.05,-1.09,.45,Math.PI-.45].map(onCircle);
}
// Keep vertex identity and cyclic order stable, including across the -π/π seam.
export function constrainedPoint(points,index,q,snap=false) {
  const current=Math.atan2(points[index].y,points[index].x);
  const previous=Math.atan2(points[(index+3)%4].y,points[(index+3)%4].x);
  const next=Math.atan2(points[(index+1)%4].y,points[(index+1)%4].x);
  let low=current-((current-previous+TAU)%TAU)+.055;
  let high=current+((next-current+TAU)%TAU)-.055;
  let target=Math.atan2(q.y,q.x);
  if(snap)target=Math.round(target/(Math.PI/36))*(Math.PI/36);
  while(target-current>Math.PI)target-=TAU;
  while(target-current<-Math.PI)target+=TAU;
  return onCircle(Math.max(low,Math.min(high,target)));
}
export function isStrictConvex(points) {
  const crosses=points.map((a,i)=>{const b=points[(i+1)%4],c=points[(i+2)%4];return (b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);});
  return (crosses.every(x=>x>1e-4)||crosses.every(x=>x< -1e-4)) && points.every((a,i)=>points.every((b,j)=>i===j||distance(a,b)>.045));
}
export function convexMove(points,index,q){
  const valid=t=>isStrictConvex(points.map((p,i)=>i===index?t:p));
  if(valid(q))return q;
  const p=points[index];let low=0,high=1;for(let i=0;i<40;i++){const t=(low+high)/2;valid({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t})?low=t:high=t;}
  return {x:p.x+(q.x-p.x)*low,y:p.y+(q.y-p.y)*low};
}
const NS='http://www.w3.org/2000/svg';
const letters=['A','B','C','D'];
function element(name,attrs={},text='') {const e=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text)e.textContent=text;return e;}
const screen=p=>({x:280+167*p.x,y:220+167*p.y});
const coords=p=>`${screen(p).x},${screen(p).y}`;
function arc(a,b,c,r=25) {
  const o=screen(b);let start=Math.atan2(a.y-b.y,a.x-b.x),end=Math.atan2(c.y-b.y,c.x-b.x);let diff=((end-start+Math.PI*3)%TAU)-Math.PI;
  return `M${o.x+r*Math.cos(start)},${o.y+r*Math.sin(start)} A${r},${r} 0 0 ${diff>0?1:0} ${o.x+r*Math.cos(start+diff)},${o.y+r*Math.sin(start+diff)}`;
}
// Spread text labels when neighbouring vertices approach each other.
export function spreadLabels(positions,minGap=27){
  const out=positions.map(p=>({...p}));
  for(let pass=0;pass<12;pass++)for(let i=0;i<out.length;i++)for(let j=i+1;j<out.length;j++){
    const dx=out[j].x-out[i].x,dy=out[j].y-out[i].y,d=Math.hypot(dx,dy)||.001;
    if(d<minGap){const push=(minGap-d)/2+.1,ux=d===.001?1:dx/d,uy=d===.001?0:dy/d;out[i].x-=ux*push;out[i].y-=uy*push;out[j].x+=ux*push;out[j].y+=uy*push;}
  }
  return out;
}
export class Diagram {
  constructor(root) {
    this.root=root;this.svg=root.querySelector('svg');this.points=initialPoints();this.mode=root.dataset.mode;this.proof=root.dataset.proof==='true';this.step=0;this.free=false;this.freeD=false;this.visible={sides:this.mode==='playground',diagonals:true,angles:false};this.frame=0;this.dragPoint=null;this.animation=null;this.digits=4;this.snap=false;this.history=[];this.future=[];
    this.setup();this.render();root.querySelector('.reset').addEventListener('click',()=>this.reset());
  }
  setup() {
    const s=this.svg;
    for(let x=40;x<=520;x+=24)for(let y=28;y<=412;y+=24)s.append(element('circle',{cx:x,cy:y,r:.8,class:'grid-dot','aria-hidden':'true'}));
    s.append(element('circle',{cx:280,cy:220,r:167,class:'orbit'}));
    this.fill=element('polygon',{class:'shape-fill'});s.append(this.fill);
    this.highlightLayer=element('g');s.append(this.highlightLayer);
    this.lines={};this.labels={};
    for(const [name,color] of [['AB','teal'],['BC','amber'],['CD','teal'],['AD','amber'],['AC','blue'],['BD','purple']]){
      const line=element('line',{class:`${name==='AC'||name==='BD'?'diagonal':'side'} ${color}`});s.append(line);this.lines[name]=line;
      const label=element('text',{class:`length-label ${color}`,'text-anchor':'middle','aria-hidden':'true'});s.append(label);this.labels[name]=label;
    }
    this.proofLayer=element('g');s.append(this.proofLayer);
    this.angles=element('g');s.append(this.angles);
    this.vertices=letters.map((letter,i)=>{
      const g=element('g',{class:'vertex',tabindex:0,role:'button','aria-label':`Move point ${letter} using arrow keys`,'data-point':letter});
      // Radius is adjusted on resize so the hit target remains >=44 CSS pixels.
      g.append(element('circle',{r:27,class:'hit'}),element('circle',{r:5,class:'visible'}),element('text',{'text-anchor':'middle',class:'vertex-label'},letter));
      g.addEventListener('pointerdown',e=>{e.preventDefault();this.cancelAnimation();this.remember();g.setPointerCapture(e.pointerId);this.dragPoint=this.points[i];g.classList.add('dragging');g.focus({preventScroll:true});});
      g.addEventListener('pointermove',e=>{if(this.dragPoint&&g.hasPointerCapture(e.pointerId)){this.move(this.dragPoint,this.pointer(e),this.snap);}});
      const stop=()=>{this.dragPoint=null;g.classList.remove('dragging');};g.addEventListener('pointerup',stop);g.addEventListener('pointercancel',stop);g.addEventListener('lostpointercapture',stop);
      g.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();this.cancelAnimation();this.remember();const p=this.points[i],delta=e.altKey?Math.PI/1800:e.shiftKey?.09:.025;if(this.free||(this.freeD&&i===3)){const q={...p};if(e.key==='ArrowLeft')q.x-=delta;if(e.key==='ArrowRight')q.x+=delta;if(e.key==='ArrowUp')q.y-=delta;if(e.key==='ArrowDown')q.y+=delta;this.move(p,q);}else{const t=Math.atan2(p.y,p.x)+(['ArrowRight','ArrowDown'].includes(e.key)?delta:-delta);this.move(p,onCircle(t));}});
      s.append(g);return g;
    });
    this.resize=new ResizeObserver(()=>{const box=this.svg.getBoundingClientRect();const scale=Math.max(.01,Math.min(box.width/560,box.height/440));const r=Math.max(23,22/scale);this.vertices.forEach(g=>g.querySelector('.hit').setAttribute('r',r));});this.resize.observe(this.svg);
  }
  pointer(e){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(this.svg.getScreenCTM().inverse());return{x:(p.x-280)/167,y:(p.y-220)/167};}
  cancelAnimation(){if(this.animation)cancelAnimationFrame(this.animation);this.animation=null;}
  move(p,q,snap=false) {
    let x=q.x,y=q.y;const index=this.points.indexOf(p);
    if(this.free){x=Math.max(-1.4,Math.min(1.4,x));y=Math.max(-1.04,Math.min(1.04,y));}
    else if(this.freeD&&index===3){x=Math.max(-1.3,Math.min(1.3,x));y=Math.max(-1.05,Math.min(1.05,y));}
    else {const constrained=constrainedPoint(this.points,index,q,snap);x=constrained.x;y=constrained.y;}
    // Avoid coincident vertices: the proof needs positive side and diagonal lengths.
    if(this.points.some(other=>other!==p&&Math.hypot(other.x-x,other.y-y)<.045))return;
    if(this.freeD){const safe=convexMove(this.points,index,{x,y});x=safe.x;y=safe.y;}
    p.x=x;p.y=y;
    this.queue();
  }
  queue(){if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.render();});}
  snapshot(){return {points:this.points.map(p=>({...p})),scale:this.scale||1,free:this.free,freeD:this.freeD};}
  remember(){this.history.push(this.snapshot());if(this.history.length>60)this.history.shift();this.future=[];}
  restore(state){this.cancelAnimation();this.points=state.points.map(p=>({...p}));this.scale=state.scale||1;this.free=state.free;this.freeD=state.freeD;this.render();}
  undo(){if(!this.history.length)return;this.future.push(this.snapshot());this.restore(this.history.pop());}
  redo(){if(!this.future.length)return;this.history.push(this.snapshot());this.restore(this.future.pop());}
  reset(){this.remember();this.cancelAnimation();this.scale=1;this.points=initialPoints();if(this.freeD){this.points[3].x*=.55;this.points[3].y*=.55;}this.render();}
  setUnlocked(all,enabled){this.remember();this.cancelAnimation();if(all)this.free=enabled;else this.freeD=enabled;if(!enabled){this.points=projectDistinctToCircle(this.points);}else if(!all){this.points[3].x*=.55;this.points[3].y*=.55;}this.render();}
  preset(name,speed=1){this.remember();this.free=false;this.freeD=false;this.cancelAnimation();this.scale=name==='template25'?12.5:name==='rectangle'?2.5:1;const end=presetPoints(name),start=this.points.map(p=>({...p}));this.lastPreset=name;const duration=(matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('motion-paused'))?0:900*speed;const began=performance.now();const tick=now=>{const t=duration?Math.min(1,(now-began)/duration):1,ease=t*t*(3-2*t);this.points=start.map((p,i)=>{let a=Math.atan2(p.y,p.x),b=Math.atan2(end[i].y,end[i].x);while(b-a>Math.PI)b-=TAU;while(b-a<-Math.PI)b+=TAU;return onCircle(a+(b-a)*ease);});this.render();if(t<1)this.animation=requestAnimationFrame(tick);else this.animation=null;};if(!duration){tick(began);return;}this.animation=requestAnimationFrame(tick);}
  randomise(){this.remember();this.cancelAnimation();const angles=[];for(let i=0;i<4;i++)angles.push(-Math.PI+i*Math.PI/2+.15+Math.random()*1.15);this.points=angles.map(onCircle);this.render();}
  setStep(n,replay=false){this.step=n;this.render();if(replay){this.proofLayer.querySelectorAll('.proof-line,.angle-arc').forEach(path=>path.classList.add('construction-draw'));const layers=[this.proofLayer,this.highlightLayer];layers.forEach(l=>{l.classList.remove('highlight-pop');void l.getBoundingClientRect();l.classList.add('highlight-pop');});}}
  render(){
    const pts=this.points, m=products(pts,this.scale||1);this.metrics=m;const names={A:0,B:1,C:2,D:3};this.fill.setAttribute('points',pts.map(coords).join(' '));
    for(const [name,line]of Object.entries(this.lines)){const i=names[name[0]],j=names[name[1]],a=screen(pts[i]),b=screen(pts[j]);for(const [key,v]of Object.entries({x1:a.x,y1:a.y,x2:b.x,y2:b.y}))line.setAttribute(key,v);const diag=name==='AC'||name==='BD';line.style.display=diag?(this.visible.diagonals?'':'none'):((this.visible.sides||this.mode!=='playground')?'':'none');const label=this.labels[name];let x=(a.x+b.x)/2,y=(a.y+b.y)/2;if(diag){y+=(name==='AC'?15:-12);x+=(name==='AC'?12:-12);}else{const dx=x-280,dy=y-220,d=Math.hypot(dx,dy)||1;x+=dx/d*16;y+=dy/d*16;}label.setAttribute('x',x);label.setAttribute('y',y);label.textContent=`${name} ${m.lengths[name].toFixed(3)}`;label.style.display=(diag?this.visible.diagonals&&this.visible.sides:this.visible.sides)?'':'none';}
    const vertexLabels=spreadLabels(pts.map(q=>{const p=screen(q),d=Math.hypot(q.x,q.y)||1;return{x:p.x+q.x/d*24,y:p.y+q.y/d*24+5};}));
    this.vertices.forEach((g,i)=>{const p=screen(pts[i]);g.setAttribute('transform',`translate(${p.x} ${p.y})`);const t=g.querySelector('text');t.setAttribute('x',vertexLabels[i].x-p.x);t.setAttribute('y',vertexLabels[i].y-p.y);g.setAttribute('aria-label',`Move point ${letters[i]}. ${this.free||(this.freeD&&i===3)?'Free':'On circle'}. Use arrow keys.`);});
    this.angles.replaceChildren();if(this.visible.angles)pts.forEach((b,i)=>{const a=pts[(i+3)%4],c=pts[(i+1)%4],t=angleAt(a,b,c);this.angles.append(element('path',{d:arc(a,b,c,26),class:'angle-arc'}));const p=screen(b);this.angles.append(element('text',{x:p.x-(b.x*42),y:p.y-(b.y*42),class:'angle-label','text-anchor':'middle'},`${(t*180/Math.PI).toFixed(1)}°`));});
    this.renderProof();
    this.root.querySelector('[data-value=left]').textContent=m.left.toFixed(this.digits);this.root.querySelector('[data-value=right]').textContent=m.right.toFixed(this.digits);
    const balanced=Math.abs(m.gap)<1e-9;this.root.querySelector('.equals').textContent=balanced?'=':'≤';this.root.classList.toggle('balanced',balanced);const error=this.root.querySelector('[data-value=error]');error.textContent=balanced?`Δ ${Math.abs(m.gap).toExponential(1)}`:`Gap ${Math.max(0,m.gap).toFixed(4)}`;
    this.root.querySelector('.identity-status').textContent=balanced?'The products agree within 10⁻⁹.':'Equality breaks. The diagonal product is smaller.';this.root.dispatchEvent(new CustomEvent('geometrychange'));
  }
  renderProof(){
    this.proofLayer.replaceChildren();this.highlightLayer.replaceChildren();if(!this.proof||this.step===0)return;
    const [a,b,c,d]=this.points,p=construction(this.points),at=screen(p);this.proofLayer.append(element('path',{d:`M${coords(b)} L${coords(p)}`,class:'proof-line'}),element('circle',{cx:at.x,cy:at.y,r:4,class:'proof-point'}),element('text',{x:at.x+9,y:at.y+20,class:'vertex-label'},'K'));
    // Single arcs (arc1) and double arcs (arc2) mark the two equal-angle pairs.
    const addArc=(x,y,z,color,r=27)=>{const e=element('path',{d:arc(x,y,z,r),class:'angle-arc'});e.style.stroke=`var(--${color})`;this.proofLayer.append(e);if(color==='arc2'){const twin=element('path',{d:arc(x,y,z,r+5),class:'angle-arc'});twin.style.stroke='var(--arc2)';this.proofLayer.append(twin);}};
    if(this.step<=3){addArc(a,b,p,'arc1');addArc(d,b,c,'arc1',36);if(this.step>=2){addArc(b,a,c,'arc2');addArc(b,d,c,'arc2');}}
    if(this.step===4||this.step===5){addArc(a,b,d,'arc1',38);addArc(p,b,c,'arc1',28);addArc(b,d,a,'arc2');addArc(b,c,p,'arc2');}
    if(this.step===3){this.highlightLayer.append(element('polygon',{points:[a,b,p].map(coords).join(' '),class:'proof-highlight pair1'}),element('polygon',{points:[d,b,c].map(coords).join(' '),class:'proof-highlight pair1 ghost'}));}
    if(this.step===5){this.highlightLayer.append(element('polygon',{points:[a,b,d].map(coords).join(' '),class:'proof-highlight pair2 ghost'}),element('polygon',{points:[p,b,c].map(coords).join(' '),class:'proof-highlight pair2'}));}
    if(this.step===6){this.highlightLayer.append(element('path',{d:`M${coords(a)}L${coords(p)}`,stroke:'var(--teal)','stroke-width':6,'stroke-linecap':'round'}),element('path',{d:`M${coords(p)}L${coords(c)}`,stroke:'var(--amber)','stroke-width':6,'stroke-linecap':'round'}));}
  }
}

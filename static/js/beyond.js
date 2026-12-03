// Beyond the circle: build K so that △ABK is directly similar to △DBC.
// D can be dragged inward; K may leave segment AC, and the equality becomes ≤.
import {products,onCircle,similarityPoint,distanceToSegment,isStrictConvex,spreadLabels,TAU} from './geometry.js';

const NS='http://www.w3.org/2000/svg';
const el=(name,attrs={},text='')=>{const n=document.createElementNS(NS,name);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));n.textContent=text;return n;};
const svg=document.querySelector('#beyond-svg');
if(svg){
  const $=s=>document.querySelector(s);
  const cx=280, cy=220, R=150;
  const at=(degrees,r=1)=>({x:cx+R*r*Math.cos(degrees*Math.PI/180),y:cy+R*r*Math.sin(degrees*Math.PI/180)});
  // A, B and C stay on the circle in boundary order; D slides along the C→A arc.
  const fixed=[240,330,60].map(degrees=>at(degrees));
  const [a,b,c]=fixed;
  let dAngle=150, dRadius=1, dragging=false;

  const guide=el('circle',{cx,cy,r:R,class:'beyond-guide'});
  const foot=el('line',{class:'beyond-gap'});
  const lines={
    AB:el('line',{class:'beyond-side'}),BC:el('line',{class:'beyond-side'}),
    CD:el('line',{class:'beyond-side'}),DA:el('line',{class:'beyond-side'}),
    AC:el('line',{class:'beyond-diagonal'}),BD:el('line',{class:'beyond-diagonal'}),
    BK:el('line',{class:'beyond-bk'}),AK:el('line',{class:'beyond-ak'}),KC:el('line',{class:'beyond-kc'})
  };
  const pointNodes={},labels={};
  for(const name of ['A','B','C','D','K']){
    pointNodes[name]=el('circle',{r:name==='K'?5:6,class:`beyond-point beyond-${name.toLowerCase()}`});
    labels[name]=el('text',{class:'beyond-label'},name);
    if(name==='D'){
      pointNodes[name].setAttribute('r','10');
      pointNodes[name].setAttribute('class','beyond-point beyond-d');
      pointNodes[name].setAttribute('tabindex','0');
      pointNodes[name].setAttribute('role','slider');
      pointNodes[name].setAttribute('data-point','D');
      pointNodes[name].setAttribute('aria-label','Point D. Arrow keys move it off the circle.');
      pointNodes[name].setAttribute('aria-valuemin','45');
      pointNodes[name].setAttribute('aria-valuemax','100');
    }
  }
  svg.append(guide,foot,lines.AB,lines.BC,lines.CD,lines.DA,lines.AC,lines.BD,lines.BK,lines.AK,lines.KC,
    pointNodes.A,pointNodes.B,pointNodes.C,pointNodes.K,pointNodes.D,
    labels.A,labels.B,labels.C,labels.D,labels.K);

  const segment=(line,p,q)=>{line.setAttribute('x1',p.x);line.setAttribute('y1',p.y);line.setAttribute('x2',q.x);line.setAttribute('y2',q.y);};
  const fmt=n=>n.toFixed(3);

  function readout(){
    const d=at(dAngle,dRadius);
    const points=[a,b,c,d];
    const k=similarityPoint(points);
    if(!Number.isFinite(k.x)||!Number.isFinite(k.y))return;

    segment(lines.AB,a,b);segment(lines.BC,b,c);segment(lines.CD,c,d);segment(lines.DA,d,a);
    segment(lines.AC,a,c);segment(lines.BD,b,d);segment(lines.BK,b,k);segment(lines.AK,a,k);segment(lines.KC,k,c);
    pointNodes.A.setAttribute('cx',a.x);pointNodes.A.setAttribute('cy',a.y);
    pointNodes.B.setAttribute('cx',b.x);pointNodes.B.setAttribute('cy',b.y);
    pointNodes.C.setAttribute('cx',c.x);pointNodes.C.setAttribute('cy',c.y);
    pointNodes.D.setAttribute('cx',d.x);pointNodes.D.setAttribute('cy',d.y);
    pointNodes.K.setAttribute('cx',k.x);pointNodes.K.setAttribute('cy',k.y);

    const nearest=distanceToSegment(k,a,c);
    const closest={x:a.x+(c.x-a.x)*nearest.t,y:a.y+(c.y-a.y)*nearest.t};
    segment(foot,k,closest);
    const away=nearest.distance/R;
    foot.style.display=away>1e-6?'':'none';

    const m=products(points,1/R);
    const gap=m.right-m.left;
    const equal=Math.abs(gap)<1e-6&&Math.abs(dRadius-1)<1e-3;
    $('[data-beyond=left]').textContent=fmt(m.left);
    $('[data-beyond=right]').textContent=fmt(m.right);
    $('#beyond-result').classList.toggle('is-equal',equal);
    $('#beyond-result').textContent=equal
      ?`AC·BD = ${fmt(m.left)} = AB·CD + AD·BC. Equality holds.`
      :`AC·BD = ${fmt(m.left)} < AB·CD + AD·BC = ${fmt(m.right)}. Gap = ${fmt(Math.max(0,gap))}.`;
    $('#beyond-note').textContent=equal
      ?'D is on the circle, so K lies on segment AC. The triangle inequality is an equality, and the four points are concyclic.'
      :`K is ${fmt(away)} radii off segment AC. Then AC < AK + KC, so the diagonal product is strictly smaller.`;
    pointNodes.D.setAttribute('aria-valuenow',String(Math.round(dRadius*100)));
    pointNodes.D.setAttribute('aria-valuetext',`${Math.round(dRadius*100)} percent of the radius; ${equal?'equality holds':'equality fails'}`);
    $('#beyond-radius').value=String(Math.round(dRadius*100));

    const centre={x:(a.x+b.x+c.x+d.x+k.x)/5,y:(a.y+b.y+c.y+d.y+k.y)/5};
    const outward=p=>{const dx=p.x-centre.x,dy=p.y-centre.y,len=Math.hypot(dx,dy)||1;return{x:p.x+dx/len*22,y:p.y+dy/len*22};};
    const raw=[['A',outward(a)],['B',outward(b)],['C',outward(c)],['D',outward(d)],['K',outward(k)]].map(([name,p])=>({name,x:p.x,y:p.y}));
    spreadLabels(raw,26).forEach(p=>{labels[p.name].setAttribute('x',p.x);labels[p.name].setAttribute('y',p.y+4);});
  }

  const pointer=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());};
  svg.addEventListener('pointerdown',e=>{
    if(e.target.dataset?.point!=='D')return;
    dragging=true;svg.setPointerCapture(e.pointerId);e.preventDefault();
  });
  svg.addEventListener('pointermove',e=>{
    if(!dragging)return;
    const p=pointer(e);
    let angle=Math.atan2(p.y-cy,p.x-cx)*180/Math.PI;
    if(angle<0)angle+=360;
    dAngle=Math.max(70,Math.min(230,angle));
    dRadius=Math.max(.45,Math.min(1,Math.hypot(p.x-cx,p.y-cy)/R));
    readout();
  });
  const stop=()=>{dragging=false;};
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>svg.addEventListener(type,stop));

  pointNodes.D.addEventListener('keydown',e=>{
    const step=e.shiftKey?.1:.05;
    if(e.key==='ArrowUp')dRadius=Math.min(1,dRadius+step);
    else if(e.key==='ArrowDown')dRadius=Math.max(.45,dRadius-step);
    else if(e.key==='ArrowLeft')dAngle=Math.max(70,dAngle-3);
    else if(e.key==='ArrowRight')dAngle=Math.min(230,dAngle+3);
    else return;
    e.preventDefault();readout();
  });

  $('#beyond-radius').addEventListener('input',e=>{dRadius=Number(e.target.value)/100;readout();});
  $('#beyond-reset').onclick=()=>{dRadius=1;dAngle=150;readout();};
  $('#beyond-off').onclick=()=>{dRadius=.62;readout();};
  // Point D must stay centred on its ray and inside the convex order.
  readout();
  const start=at(dAngle,dRadius);
  if(!isStrictConvex([a,b,c,start])||Math.abs(products([a,b,c,start]).gap)<1e-12){
    dRadius=1;readout();
  }
}

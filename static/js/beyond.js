// Off-circle Ptolemy: △ABK ∼ △DBC without assuming K lies on AC.
import {similarityPoint,distanceToSegment,spreadLabels} from './geometry.js';
const NS='http://www.w3.org/2000/svg';
const el=(name,attrs={},text='')=>{const n=document.createElementNS(NS,name);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));n.textContent=text;return n;};
const svg=document.getElementById('beyond-svg');
if(svg){
  const $=s=>document.querySelector(s);
  const cx=280, cy=220, R=150;
  const toXY=(deg,r=1)=>({x:cx+R*r*Math.cos(deg*Math.PI/180),y:cy+R*r*Math.sin(deg*Math.PI/180)});
  const A=toXY(240), B=toXY(330), C=toXY(60);
  let dAngle=150, dRadius=1;

  const guide=el('circle',{cx,cy,r:R,class:'beyond-guide'});
  const gapLine=el('line',{class:'beyond-gap'});
  const lines={
    AB:el('line',{class:'beyond-side'}),BC:el('line',{class:'beyond-side'}),
    CD:el('line',{class:'beyond-side'}),DA:el('line',{class:'beyond-side'}),
    AC:el('line',{class:'beyond-diagonal'}),BD:el('line',{class:'beyond-diagonal'}),
    AK:el('line',{class:'beyond-ak'}),KC:el('line',{class:'beyond-kc'}),BK:el('line',{class:'beyond-bk'})
  };
  const points={};
  const labels={};
  for(const name of ['A','B','C','D','K']){
    points[name]=el('circle',{r:name==='D'?9:6,class:`beyond-point beyond-${name.toLowerCase()}`});
    labels[name]=el('text',{class:'beyond-label'},name);
    if(name==='D'){points[name].setAttribute('tabindex','0');points[name].setAttribute('role','slider');points[name].setAttribute('aria-label','Point D. Arrow keys move it off the circle.');points[name].setAttribute('data-point','D');}
  }
  svg.append(guide,gapLine,lines.AB,lines.BC,lines.CD,lines.DA,lines.AC,lines.BD,lines.BK,lines.AK,lines.KC,points.A,points.B,points.C,points.D,points.K,labels.A,labels.B,labels.C,labels.D,labels.K);

  const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  const fmt=n=>n.toFixed(2);
  let dragging=false;

  function update(){
    const D=toXY(dAngle,dRadius);
    const P=[A,B,C,D];
    const K=similarityPoint(P);
    const set=(line,p,q)=>{line.setAttribute('x1',p.x);line.setAttribute('y1',p.y);line.setAttribute('x2',q.x);line.setAttribute('y2',q.y);};
    set(lines.AB,A,B);set(lines.BC,B,C);set(lines.CD,C,D);set(lines.DA,D,A);
    set(lines.AC,A,C);set(lines.BD,B,D);set(lines.AK,A,K);set(lines.KC,K,C);set(lines.BK,B,K);
    for(const [name,p] of [['A',A],['B',B],['C',C],['D',D],['K',K]]){points[name].setAttribute('cx',p.x);points[name].setAttribute('cy',p.y);}

    const foot=distanceToSegment(K,A,C);
    const footPt={x:A.x+(C.x-A.x)*foot.t,y:A.y+(C.y-A.y)*foot.t};
    gapLine.setAttribute('x1',K.x);gapLine.setAttribute('y1',K.y);gapLine.setAttribute('x2',footPt.x);gapLine.setAttribute('y2',footPt.y);
    const off=foot.distance/R;
    gapLine.style.display=off>1e-6?'':'none';

    const len=(p,q)=>dist(p,q)/R;
    const AB=len(A,B),BC=len(B,C),CD=len(C,D),DA=len(D,A),AC=len(A,C),BD=len(B,D);
    const left=AC*BD, first=AB*CD, second=DA*BC, right=first+second, gap=right-left;
    const equal=gap<1e-6;
    $('#beyond-result').innerHTML=equal
      ?`AC·BD = ${fmt(left)} = AB·CD + AD·BC. Equality holds.`
      :`AC·BD = ${fmt(left)} &lt; ${fmt(right)} = AB·CD + AD·BC. Gap = ${fmt(gap)}.`;
    $('#beyond-note').textContent=equal
      ?'K sits on segment AC, so the two products meet exactly. D is on the circle: equality is restored.'
      :`K is ${fmt(off)} units off segment AC. The triangle inequality is strict, so the equality breaks.`;
    const approx=Math.abs(dRadius-1)<1e-3;
    $('#beyond-result').classList.toggle('is-equal',equal&&approx);
    points.D.setAttribute('aria-valuenow',String(Math.round(dRadius*100)));
    points.D.setAttribute('aria-valuetext',`${Math.round(dRadius*100)} percent of the radius, ${equal?'equality holds':'equality fails'}`);
    $('#beyond-radius').value=String(Math.round(dRadius*100));

    const centroid={x:(A.x+B.x+C.x+D.x+K.x)/5,y:(A.y+B.y+C.y+D.y+K.y)/5};
    const away=p=>{const dx=p.x-centroid.x,dy=p.y-centroid.y,d=Math.hypot(dx,dy)||1;return {x:p.x+dx/d*20,y:p.y+dy/d*20};};
    const raw=[['A',away(A)],['B',away(B)],['C',away(C)],['D',away(D)],['K',away(K)]];
    const placed=spreadLabels(raw.map(([name,p])=>({name,x:p.x,y:p.y})),24);
    placed.forEach(p=>{labels[p.name].setAttribute('x',p.x);labels[p.name].setAttribute('y',p.y+4);});
  }

  $('#beyond-radius').addEventListener('input',e=>{dRadius=Number(e.target.value)/100;update();});
  $('#beyond-reset').onclick=()=>{dRadius=1;update();};
  $('#beyond-off').onclick=()=>{dRadius=.62;update();};

  const svgPoint=e=>{const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(svg.getScreenCTM().inverse());};
  svg.addEventListener('pointerdown',e=>{
    if(e.target.dataset?.point!=='D')return;
    dragging=true;svg.setPointerCapture(e.pointerId);e.preventDefault();
  });
  svg.addEventListener('pointermove',e=>{
    if(!dragging)return;
    const p=svgPoint(e), dx=p.x-cx, dy=p.y-cy;
    dAngle=Math.max(70,Math.min(230,Math.atan2(dy,dx)*180/Math.PI));
    dRadius=Math.max(.45,Math.min(1,Math.hypot(dx,dy)/R));
    update();
  });
  const stop=()=>{dragging=false;};
  svg.addEventListener('pointerup',stop);svg.addEventListener('pointercancel',stop);

  points.D.addEventListener('keydown',e=>{
    const step=e.shiftKey?.1:.05;
    if(e.key==='ArrowUp'){dRadius=Math.min(1,dRadius+step);}
    else if(e.key==='ArrowDown'){dRadius=Math.max(.45,dRadius-step);}
    else if(e.key==='ArrowLeft'){dAngle=Math.max(70,dAngle-3);}
    else if(e.key==='ArrowRight'){dAngle=Math.min(230,dAngle+3);}
    else return;
    e.preventDefault();update();
  });

  update();
}

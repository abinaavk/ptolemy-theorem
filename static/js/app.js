import {autoMotion} from './auto-motion.js';
import {Diagram, products, onCircle, construction, distance,isStrictConvex} from './geometry.js';
export const diagrams=new Map();document.querySelectorAll('.geometry').forEach(root=>diagrams.set(root.id,new Diagram(root)));
const themeButton=document.querySelector('#theme-toggle');function themeLabel(){const dark=document.documentElement.dataset.theme==='dark';themeButton.setAttribute('aria-label',`Switch to ${dark?'light':'dark'} theme`);themeButton.textContent=dark?'☼':'☾';}themeLabel();themeButton.addEventListener('click',()=>{const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';const apply=()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('ptolemy-theme',theme);}catch(e){}themeLabel();};
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const r=themeButton.getBoundingClientRect();document.documentElement.style.setProperty('--vx',`${r.left+r.width/2}px`);document.documentElement.style.setProperty('--vy',`${r.top+r.height/2}px`);document.startViewTransition(apply);}else apply();});
let scrollFrame=0;function readingProgress(){const max=document.documentElement.scrollHeight-innerHeight;const percent=max>0?Math.min(100,scrollY/max*100):100;const p=document.querySelector('#reading-progress');p.style.width=`${percent}%`;p.setAttribute('aria-valuenow',Math.round(percent));scrollFrame=0;}addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(readingProgress);},{passive:true});addEventListener('resize',readingProgress);readingProgress();
document.querySelectorAll('.unlock-d,.unlock-all').forEach(input=>input.addEventListener('change',()=>diagrams.get(input.dataset.target).setUnlocked(input.classList.contains('unlock-all'),input.checked)));
document.querySelectorAll('[data-display]').forEach(input=>input.addEventListener('change',()=>{const d=diagrams.get('sandbox');d.visible[input.dataset.display]=input.checked;d.render();}));
document.querySelectorAll('.randomise').forEach(b=>b.addEventListener('click',()=>{const d=diagrams.get(b.dataset.target);d.randomise();}));document.querySelectorAll('.reset-external').forEach(b=>b.addEventListener('click',()=>diagrams.get(b.dataset.target).reset()));
const captions={square:['The square connection','All four sides are s. Both diagonals are d.','d² = s² + s² = 2s²'],rectangle:['Hello again, Pythagoras.','Opposite sides match: a with a, b with b. Both diagonals are d.','d² = a² + b²'],trapezoid:['An isosceles trapezoid.','The legs are equal, and so are the diagonals. Call the bases a and b, each leg c.','d² = ab + c²']};
document.querySelectorAll('.preset-buttons').forEach(group=>{const d=diagrams.get(group.dataset.target);group.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{group.querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});const speed=Number(document.querySelector('.preset-speed')?.value||1);if(d.freeD){d.setUnlocked(false,false);const toggle=document.querySelector('.unlock-d');if(toggle)toggle.checked=false;}d.preset(button.dataset.preset,speed);if(group.dataset.target==='preset-diagram'){const cap=document.querySelector('.preset-caption'),v=captions[button.dataset.preset];cap.querySelector('h3').textContent=v[0];cap.querySelector('p').textContent=v[1];cap.querySelector('.step-equation').textContent=v[2];}}));});
if(diagrams.has('preset-diagram')){
  const d=diagrams.get('preset-diagram'),group=document.querySelector('[data-target=preset-diagram]');let hold=0;
  autoMotion({id:'preset-auto',region:document.querySelector('#familiar'),anchor:document.querySelector('.animation-controls'),label:'shapes',update:dt=>{hold+=dt;if(hold>=5*Number(document.querySelector('.preset-speed').value)){hold=0;const buttons=[...group.querySelectorAll('button')],index=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true');buttons[(index+1)%buttons.length].click();}},onPause:()=>{hold=0;d.cancelAnimation();}});
  d.preset('square',0);document.querySelector('.preset-replay').addEventListener('click',()=>{const d=diagrams.get('preset-diagram');d.reset();d.preset(d.lastPreset||'square',Number(document.querySelector('.preset-speed').value));});}
// A fixed correspondence makes the smaller triangles directly comparable.
function triangleComparison(step){if(step===3)return [['A','B','K'],['D','B','C']];if(step===5)return [['A','B','D'],['K','B','C']];return null;}
document.querySelectorAll('.proof-player').forEach(player=>{
  const diagram=diagrams.get('proof-diagram'),steps=[...player.querySelectorAll('.proof-step')];
  const prev=player.querySelector('.prev'),next=player.querySelector('.next'),comp=player.querySelector('.compare-triangles');
  let n=0;
  function compare(replay=false){
    const pair=triangleComparison(n);comp.replaceChildren();comp.classList.toggle('pair2',n===5);
    if(replay)comp.classList.remove('active');
    if(!pair)return;
    const vertices={A:diagram.points[0],B:diagram.points[1],C:diagram.points[2],D:diagram.points[3],K:construction(diagram.points)};
    pair.forEach((names,i)=>{
      if(i){const equal=document.createElement('span');equal.textContent='∼';comp.append(equal);}
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 140 80');
      const [a,b,c]=names.map(key=>vertices[key]),len=distance(a,b),ux=(b.x-a.x)/len,uy=(b.y-a.y)/len;
      const raw=[{x:0,y:0},{x:len,y:0},{x:(c.x-a.x)*ux+(c.y-a.y)*uy,y:-Math.abs((c.x-a.x)*uy-(c.y-a.y)*ux)}];
      const minX=Math.min(...raw.map(p=>p.x)),maxX=Math.max(...raw.map(p=>p.x)),height=Math.max(.01,-raw[2].y);
      const scale=Math.min(104/Math.max(.01,maxX-minX),44/height),points=raw.map(p=>({x:18+(p.x-minX)*scale,y:62+p.y*scale}));
      svg.innerHTML=`<polygon points="${points.map(p=>`${p.x},${p.y}`).join(' ')}"/>${points.map((p,j)=>`<text x="${p.x-4}" y="${p.y+(j===2?-5:13)}">${names[j]}</text>`).join('')}`;
      comp.append(svg);
    });
    if(replay)requestAnimationFrame(()=>comp.classList.add('active'));
  }
  function show(replay=false){
    steps.forEach((s,i)=>s.hidden=i!==n);player.dataset.step=n;
    player.querySelector('.step-count').textContent=`${String(n+1).padStart(2,'0')} / 07`;
    player.querySelector('.step-track span').style.width=`${(n+1)/7*100}%`;player.querySelectorAll('.step-dots li').forEach((dot,i)=>{dot.classList.toggle('done',i<n);dot.classList.toggle('current',i===n);});
    prev.disabled=n===0;next.disabled=n===6;next.textContent=n===6?'Proof complete ✓':'Next idea →';
    diagram.setStep(n,replay);compare(replay);
  }
  diagram.root.addEventListener('geometrychange',()=>compare());
  prev.addEventListener('click',()=>{if(n>0){n--;show(true);}});
  next.addEventListener('click',()=>{if(n<6){n++;show(true);}});
  player.querySelector('.replay').addEventListener('click',()=>show(true));
  player.querySelector('.speed').addEventListener('change',e=>{player.style.setProperty('--motion',`${900*Number(e.target.value)}ms`);show(true);});
  show();
});
document.querySelectorAll('.print-button').forEach(b=>b.addEventListener('click',()=>window.print()));
function buildQuiz(){const container=document.querySelector('#questions');if(!container)return;container.replaceChildren();let score=0;document.querySelector('#score').textContent='0 / 6';const integer=(a,b)=>a+Math.floor(Math.random()*(b-a+1));const a=integer(3,9),b=integer(10,16),s=integer(3,10);const m=products([-.9,.1,1.5,3.1].map(onCircle));const scale=integer(2,7),known={};for(const [k,v]of Object.entries(m.lengths))known[k]=v*scale;const randomAngles=[-2.6,-.7,.7,2.3].map(t=>t+(Math.random()-.5)*.1),other=products(randomAngles.map(onCircle)),sideSum=other.right;const yes=Math.random()>.5,diagonalProduct=yes?sideSum:sideSum*.85;const n=integer(2,8),pb=integer(2,8),ta=integer(4,9),tb=integer(10,16),tc=integer(Math.floor((tb-ta)/2)+1,Math.floor((tb-ta)/2)+6);const quizzes=[
{title:`A cyclic rectangle has side lengths ${a} and ${b}. What is the product AC × BD?`,answer:a*a+b*b,hint:`Opposite sides have equal lengths. Try ${a} × ${a} + ${b} × ${b}.`,explanation:`Both diagonals have length d, so d² = ${a*a} + ${b*b} = ${a*a+b*b}. Pythagoras is inside Ptolemy!`},
{title:`A square has side length ${s}. How long is one diagonal?`,answer:s*Math.sqrt(2),hint:`First find d² = 2 × ${s}². Then take a square root.`,explanation:`d = ${s}√2 = ${(s*Math.sqrt(2)).toFixed(4)}.`},
{title:'Find the missing diagonal BD.',text:`A cyclic quadrilateral has AB = ${known.AB.toFixed(6)}, CD = ${known.CD.toFixed(6)}, AD = ${known.AD.toFixed(6)}, BC = ${known.BC.toFixed(6)}, AC = ${known.AC.toFixed(6)}.`,answer:known.BD,hint:'Add the two opposite-side products, then divide by AC.',explanation:`BD = (AB × CD + AD × BC) / AC ≈ ${known.BD.toFixed(4)}. (Given lengths are rounded to six decimals.)`},
{title:'Does the converse certify that this shape is cyclic?',text:`For four distinct noncollinear points in boundary order, AB × CD + AD × BC = ${sideSum.toFixed(6)} and AC × BD = ${diagonalProduct.toFixed(6)}. Treat the displayed values as exact.`,answer:yes?'yes':'no',choices:[['yes','Yes, it is cyclic'],['no','No, the products differ']],hint:'For a nondegenerate quadrilateral, equality is exactly the cyclic condition. Compare the two products.',explanation:yes?'The products agree. By the converse of Ptolemy’s theorem, the quadrilateral is cyclic.':'The diagonal product is smaller. Equality fails, so the quadrilateral is not cyclic.'},
{title:'An equilateral triangle has vertices A, B, C on a circle. P is on the arc BC that does not contain A.',text:`If PB = ${n} and PC = ${pb}, what is PA?`,answer:n+pb,hint:'Use cyclic order A, B, P, C. Ptolemy says AP × BC = AB × PC + AC × PB. All triangle sides are equal.',explanation:`Cancel the common side length to get PA = PB + PC = ${n+pb}.`},
{title:`An isosceles trapezoid has parallel sides ${ta} and ${tb}, and both legs ${tc}. How long is each diagonal?`,answer:Math.sqrt(ta*tb+tc*tc),hint:'It is cyclic and both diagonals are equal, d. Ptolemy gives d · d = (one base × other base) + (leg × leg).',explanation:`d² = ${ta} × ${tb} + ${tc}² = ${ta*tb+tc*tc}, so d = ${Math.sqrt(ta*tb+tc*tc).toFixed(4)}.`}
];quizzes.forEach((q,i)=>{const card=document.createElement('article');card.className='question';const count=document.createElement('span');count.className='question-number';count.textContent=`QUESTION ${String(i+1).padStart(2,'0')} / 06`;const heading=document.createElement('h2');heading.textContent=q.title;card.append(count,heading);if(q.text){const p=document.createElement('p');p.textContent=q.text;card.append(p);}const form=document.createElement('form'),label=document.createElement('label');label.textContent='Your answer';const input=document.createElement(q.choices?'select':'input');input.id=`answer-${i}`;input.required=true;if(q.choices){const option=document.createElement('option');option.value='';option.textContent='Choose an answer';input.append(option);for(const [value,text]of q.choices){const o=document.createElement('option');o.value=value;o.textContent=text;input.append(o);}}else{input.type='number';input.step='any';input.inputMode='decimal';}label.append(input);const button=document.createElement('button');button.className='button secondary';button.textContent='Check answer →';const feedback=document.createElement('p');feedback.className='feedback';feedback.setAttribute('aria-live','polite');form.append(label,button);card.append(form,feedback);container.append(card);let done=false;form.addEventListener('submit',e=>{e.preventDefault();const correct=q.choices?input.value===q.answer:Math.abs(Number(input.value)-q.answer)<.010001;if(correct){if(!done)score++;done=true;card.classList.add('correct');feedback.textContent=`✓ ${q.explanation}`;document.querySelector('#score').textContent=`${score} / 6`;input.disabled=true;button.disabled=true;button.textContent='Understood ✓';}else{feedback.textContent=`Try again. ${q.hint}`;input.setAttribute('aria-describedby',`feedback-${i}`);feedback.id=`feedback-${i}`;}});});}
if(document.querySelector('#questions')){buildQuiz();document.querySelector('#new-quiz').addEventListener('click',buildQuiz);}
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});

// Precise controls share the exact coordinate model used by the SVG.
const sandbox=diagrams.get('sandbox');
if(sandbox){
  sandbox.digits=6;sandbox.render();
  const form=document.querySelector('#precision-form'),point=form.elements.point,angle=form.elements.angle;
  const status=document.querySelector('#control-status');
  function sync(){
    const i=Number(point.value),p=sandbox.points[i];
    if(document.activeElement!==angle)angle.value=((Math.atan2(p.y,p.x)*180/Math.PI+360)%360).toFixed(2);
    angle.disabled=sandbox.free;
    document.querySelector('.unlock-all').checked=sandbox.free;
    document.querySelector('#undo').disabled=!sandbox.history.length;
    document.querySelector('#redo').disabled=!sandbox.future.length;
    document.querySelector('#coordinates').textContent=`${'ABCD'[i]}: x = ${p.x.toFixed(6)}, y = ${p.y.toFixed(6)}`;
  }
  sandbox.root.addEventListener('geometrychange',sync);point.addEventListener('change',sync);
  form.addEventListener('submit',e=>{e.preventDefault();if(sandbox.free)return;sandbox.cancelAnimation();sandbox.remember();const requested=Number(angle.value)*Math.PI/180;sandbox.move(sandbox.points[Number(point.value)],onCircle(requested));sandbox.render();status.textContent='Angle applied. Neighbouring vertices stay in order.';angle.blur();sync();});
  document.querySelector('#snap-angle').addEventListener('change',e=>sandbox.snap=e.target.checked);
  document.querySelector('#precision-digits').addEventListener('change',e=>{sandbox.digits=Number(e.target.value);sandbox.render();});
  document.querySelector('#undo').addEventListener('click',()=>sandbox.undo());document.querySelector('#redo').addEventListener('click',()=>sandbox.redo());sync();
}

// The rectangle model is an area interpretation of the similarity construction.
const areaDiagram=diagrams.get('area-diagram');
if(areaDiagram){
  const model=document.querySelector('.area-model');let stage=0;
  function updateArea(){const m=areaDiagram.metrics,p=construction(areaDiagram.points),split=p.t*100;
    model.style.setProperty('--split',`${split}%`);
    const lengths=m.lengths,denominator=Math.max(lengths.AB+lengths.AD,lengths.AC)+.25;
    model.style.setProperty('--width-one',`${lengths.AB/denominator*100}%`);
    model.style.setProperty('--width-two',`${lengths.AD/denominator*100}%`);
    model.style.setProperty('--width-ap',`${p.t*lengths.AC/denominator*100}%`);
    model.style.setProperty('--width-pc',`${(1-p.t)*lengths.AC/denominator*100}%`);
    model.style.setProperty('--joined-width',`${lengths.AC/denominator*100}%`);
    model.style.setProperty('--height-one',`${lengths.CD*70}px`);
    model.style.setProperty('--height-two',`${lengths.BC*70}px`);
    model.style.setProperty('--height-bd',`${lengths.BD*70}px`);
    model.querySelector('[data-area=first]').textContent=m.first.toFixed(4);
    model.querySelector('[data-area=second]').textContent=m.second.toFixed(4);
    model.querySelector('[data-area=total]').textContent=m.left.toFixed(4);
    model.querySelector('[data-area=ap]').textContent=(p.t*m.lengths.AC).toFixed(4);
    model.querySelector('[data-area=pc]').textContent=((1-p.t)*m.lengths.AC).toFixed(4);
    model.querySelector('[data-area=bd]').textContent=m.lengths.BD.toFixed(4);
  }
  const explanations=[
    ['01 / TWO PRODUCTS','Picture each opposite-side product as the area of a rectangle. Teal is AB × CD; amber is AD × BC.'],
    ['02 / ONE SHARED HEIGHT','Reshape each rectangle without changing its area. Make both heights BD. Their widths become AB·CD / BD and AD·BC / BD.'],
    ['03 / THE WIDTHS JOIN','The similar-triangle proof identifies these widths as AK and KC. Since AK + KC = AC, the joined rectangle has area AC × BD.']
  ];
  function showStage(){model.dataset.stage=stage;const copy=explanations[stage];document.querySelector('#area-step-label').textContent=copy[0];document.querySelector('#area-explanation').textContent=copy[1];document.querySelectorAll('[data-area-step]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===stage)));areaDiagram.setStep(stage===2?6:stage===1?1:0,true);}
  document.querySelectorAll('[data-area-step]').forEach(b=>b.addEventListener('click',()=>{stage=Number(b.dataset.areaStep);showStage();}));
  areaDiagram.root.addEventListener('geometrychange',updateArea);updateArea();showStage();
  let hold=0;autoMotion({id:'area-auto',region:document.querySelector('#area-story'),anchor:document.querySelector('.area-steps'),label:'steps',update:dt=>{hold+=dt;if(hold>=5){hold=0;stage=(stage+1)%3;showStage();}},onPause:()=>{hold=0;areaDiagram.cancelAnimation();}});
}

const video=document.querySelector('#explainer-video');
if(video){
  document.querySelectorAll('[data-video-time]').forEach(button=>button.addEventListener('click',()=>{video.currentTime=Number(button.dataset.videoTime);video.play().catch(()=>{});}));
  document.querySelector('#video-speed').addEventListener('change',e=>video.playbackRate=Number(e.target.value));
  const chapterButtons=[...document.querySelectorAll('.chapters [data-video-time]')];
  const markChapter=()=>{let on=0;chapterButtons.forEach((b,i)=>{if(video.currentTime+0.05>=Number(b.dataset.videoTime))on=i;});chapterButtons.forEach((b,i)=>{b.classList.toggle('on',i===on);if(i===on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});};
  if(chapterButtons.length){video.addEventListener('timeupdate',markChapter);video.addEventListener('seeked',markChapter);markChapter();}
}
// Motion is optional. Section reveals only run once and never hide content from AT.
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
// Motion is always on. Only a system-wide “reduce motion” setting turns decorative animation off.
let motionPaused=motionPreference.matches;
function setMotion(){document.documentElement.classList.toggle('motion-paused',motionPaused);if(motionPaused){diagrams.forEach(d=>d.cancelAnimation());document.querySelectorAll('.reveal-pending').forEach(e=>e.classList.remove('reveal-pending'));}}
motionPreference.addEventListener('change',e=>{motionPaused=e.matches;setMotion();});setMotion();
if(!motionPaused&&'IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.remove('reveal-pending');observer.unobserve(entry.target);}}),{threshold:.06});document.querySelectorAll('.story-section,.wide-heading,.cinema-heading,.finish-cards a,.historian,.ptolemy-legacy h2,.legacy-card').forEach(e=>{e.classList.add('reveal-pending');observer.observe(e);});}

// A single saved planar model follows the learner between laboratory and proof.
const shared=[...diagrams.values()].filter(d=>d.root.dataset.shared==='true'||['sandbox','proof-diagram'].includes(d.root.id));
let sharing=false;
try{const saved=JSON.parse(sessionStorage.getItem('ptolemy-shape'));if(saved&&saved.points?.length===4&&saved.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))&&isStrictConvex(saved.points))shared.forEach(d=>{if(d.root.id!=='proof-diagram'||(!saved.free&&!saved.freeD))d.restore(saved)});}catch(e){}
shared.forEach(d=>d.root.addEventListener('geometrychange',()=>{if(sharing)return;sharing=true;const state=d.snapshot();try{sessionStorage.setItem('ptolemy-shape',JSON.stringify(state));}catch(e){}shared.forEach(peer=>{if(peer!==d)peer.restore(state);});sharing=false;}));


// Quiz progress bar mirrors the score text.
const scoreText=document.querySelector('#score'),scoreBar=document.querySelector('#score-bar');
if(scoreText&&scoreBar){const sync=()=>{const [got,total]=scoreText.textContent.split('/').map(Number);scoreBar.style.width=`${total?got/total*100:0}%`;};new MutationObserver(sync).observe(scoreText,{childList:true,characterData:true,subtree:true});sync();}

// Journey bar: mark the checkpoint whose section is currently in view.
const journeyLinks=[...document.querySelectorAll('.journey a')];
if(journeyLinks.length&&'IntersectionObserver'in window){
  const targets=journeyLinks.filter(a=>a.getAttribute('href').startsWith('#')).map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const visible=new Map();
  const mark=()=>{let best=null,top=Infinity;visible.forEach((r,el)=>{if(r<top){top=r;best=el;}});journeyLinks.forEach(a=>{const on=best&&a.getAttribute('href')==='#'+best.id;if(on){a.setAttribute('aria-current','true');const bar=a.parentElement;if(a.offsetLeft<bar.scrollLeft||a.offsetLeft+a.offsetWidth>bar.scrollLeft+bar.clientWidth)bar.scrollLeft=a.offsetLeft-bar.clientWidth/2+a.offsetWidth/2;}else a.removeAttribute('aria-current');});};
  const io=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting)visible.set(e.target,Math.abs(e.boundingClientRect.top));else visible.delete(e.target);});mark();},{rootMargin:'-30% 0px -55% 0px'});
  targets.forEach(t=>io.observe(t));
}

// Astrolabe: four points drift on the circle; the two products are recomputed every frame.
const astro=document.querySelector('#astro-figure');
if(astro){
  const NS='http://www.w3.org/2000/svg',R=200,make=(n,a={})=>{const e=document.createElementNS(NS,n);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);return e;};
  const fill=make('polygon',{class:'a-fill'});astro.append(fill);
  const segs={AB:'teal',BC:'amber',CD:'teal',AD:'amber',AC:'blue',BD:'purple'},lines={};
  for(const [name,colour] of Object.entries(segs)){const l=make('line',{class:name==='AC'||name==='BD'?'a-diag':'a-side',stroke:`var(--${colour})`});astro.append(l);lines[name]=l;}
  const dots='ABCD'.split('').map(letter=>{const g=make('g');g.append(make('circle',{r:7,class:'a-pt'}));const t=make('text',{'text-anchor':'middle','dominant-baseline':'middle'});t.textContent=letter;g.append(t);astro.append(g);return g;});
  const left=document.querySelector('#astro-left'),right=document.querySelector('#astro-right');
  const base=[-2.25,-.5,.85,2.55],amp=[.32,.28,.3,.26],speed=[.21,.17,.23,.19],phase=[0,1.7,3.1,4.4];
  let last=0;
  function draw(t){
    const angles=base.map((b,i)=>b+amp[i]*Math.sin(t*speed[i]+phase[i]));
    const pts=angles.map(onCircle),m=products(pts),xy=pts.map(p=>({x:p.x*R,y:p.y*R}));
    fill.setAttribute('points',xy.map(p=>`${p.x},${p.y}`).join(' '));
    const idx={A:0,B:1,C:2,D:3};
    for(const [name,l] of Object.entries(lines)){const a=xy[idx[name[0]]],b=xy[idx[name[1]]];l.setAttribute('x1',a.x);l.setAttribute('y1',a.y);l.setAttribute('x2',b.x);l.setAttribute('y2',b.y);}
    dots.forEach((g,i)=>{const p=xy[i],u=pts[i];g.setAttribute('transform',`translate(${p.x} ${p.y})`);const text=g.querySelector('text');text.setAttribute('x',u.x*30);text.setAttribute('y',u.y*30);});
    left.textContent=m.left.toFixed(4);right.textContent=m.right.toFixed(4);
  }
  const tick=now=>{if(!document.documentElement.classList.contains('motion-paused')&&now-last>33){last=now;draw(now/1000);}requestAnimationFrame(tick);};
  draw(0);requestAnimationFrame(tick);
}


// Mobile menu.
const menuButton=document.querySelector('#menu-toggle'),topbar=document.querySelector('.topbar');
if(menuButton){
  const setMenu=open=>{topbar.classList.toggle('nav-open',open);menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Close menu':'Open menu');};
  menuButton.addEventListener('click',()=>setMenu(!topbar.classList.contains('nav-open')));
  document.querySelectorAll('.main-nav a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
  addEventListener('keydown',e=>{if(e.key==='Escape'&&topbar.classList.contains('nav-open')){setMenu(false);menuButton.focus();}});
  document.addEventListener('click',e=>{if(topbar.classList.contains('nav-open')&&!topbar.contains(e.target))setMenu(false);});
  matchMedia('(min-width:961px)').addEventListener('change',e=>{if(e.matches)setMenu(false);});
}

// On phones the controls sit below the figure: bring it back into view when a control changes it.
export function showFigure(el){
  if(!el||!matchMedia('(max-width:960px)').matches)return;
  const r=el.getBoundingClientRect(),top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h'))||64;
  const visible=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,top));
  if(visible<Math.min(r.height,innerHeight-top)*.6)scrollTo({top:scrollY+r.top-top-10,behavior:document.documentElement.classList.contains('motion-paused')?'auto':'smooth'});
}
if(sandbox){const fig=sandbox.root.querySelector('svg');document.querySelectorAll('.tool-panel button:not(#undo):not(#redo), .tool-panel input[type=checkbox]').forEach(n=>n.addEventListener(n.tagName==='INPUT'?'change':'click',()=>showFigure(fig)));document.querySelector('#precision-form').addEventListener('submit',()=>showFigure(fig));}


// Printing shows every proof step with its reason.
addEventListener('beforeprint',()=>document.querySelectorAll('.proof-step details').forEach(d=>d.open=true));

import {diagrams,showFigure} from './app.js';
import {products,onCircle,angleAt,isStrictConvex,spreadLabels,TAU} from './geometry.js';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const lab=diagrams.get('museum-diagram');
lab.root.dataset.shared='true';
const NS='http://www.w3.org/2000/svg';
const el=(name,attrs={},text='')=>{const n=document.createElementNS(NS,name);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));n.textContent=text;return n;};
const colours={AB:'var(--teal)',CD:'var(--teal)',AD:'var(--amber)',BC:'var(--amber)',AC:'var(--blue)',BD:'var(--purple)'};
const letters='ABCD';let revealed=false, isolated=[], selected=null, syncing=false;
let paths=new Set();
function hideFormula(hidden){$('.museum').classList.toggle('formula-hidden',hidden);}
function showProducts(){$('.museum').classList.remove('final-mode');revealed=true;$('#product-reveal').hidden=false;$('#lengths-panel').hidden=false;hideFormula(false);update();}
function moveToLab(){location.hash='laboratory';}
function highlight(names=[]){isolated=names;updateLines();renderSpace();}
const labHint=document.createElement('p');labHint.className='lab-hint';labHint.innerHTML='Nothing is joined yet. <b>Connect the pins</b> with the buttons on the right — or drag a pin first.';$('#flat-view').append(labHint);
function updateLines(){labHint.style.opacity=paths.size?'0':'1';lab.fill.style.display=['AB','BC','CD','AD'].every(n=>paths.has(n))?'':'none';Object.entries(lab.lines).forEach(([name,line])=>{const diagonal=name==='AC'||name==='BD',visible=paths.has(name)&&(diagonal?$('#show-diagonals').checked:$('#show-sides').checked);line.style.display=visible?'':'none';lab.labels[name].style.display=visible&&revealed?'':'none';line.style.opacity=isolated.length&&!isolated.includes(name)?'.13':'1';line.style.strokeWidth=isolated.includes(name)?'5':'';});all('.length-row').forEach(b=>b.setAttribute('aria-pressed',String(isolated.includes(b.dataset.segment))));}
function update(){const m=lab.metrics;$('#diagonal-total').textContent=`${m.left.toFixed(6)} cm²`;$('#side-total').textContent=`${m.right.toFixed(6)} cm²`;$('#tolerance-note').textContent=`Unrounded comparison: ${Math.abs(m.gap)<1e-9?'equal within 10⁻⁹ cm²':`shortfall ${m.gap.toFixed(8)} cm²`}. Lengths below are rounded to 4 decimal places.`;
for(const b of all('.length-row'))b.lastElementChild.textContent=`${m.lengths[b.dataset.segment].toFixed(4)} cm`;
$('#condition-unlock').checked=lab.freeD;
$('#condition-feedback').textContent=lab.freeD?(Math.abs(m.gap)<1e-9?'D is unlocked but still on the circle. Move it inward to test the condition.':`D is off the circle; the shape stays convex. Diagonal product is ${m.gap.toFixed(6)} cm² smaller. Restore the circle to recover equality.`):'All four points lie on one circle. Their product totals agree within numerical precision.';
updateLines();renderSpace();
if(!syncing){syncing=true;try{sessionStorage.setItem('ptolemy-shape',JSON.stringify(lab.snapshot()));}catch{}syncing=false;}
}
// Restore only finite, valid convex experiments from this tab.
try{const saved=JSON.parse(sessionStorage.getItem('ptolemy-shape'));if(saved&&isStrictConvex(saved.points)&&!saved.free)lab.restore(saved);}catch{}
Object.keys(colours).forEach(name=>{const button=document.createElement('button');button.className='length-row';button.dataset.segment=name;button.innerHTML=`<span>${name==='AD'?'DA':name} · ${name==='AC'||name==='BD'?'diagonal':'side'}</span><span></span>`;button.addEventListener('click',()=>highlight(isolated.length===1&&isolated[0]===name?[]:[name]));$('#length-rows').append(button);});
lab.root.addEventListener('geometrychange',update);
all('[data-connect]').forEach(b=>b.addEventListener('click',()=>{const letter=b.dataset.connect;if(!selected){selected=letter;$('#connect-feedback').textContent=`${letter} selected. Choose a different pin.`;}else if(letter===selected){$('#connect-feedback').textContent='Choose a different endpoint.';return;}else{const name=[selected,letter].sort().join('');paths.add(name);$('#connect-feedback').textContent=`${name} is a ${name==='AC'||name==='BD'?'diagonal: it joins opposite corners':'side: it joins neighbouring corners'}.`;selected=null;updateLines();renderSpace();}all('[data-connect]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.connect===selected)));}));
$('#build-sides').onclick=()=>{['AB','BC','CD','AD'].forEach(n=>paths.add(n));updateLines();renderSpace();};
$('#build-diagonals').onclick=()=>{['AC','BD'].forEach(n=>paths.add(n));updateLines();renderSpace();};
$('#clear-paths').onclick=()=>{paths.clear();highlight();};
['#show-sides','#show-diagonals'].forEach(id=>$(id).onchange=()=>{updateLines();renderSpace();});
$('#reveal-products').onclick=()=>{if(!$('#prediction-choice').value){$('#prediction-feedback').textContent='Choose a prediction first. A guess is a useful starting point.';return;}$('#prediction-feedback').textContent=$('#prediction-choice').value==='products'?'Your prediction matches. Move a pin and test again. Experiments suggest a rule; the proof will explain why.':'Try an irregular shape: diagonals and perimeter can change. Compare the products instead, then investigate why they agree.';Object.keys(colours).forEach(n=>paths.add(n));showProducts();};
$('#hide-equation').onclick=()=>hideFormula(!$('.museum').classList.contains('formula-hidden'));
all('[data-lab-preset]').forEach(b=>b.onclick=()=>{lab.preset(b.dataset.labPreset);});
$('#condition-unlock').onchange=e=>{lab.setUnlocked(false,e.target.checked);showProducts();};
all('[data-product]').forEach(b=>b.onclick=()=>{Object.keys(colours).forEach(n=>paths.add(n));highlight({first:['AB','CD'],second:['AD','BC'],left:['AC','BD']}[b.dataset.product]);});
$('#learning-mode').onchange=e=>{const mode=e.target.value;$('.museum').dataset.depth=mode;$('#mode-copy').textContent={explorer:'Build the shape, make a guess, then compare the totals.',understanding:'Record trials in the Playground notebook, then follow the reasons on the Proof page.',mathematician:'See the assumptions behind each step and test the inequality off the circle.'}[mode];all('[data-depth]').forEach(n=>n.hidden=n.dataset.depth!==mode);};$('#learning-mode').dispatchEvent(new Event('change'));
// Orthographic projection of the SAME planar model. Camera never changes lengths.
function project(p){const yaw=Number($('#camera-yaw').value)*Math.PI/180,tilt=Number($('#camera-tilt').value)*Math.PI/180,z=Number($('#camera-zoom').value)/100;const x=p.x*Math.cos(yaw)-p.y*Math.sin(yaw),y=p.x*Math.sin(yaw)+p.y*Math.cos(yaw);return{x:280+Number($('#camera-x').value)+167*z*x,y:220+Number($('#camera-y').value)+167*z*y*Math.cos(tilt)};}
function renderSpace(){const svg=$('#space-svg');svg.replaceChildren();const ring=Array.from({length:100},(_,i)=>project(onCircle(i*TAU/100)));svg.append(el('polygon',{points:ring.map(p=>`${p.x},${p.y}`).join(' '),fill:'rgba(226,186,116,.07)',stroke:'#e2ba74','stroke-width':1.5}));const p=lab.points.map(project);Object.entries(colours).forEach(([name,color])=>{const diagonal=name==='AC'||name==='BD';if(!paths.has(name)||!(diagonal?$('#show-diagonals').checked:$('#show-sides').checked))return;const a=p[letters.indexOf(name[0])],b=p[letters.indexOf(name[1])];svg.append(el('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:color,'stroke-width':isolated.includes(name)?4:2,'stroke-dasharray':diagonal?'7 5':'none',opacity:isolated.length&&!isolated.includes(name)?.15:1}));});const labels=spreadLabels(p.map(v=>{const dx=v.x-280,dy=v.y-220,len=Math.hypot(dx,dy)||1;return{x:v.x+dx/len*25,y:v.y+dy/len*25};}));p.forEach((v,i)=>{const g=el('g',{class:'space-vertex',tabindex:0,role:'button','aria-label':`Move point ${letters[i]} on the shared circle with arrow keys`,'data-space-point':letters[i]});g.append(el('circle',{cx:v.x,cy:v.y,r:Math.max(24,22/Math.max(.1,svg.getBoundingClientRect().width/560)),fill:'transparent'}),el('circle',{cx:v.x,cy:v.y,r:6,fill:'#0a0d14',stroke:'#efe9dc','stroke-width':2.2,class:'space-dot'}),el('text',{x:labels[i].x,y:labels[i].y,'text-anchor':'middle',class:'space-label'},letters[i]));g.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();const t=Math.atan2(lab.points[i].y,lab.points[i].x)+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)*(e.altKey?.001745:.025);lab.remember();lab.move(lab.points[i],onCircle(t));lab.render();requestAnimationFrame(()=>svg.querySelector(`[data-space-point="${letters[i]}"]`)?.focus({preventScroll:true}));};g.onpointerdown=e=>{e.preventDefault();lab.remember();svg.setPointerCapture(e.pointerId);svg.dataset.drag=i;};svg.append(g);});}
$('#space-svg').onpointermove=e=>{const svg=e.currentTarget;if(svg.dataset.drag===undefined)return;const v=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()),yaw=Number($('#camera-yaw').value)*Math.PI/180,tilt=Number($('#camera-tilt').value)*Math.PI/180,z=Number($('#camera-zoom').value)/100;const x=(v.x-280-Number($('#camera-x').value))/(167*z),y=(v.y-220-Number($('#camera-y').value))/(167*z*Math.cos(tilt));const i=Number(svg.dataset.drag);lab.move(lab.points[i],{x:x*Math.cos(yaw)+y*Math.sin(yaw),y:-x*Math.sin(yaw)+y*Math.cos(yaw)},lab.snap);};
['pointerup','pointercancel','lostpointercapture'].forEach(type=>$('#space-svg').addEventListener(type,()=>delete $('#space-svg').dataset.drag));
all('.camera-controls input').forEach(n=>n.oninput=renderSpace);
$('#camera-reset').onclick=()=>{[[-20,'yaw'],[52,'tilt'],[100,'zoom'],[0,'x'],[0,'y']].forEach(([v,k])=>$('#camera-'+k).value=v);renderSpace();};$('#camera-top').onclick=()=>{$('#camera-tilt').value=0;$('#camera-yaw').value=0;renderSpace();};
function view(space){$('#flat-view').hidden=space;$('#space-view').hidden=!space;$('#view-2d').setAttribute('aria-pressed',String(!space));$('#view-3d').setAttribute('aria-pressed',String(space));renderSpace();}
$('#view-2d').onclick=()=>view(false);$('#view-3d').onclick=()=>view(true);
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.documentElement.classList.contains('motion-paused')){const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('reveal-pending');observer.unobserve(e.target);}}),{threshold:.02});all('.museum-section').forEach(n=>{n.classList.add('reveal-pending');observer.observe(n);});}
hideFormula(true);update();

// Phones: lab controls sit under the figure, so show the result of each tap.
const labFigure=$('.lab-scene');
['#build-sides','#build-diagonals','#clear-paths','#reveal-products'].forEach(id=>$(id).addEventListener('click',()=>showFigure(labFigure)));
all('[data-lab-preset],[data-product],[data-connect]').forEach(b=>b.addEventListener('click',()=>showFigure(labFigure)));

import {diagrams,showFigure} from './app.js';
import {products,onCircle,angleAt,construction,isStrictConvex,spreadLabels,TAU} from './geometry.js';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const lab=diagrams.get('museum-diagram');
lab.root.dataset.shared='true';
const NS='http://www.w3.org/2000/svg';
const el=(name,attrs={},text='')=>{const n=document.createElementNS(NS,name);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));n.textContent=text;return n;};
const colours={AB:'var(--teal)',CD:'var(--teal)',AD:'var(--amber)',BC:'var(--amber)',AC:'var(--blue)',BD:'var(--purple)'};
const letters='ABCD';let revealed=false, isolated=[], selected=null, syncing=false;
let paths=new Set();
const safeRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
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
const resultDialog=$('#discovery-result');
function showResult({correct,step,explanation}){
  const m=lab.metrics,equal=Math.abs(m.gap)<1e-9;
  resultDialog.dataset.verdict=correct?'correct':'incorrect';
  $('#result-step').textContent=step===2?'Step 2 · Predict the rule':'Step 3 · Test the current shape';
  $('#result-symbol').textContent=correct?'✓':'↻';
  $('#result-title').textContent=correct?'Correct!':'Not quite — here’s why';
  $('#result-explanation').textContent=explanation;
  $('#result-left').textContent=`${m.left.toFixed(6)} cm²`;
  $('#result-right').textContent=`${m.right.toFixed(6)} cm²`;
  $('#result-relation').textContent=equal?'=':'<';
  $('#result-condition').textContent=equal?'Current shape: all four pins are on one circle. The totals agree within 10⁻⁹ cm². These measurements support the rule; the proof explains why it always holds.':`Current shape: D is off the circle. The diagonal product is ${m.gap.toFixed(8)} cm² smaller. The equality requires all four pins on one circle.`;
  $('#result-next').href=step===2?'#experiments':'#laboratory';
  $('#result-next').textContent=step===2?'Try step 3 →':'Change the shape ↑';
  resultDialog.showModal();
}
$('#result-next').onclick=()=>resultDialog.close();
$('#reveal-products').onclick=()=>{
  const choice=$('#prediction-choice').value;
  if(!choice){$('#prediction-feedback').textContent='Choose a prediction first. A guess is a useful starting point.';$('#prediction-choice').focus();return;}
  const correct=choice==='products';
  const explanation=correct?'The diagonal product equals the two opposite-side products added, for every cyclic quadrilateral. Individual lengths can change while this balance holds.':choice==='same'?'Equal diagonals happen in some shapes, such as rectangles, but not every cyclic quadrilateral. The rule that always holds is AC × BD = AB × CD + AD × BC.':'Moving a pin can change the perimeter. The rule that always holds on a circle is AC × BD = AB × CD + AD × BC.';
  $('#prediction-feedback').textContent=correct?'Correct! Test the rule on another shape in step 3.':'Not quite. The popup explains the rule; change your prediction and try again.';
  Object.keys(colours).forEach(n=>paths.add(n));showProducts();
  showResult({correct,step:2,explanation});
};
$('#hide-equation').onclick=()=>hideFormula(!$('.museum').classList.contains('formula-hidden'));
all('[data-lab-preset]').forEach(b=>b.onclick=()=>{lab.preset(b.dataset.labPreset);});
$('#condition-unlock').onchange=e=>{lab.setUnlocked(false,e.target.checked);showProducts();};
// Orthographic projection of the SAME planar model. Camera never changes lengths.
function project(p){const yaw=Number($('#camera-yaw').value)*Math.PI/180,tilt=Number($('#camera-tilt').value)*Math.PI/180,z=Number($('#camera-zoom').value)/100;const x=p.x*Math.cos(yaw)-p.y*Math.sin(yaw),y=p.x*Math.sin(yaw)+p.y*Math.cos(yaw);return{x:280+Number($('#camera-x').value)+167*z*x,y:220+Number($('#camera-y').value)+167*z*y*Math.cos(tilt)};}
function renderSpace(){const svg=$('#space-svg');svg.replaceChildren();const ring=Array.from({length:100},(_,i)=>project(onCircle(i*TAU/100)));svg.append(el('polygon',{points:ring.map(p=>`${p.x},${p.y}`).join(' '),fill:'rgba(226,186,116,.07)',stroke:'#e2ba74','stroke-width':1.5}));const p=lab.points.map(project);Object.entries(colours).forEach(([name,color])=>{const diagonal=name==='AC'||name==='BD';if(!paths.has(name)||!(diagonal?$('#show-diagonals').checked:$('#show-sides').checked))return;const a=p[letters.indexOf(name[0])],b=p[letters.indexOf(name[1])];svg.append(el('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:color,'stroke-width':isolated.includes(name)?4:2,'stroke-dasharray':diagonal?'7 5':'none',opacity:isolated.length&&!isolated.includes(name)?.15:1}));});const labels=spreadLabels(p.map(v=>{const dx=v.x-280,dy=v.y-220,len=Math.hypot(dx,dy)||1;return{x:v.x+dx/len*25,y:v.y+dy/len*25};}));p.forEach((v,i)=>{const g=el('g',{class:'space-vertex',tabindex:0,role:'button','aria-label':`Move point ${letters[i]} on the shared circle with arrow keys`,'data-space-point':letters[i]});g.append(el('circle',{cx:v.x,cy:v.y,r:Math.max(24,22/Math.max(.1,svg.getBoundingClientRect().width/560)),fill:'transparent'}),el('circle',{cx:v.x,cy:v.y,r:6,fill:'#0a0d14',stroke:'#efe9dc','stroke-width':2.2,class:'space-dot'}),el('text',{x:labels[i].x,y:labels[i].y,'text-anchor':'middle',class:'space-label'},letters[i]));g.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();const t=Math.atan2(lab.points[i].y,lab.points[i].x)+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)*(e.altKey?.001745:.025);lab.remember();lab.move(lab.points[i],onCircle(t));lab.render();requestAnimationFrame(()=>svg.querySelector(`[data-space-point="${letters[i]}"]`)?.focus({preventScroll:true}));};g.onpointerdown=e=>{e.preventDefault();lab.remember();svg.setPointerCapture(e.pointerId);svg.dataset.drag=i;};svg.append(g);});}
$('#space-svg').onpointermove=e=>{const svg=e.currentTarget;if(svg.dataset.drag===undefined)return;const v=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()),yaw=Number($('#camera-yaw').value)*Math.PI/180,tilt=Number($('#camera-tilt').value)*Math.PI/180,z=Number($('#camera-zoom').value)/100;const x=(v.x-280-Number($('#camera-x').value))/(167*z),y=(v.y-220-Number($('#camera-y').value))/(167*z*Math.cos(tilt));const i=Number(svg.dataset.drag);lab.move(lab.points[i],{x:x*Math.cos(yaw)+y*Math.sin(yaw),y:-x*Math.sin(yaw)+y*Math.cos(yaw)},lab.snap);};
['pointerup','pointercancel','lostpointercapture'].forEach(type=>$('#space-svg').addEventListener(type,()=>delete $('#space-svg').dataset.drag));
all('.camera-controls input').forEach(n=>n.oninput=renderSpace);
$('#camera-reset').onclick=()=>{[[-20,'yaw'],[52,'tilt'],[100,'zoom'],[0,'x'],[0,'y']].forEach(([v,k])=>$('#camera-'+k).value=v);renderSpace();};$('#camera-top').onclick=()=>{$('#camera-tilt').value=0;$('#camera-yaw').value=0;renderSpace();};
function view(space){$('#flat-view').hidden=space;$('#space-view').hidden=!space;$('#view-2d').setAttribute('aria-pressed',String(!space));$('#view-3d').setAttribute('aria-pressed',String(space));renderSpace();}
$('#view-2d').onclick=()=>view(false);$('#view-3d').onclick=()=>view(true);
// Evidence notebook: use textContent for the learner's own writing.
let notebook=safeRead('ptolemy-notebook',[]);if(!Array.isArray(notebook))notebook=[];
function notebookView(){const body=$('#notebook-body');body.replaceChildren();notebook.forEach((r,i)=>{const tr=document.createElement('tr');[i+1,r.prediction,r.left,r.right,r.condition].forEach(value=>{const td=document.createElement('td');td.textContent=value;tr.append(td);});body.append(tr);});}
$('#record-shape').onclick=()=>{
  const choice=$('#experiment-verdict').value;
  if(!choice){$('#record-feedback').textContent='First choose whether the two totals agree or differ. Then check and record your prediction.';$('#experiment-verdict').focus();return;}
  const m=lab.metrics,equal=Math.abs(m.gap)<1e-9,correct=(choice==='equal')===equal;
  const reason=$('#experiment-prediction').value.trim().slice(0,500);
  const prediction=`${choice==='equal'?'Totals agree':'Totals differ'} — ${correct?'Correct':'Not quite'}${reason?'. '+reason:''}`;
  notebook.push({prediction,left:m.left.toFixed(6)+' cm²',right:m.right.toFixed(6)+' cm²',condition:equal?'Cyclic':'Off circle',points:lab.points.map(p=>({...p})),correct});
  notebook=notebook.slice(-50);const saved=save('ptolemy-notebook',notebook);notebookView();
  $('#record-feedback').textContent=`${correct?'Correct!':'Not quite.'} Trial recorded.${saved?' Saved in this browser.':' Browser storage is unavailable; download it to keep a copy.'}`;
  Object.keys(colours).forEach(n=>paths.add(n));showProducts();
  showResult({correct,step:3,explanation:equal?'The totals agree: all four pins lie on one circle. Move a pin along the rim and record another trial to test whether the pattern survives.':'The totals differ: D is off the circle, so the equality condition is lost. Restore D to the circle and test again to see the balance return.'});
};
$('#clear-notebook').onclick=()=>{notebook=[];save('ptolemy-notebook',notebook);notebookView();};
$('#download-notebook').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(notebook,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ptolemy-experiments.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
const prompts=['Move a pin, predict the totals, then record. Repeat for three different shapes.','Choose a prediction in the lab before revealing the totals. What would refute your guess?','The equation is hidden. Describe the pattern in words before revealing it again.','Use the segment readings in the laboratory to follow AB × CD, AD × BC and AC × BD. Select a segment to highlight it. Why is multiplying two lengths an area?','D is unlocked and moved inward. Compare the totals, explain the lost condition, then restore the circle.'];
function experiment(){const i=Number($('#experiment-stage').value);$('#experiment-prompt').textContent=prompts[i];lab.reset();if(lab.freeD)lab.setUnlocked(false,false);highlight();$('#experiment-prediction').value='';$('#experiment-verdict').value='';$('#record-feedback').textContent='';if(i===4){lab.setUnlocked(false,true);showProducts();}else if(i===2){showProducts();hideFormula(true);}else if(i===1){$('#product-reveal').hidden=true;hideFormula(true);}else if(i===3){showProducts();}}
$('#experiment-stage').onchange=experiment;$('#experiment-replay').onclick=experiment;$('#experiment-prompt').textContent=prompts[0];notebookView();
$('#reflection').value=safeRead('ptolemy-reflection','');$('#save-reflection').onclick=()=>$('#reflection-feedback').textContent=save('ptolemy-reflection',$('#reflection').value)?'Reflection saved in this browser.':'Storage is unavailable. Copy your reflection to keep it.';
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.documentElement.classList.contains('motion-paused')){const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('reveal-pending');observer.unobserve(e.target);}}),{threshold:.02});all('.museum-section').forEach(n=>{n.classList.add('reveal-pending');observer.observe(n);});}
hideFormula(true);update();

// Phones: lab controls sit under the figure, so show the result of each tap.
const labFigure=$('.lab-scene');
['#build-sides','#build-diagonals','#clear-paths','#experiment-replay'].forEach(id=>$(id).addEventListener('click',()=>showFigure(labFigure)));
all('[data-lab-preset],[data-connect]').forEach(b=>b.addEventListener('click',()=>showFigure(labFigure)));

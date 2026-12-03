// Discovery notebook — now lives on the Playground and reads the sandbox model.
import {diagrams,showFigure} from './app.js';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const diagram=diagrams.get('sandbox');
if(diagram&&$('#experiments')){
  const safeRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
  const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
  const productSegments={first:['AB','CD'],second:['AD','BC'],left:['AC','BD']};
  let isolated=[];

  function highlight(names=[]){
    isolated=names;
    Object.entries(diagram.lines).forEach(([name,line])=>{
      line.style.opacity=isolated.length&&!isolated.includes(name)?'.13':'1';
      line.style.strokeWidth=isolated.includes(name)?'5':'';
    });
    diagram.root.querySelector('svg').classList.toggle('isolating',isolated.length>0);
  }
  diagram.root.addEventListener('geometrychange',()=>{if(isolated.length)highlight(isolated);});

  let notebook=safeRead('ptolemy-notebook',[]);if(!Array.isArray(notebook))notebook=[];
  function notebookView(){const body=$('#notebook-body');if(!body)return;body.replaceChildren();notebook.forEach((r,i)=>{const tr=document.createElement('tr');[i+1,r.prediction,r.left,r.right,r.condition].forEach(value=>{const td=document.createElement('td');td.textContent=value;tr.append(td);});body.append(tr);});}

  $('#record-shape').onclick=()=>{const m=diagram.metrics;notebook.push({prediction:$('#experiment-prediction').value.slice(0,500)||'No prediction recorded',left:m.left.toFixed(6)+' cm²',right:m.right.toFixed(6)+' cm²',condition:Math.abs(m.gap)<1e-9?'Cyclic':'Off circle',points:diagram.points.map(p=>({...p}))});notebook=notebook.slice(-50);const saved=save('ptolemy-notebook',notebook);notebookView();$('#record-feedback').textContent=`Trial recorded.${saved?' Saved in this browser.':' Browser storage is unavailable; download it to keep a copy.'}`;showFigure(diagram.root.querySelector('svg'));};
  $('#clear-notebook').onclick=()=>{notebook=[];save('ptolemy-notebook',notebook);notebookView();};
  $('#download-notebook').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(notebook,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ptolemy-experiments.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};

  const prompts=[
    'Move the points, predict the totals, then record. Repeat for three different shapes.',
    'Choose a prediction before you record. What result would refute your guess?',
    'Investigate a new shape before looking at the totals. Describe the pattern in words first.',
    'Select a product to highlight its two segments. Why is multiplying two lengths an area?',
    'Every point is unlocked. Move one inward, compare the totals, explain the lost condition, then relock the circle.'
  ];
  function resetGeometry(){
    if(diagram.free)diagram.setUnlocked(true,false);
    diagram.preset('square',0);
    highlight();
  }
  function experiment(){
    const i=Number($('#experiment-stage').value);
    $('#experiment-prompt').textContent=prompts[i];
    resetGeometry();
    $('#experiment-prediction').value='';
    if(i===4){
      diagram.setUnlocked(true,true);
      const d=diagram.points[3];
      diagram.move(d,{x:d.x*.55,y:d.y*.55});
    }
    showFigure(diagram.root.querySelector('svg'));
  }
  $('#experiment-stage').onchange=experiment;
  $('#experiment-replay').onclick=experiment;
  $('#experiment-prompt').textContent=prompts[0];
  all('[data-product]').forEach(b=>b.onclick=()=>highlight(isolated.length===productSegments[b.dataset.product].length&&productSegments[b.dataset.product].every(n=>isolated.includes(n))?[]:productSegments[b.dataset.product]));
  notebookView();
}

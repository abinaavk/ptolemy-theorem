// Discovery notebook — it now lives on the Playground and follows the sandbox model.
import {diagrams,showFigure} from './app.js';

const $=s=>document.querySelector(s);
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
  }
  diagram.root.addEventListener('geometrychange',()=>{if(isolated.length)highlight(isolated);});

  let notebook=safeRead('ptolemy-notebook',[]);
  if(!Array.isArray(notebook))notebook=[];
  function notebookView(){
    const body=$('#notebook-body');
    if(!body)return;
    body.replaceChildren();
    notebook.forEach((trial,index)=>{
      const row=document.createElement('tr');
      [index+1,trial.prediction,trial.left,trial.right,trial.condition].forEach(value=>{
        const cell=document.createElement('td');
        cell.textContent=value;
        row.append(cell);
      });
      body.append(row);
    });
  }

  $('#record-shape').onclick=()=>{
    const m=diagram.metrics;
    notebook.push({
      prediction:$('#experiment-prediction').value.slice(0,500)||'No prediction recorded',
      left:m.left.toFixed(6)+' cm²',
      right:m.right.toFixed(6)+' cm²',
      condition:Math.abs(m.gap)<1e-9?'Cyclic':'Off circle',
      points:diagram.points.map(p=>({...p}))
    });
    notebook=notebook.slice(-50);
    const saved=save('ptolemy-notebook',notebook);
    notebookView();
    $('#record-feedback').textContent=`Trial recorded.${saved?' Saved in this browser.':' Browser storage is unavailable; download the notebook to keep a copy.'}`;
    showFigure(diagram.root.querySelector('svg'));
  };
  $('#clear-notebook').onclick=()=>{notebook=[];save('ptolemy-notebook',notebook);notebookView();};
  $('#download-notebook').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(notebook,null,2)],{type:'application/json'}));
    const link=document.createElement('a');
    link.href=url;link.download='ptolemy-experiments.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };

  const prompts=[
    'Move the points, predict the totals, then record. Repeat for three different shapes.',
    'Write a prediction before you record. What result would refute your guess?',
    'Investigate a new shape before you look at the totals. Then compare with the formula.',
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
      const point=diagram.points[3];
      diagram.move(point,{x:point.x*.55,y:point.y*.55});
    }
    showFigure(diagram.root.querySelector('svg'));
  }
  $('#experiment-stage').onchange=experiment;
  $('#experiment-replay').onclick=experiment;
  $('#experiment-prompt').textContent=prompts[0];
  document.querySelectorAll('[data-product]').forEach(button=>button.onclick=()=>{
    const names=productSegments[button.dataset.product];
    highlight(isolated.length===names.length&&names.every(name=>isolated.includes(name))?[]:names);
  });
  notebookView();
}

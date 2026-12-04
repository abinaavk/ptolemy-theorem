// One clock per demonstration; hidden figures consume no animation frames.
export function autoMotion({id, region, anchor, label, update, onPause=()=>{}}) {
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const controls=document.createElement('div');controls.className='auto-controls';
  const button=document.createElement('button');button.type='button';button.id=id;
  button.className='chip auto-motion';controls.append(button);anchor.after(controls);
  const note=document.createElement('span');note.className='footnote';controls.append(note);
  const announcements=[...region.querySelectorAll('[aria-live],[role=status]')].map(node=>[node,node.getAttribute('aria-live')]);
  let playing=!preference.matches, visible=false, frame=0, last=null, elapsed=0;
  const blocked=()=>preference.matches||document.documentElement.classList.contains('motion-paused');
  function paint(){
    announcements.forEach(([node,value])=>{if(playing&&!blocked())node.setAttribute('aria-live','off');else if(value===null)node.removeAttribute('aria-live');else node.setAttribute('aria-live',value);});
    button.disabled=blocked();button.setAttribute('aria-pressed',String(playing&&!blocked()));
    button.textContent=playing&&!blocked()?`Pause ${label}`:`Auto ${label}`;
    note.textContent=blocked()?'Paused for reduced motion.':'Manual controls pause auto.';
  }
  function sync(){
    cancelAnimationFrame(frame);frame=0;last=null;paint();
    if(playing&&visible&&!document.hidden&&!blocked())frame=requestAnimationFrame(tick);
  }
  function tick(now){
    if(last!==null){const dt=Math.min((now-last)/1000,.05);elapsed+=dt;update(dt,elapsed);}
    last=now;frame=requestAnimationFrame(tick);
  }
  function pause(){playing=false;onPause();sync();}
  button.addEventListener('click',()=>{playing=!playing;if(!playing)onPause();sync();});
  // Capture before input handlers so an animation never overwrites a manual move.
  for(const type of ['pointerdown','keydown','input','click','focusin'])region.addEventListener(type,e=>{
    if(e.isTrusted&&!controls.contains(e.target)&&e.target.closest('button,input,select,svg'))pause();
  },true);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.05}).observe(region);
  document.addEventListener('visibilitychange',sync);
  preference.addEventListener('change',()=>{if(preference.matches)pause();else sync();});
  new MutationObserver(()=>{if(blocked())onPause();sync();}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  paint();return {pause};
}

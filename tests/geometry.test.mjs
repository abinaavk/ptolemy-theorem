import assert from 'node:assert/strict';
import {products,onCircle,construction,angleAt,presetPoints,distance,projectDistinctToCircle} from '../static/js/geometry.js';
let seed=2026;function random(){seed=(1664525*seed+1013904223)>>>0;return seed/2**32;}
let maxError=0,maxProofError=0;
for(let i=0;i<10000;i++){
  const angles=Array.from({length:4},()=>random()*Math.PI*2).sort((a,b)=>a-b),p=angles.map(onCircle),m=products(p);
  maxError=Math.max(maxError,Math.abs(m.gap));assert.ok(Math.abs(m.gap)<1e-9,`Ptolemy identity sample ${i}`);
  const cut=construction(p),[a,b,c,d]=p;assert.ok(cut.t>0&&cut.t<1,`P inside AC sample ${i}`);
  const check=(x,y)=>{const error=Math.abs(x-y);maxProofError=Math.max(maxProofError,error);assert.ok(error<1e-7,`Proof sample ${i}: ${error}`);};
  check(distance(a,cut)*m.lengths.BD,m.lengths.AB*m.lengths.CD);check(distance(c,cut)*m.lengths.BD,m.lengths.AD*m.lengths.BC);
  // Avoid unstable acos derivatives in near-degenerate triangles.
  if(Math.min(...Object.values(m.lengths))>1e-3){check(angleAt(a,b,cut),angleAt(d,b,c));check(angleAt(a,b,d),angleAt(cut,b,c));check(angleAt(b,d,a),angleAt(b,c,cut));}
  const free=p.map(q=>({...q}));free[3].x*=.2+random()*1.5;free[3].y*=.2+random()*1.5;assert.ok(products(free).gap>=-1e-9,`Off-circle inequality ${i}`);
}
for(const name of ['square','rectangle','trapezoid'])assert.ok(Math.abs(products(presetPoints(name)).gap)<1e-9);
const square=products(presetPoints('square'));assert.ok(Math.abs(square.left-4)<1e-9);
console.log(`PASS: 10,000 cyclic identities, 10,000 off-circle inequalities, both similarity products, angle correspondences, P inside AC, and all presets. Max identity error ${maxError}; max proof error ${maxProofError}.`);

const relocked=projectDistinctToCircle([{x:0,y:0},{x:.4,y:0},{x:.8,y:0},{x:1.2,y:0}]);
for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)assert.ok(distance(relocked[i],relocked[j])>=.045);
assert.ok(Math.abs(products(relocked).gap)<1e-9);
console.log('PASS: relocking points on the same ray preserves four distinct cyclic vertices.');

// A vertex must retain its identity and stay between its two neighbours.
const {constrainedPoint}=await import('../static/js/geometry.js');
for(let k=0;k<1000;k++){
  const p=presetPoints('square');const i=k%4,target=onCircle(random()*Math.PI*2);
  p[i]=constrainedPoint(p,i,target,k%2===0);
  assert.ok(Math.abs(products(p).gap)<1e-9,'Dragging preserves boundary order and the identity');
  assert.ok(distance(p[i],p[(i+1)%4])>=.0549,'Next neighbour has a safe gap');
  assert.ok(distance(p[i],p[(i+3)%4])>=.0549,'Previous neighbour has a safe gap');
}
console.log('PASS: 1,000 constrained drags retain cyclic order, separation and equality.');

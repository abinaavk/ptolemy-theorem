import assert from 'node:assert/strict';
import {products,onCircle,construction,angleAt,presetPoints,distance,projectDistinctToCircle,similarityPoint,distanceToSegment} from '../static/js/geometry.js';
let seed=2026;function random(){seed=(1664525*seed+1013904223)>>>0;return seed/2**32;}
let maxError=0,maxProofError=0;
for(let i=0;i<10000;i++){
  const angles=Array.from({length:4},()=>random()*Math.PI*2).sort((a,b)=>a-b),p=angles.map(onCircle),m=products(p);
  maxError=Math.max(maxError,Math.abs(m.gap));assert.ok(Math.abs(m.gap)<1e-9,`Ptolemy identity sample ${i}`);
  const cut=construction(p),[a,b,c,d]=p;assert.ok(cut.t>0&&cut.t<1,`K inside AC sample ${i}`);
  const check=(x,y)=>{const error=Math.abs(x-y);maxProofError=Math.max(maxProofError,error);assert.ok(error<1e-7,`Proof sample ${i}: ${error}`);};
  check(distance(a,cut)*m.lengths.BD,m.lengths.AB*m.lengths.CD);check(distance(c,cut)*m.lengths.BD,m.lengths.AD*m.lengths.BC);
  // Avoid unstable acos derivatives in near-degenerate triangles.
  if(Math.min(...Object.values(m.lengths))>1e-3){check(angleAt(a,b,cut),angleAt(d,b,c));check(angleAt(a,b,d),angleAt(cut,b,c));check(angleAt(b,d,a),angleAt(b,c,cut));}
  const free=p.map(q=>({...q}));free[3].x*=.2+random()*1.5;free[3].y*=.2+random()*1.5;assert.ok(products(free).gap>=-1e-9,`Off-circle inequality ${i}`);
}
for(const name of ['square','rectangle','trapezoid'])assert.ok(Math.abs(products(presetPoints(name)).gap)<1e-9);
const square=products(presetPoints('square'));assert.ok(Math.abs(square.left-4)<1e-9);
console.log(`PASS: 10,000 cyclic identities, 10,000 off-circle inequalities, both similarity products, angle correspondences, K inside AC, and all presets. Max identity error ${maxError}; max proof error ${maxProofError}.`);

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

// Specification examples and constrained off-circle geometry.
const {isStrictConvex,convexMove}=await import('../static/js/geometry.js');
const template=products(presetPoints('template25'),12.5);
for(const [key,value]of Object.entries({AB:7,BC:24,CD:20,AD:15,AC:25,BD:20}))assert.ok(Math.abs(template.lengths[key]-value)<1e-10,key);
const rect=products(presetPoints('rectangle'),2.5);assert.ok(Math.abs(rect.left-25)<1e-10);assert.ok(Math.abs(rect.first-9)<1e-10);assert.ok(Math.abs(rect.second-16)<1e-10);
for(let i=0;i<2000;i++){const p=presetPoints('template25');p[3]=convexMove(p,3,{x:(random()-.5)*6,y:(random()-.5)*6});assert.ok(isStrictConvex(p));assert.ok(products(p).gap>=-1e-9);}
console.log('PASS: exact 25 cm example, 3×4 area tiles, and 2,000 convex off-circle moves.');

// Beyond the circle: K lies on AC exactly when the four vertices are concyclic.
for(const name of ['square','rectangle','trapezoid']){
  const cyclic=presetPoints(name), k=similarityPoint(cyclic);
  assert.ok(distanceToSegment(k,cyclic[0],cyclic[2]).distance<1e-9,`${name}: cyclic K lies on AC`);
}
const circleQuad=presetPoints('square');const a=circleQuad[0],b=circleQuad[1],c=circleQuad[2];
const at=(degrees,r)=>({x:r*Math.cos(degrees*Math.PI/180),y:r*Math.sin(degrees*Math.PI/180)});
for(let i=0;i<200;i++){
  const radius=.45+random()*.55, d=at(70+random()*160,radius), points=[a,b,c,d];
  const k=similarityPoint(points), gap=products(points).gap;
  assert.ok(Number.isFinite(k.x)&&Number.isFinite(k.y),'K is finite off the circle');
  assert.ok(gap>=-1e-9,`Ptolemy inequality holds at radius ${radius}`);
  const off=distanceToSegment(k,a,c).distance;
  if(radius<.999)assert.ok(off>1e-6,`K leaves AC at radius ${radius}`);
  assert.ok(Math.abs(distance(a,k)*distance(b,d)-distance(a,b)*distance(c,d))<1e-9,'AK·BD = AB·CD');
  assert.ok(Math.abs(distance(k,c)*distance(b,d)-distance(a,d)*distance(b,c))<1e-9,'KC·BD = AD·BC');
}
console.log('PASS: constructed K lies on AC when cyclic, leaves AC off the circle, and keeps both similarity products.');

const templatePoints=presetPoints('template25');templatePoints[3].x*=.6;templatePoints[3].y*=.6;const restored=projectDistinctToCircle(templatePoints);for(let i=0;i<3;i++)assert.ok(distance(restored[i],templatePoints[i])<1e-12,'Restoring D preserves A, B and C identities');assert.ok(isStrictConvex(restored));

import assert from 'node:assert/strict';
import model from '../stage7-engine.js';
const {fromTerms,phase,denominator,pendingGroups,pendingCombinations,multiply,swap,expand,combine,toLinear,exact}=model;
const examples=[
 {l:[[1,2,3,5]],r:[[1,0,7,1]],solution:[16n,1n]},
 {l:[[1,1,2,3],[1,1,-1,2]],r:[[1,0,4,1]],solution:[23n,5n]},
 {l:[[1,3,-4,4],[-1,1,2,3]],r:[[1,0,5,1]],solution:[16n,1n]},
 {l:[[1,-3,-5,2]],r:[[1,-2,-10,3]],solution:[1n,1n]},
 {l:[[1,0,5,1],[-1,2,-6,4]],r:[[1,3,-1,2]],solution:[7n,2n]},
 {l:[[1,2,-3,6],[-1,3,1,4]],r:[[1,0,2,1],[-1,1,0,1]],solution:[33n,7n]}
];
function verify(s,[n,d]){
 const e=exact(s),[a,b]=e.left,[c,k]=e.right;
 assert.notEqual(a,c);
 assert.equal((a-c)*n,(k-b)*d);
}
for(const {l,r,solution} of examples){
 let s=fromTerms(l,r);
 verify(s,solution);
 assert.equal(phase(s),'denominator');
 assert.equal(multiply(s,0).error,'zeroMultiply');
 assert.equal(multiply(s,1).error,'unchanged');
 assert.equal(multiply(s,'1000000001').error,'limit');
 assert.equal(toLinear(s).error,'finishStructure');
 const original=s;
 s=swap(s).state;verify(s,solution);
 s=swap(s).state;assert.deepEqual(s,original);
 if(denominator(s)>2n&&denominator(s)%2n===0n){
  s=multiply(s,2).state;verify(s,solution);
  assert.equal(phase(s),'denominator');
 }
 const multiple=denominator(s)*2n;
 const before=s;
 s=multiply(s,multiple).state;verify(s,solution);
 assert.equal(denominator(s),1n);
 assert.notEqual(s,before);
 assert.equal(phase(s),'expand');
 while(phase(s)==='expand'){
  const {side,index,term:t}=pendingGroups(s)[0],x=t.k*t.a,b=t.k*t.b;
  assert.equal(expand(s,side,index,x+1n,b<0n?'-':'+',b<0n?-b:b).error,'coefficient');
  assert.equal(expand(s,side,index,x,b<0n?'+':'-',b<0n?-b:b).error,'sign');
  assert.equal(expand(s,side,index,x,b<0n?'-':'+',(b<0n?-b:b)+1n).error,'constant');
  s=expand(s,side,index,x,b<0n?'-':'+',b<0n?-b:b).state;verify(s,solution);
 }
 while(phase(s)==='combine'){
  const {side,kind,values}=pendingCombinations(s)[0],n=values.reduce((a,b)=>a+b,0n);
  assert.equal(combine(s,side,kind,n+1n).error,'combine');
  s=combine(s,side,kind,n).state;verify(s,solution);
 }
 assert.equal(phase(s),'linear');
 const [a,b,c,d]=toLinear(s).state.map(BigInt);
 assert.equal((a-c)*solution[0],(d-b)*solution[1]);
 verify(original,solution);
}
console.log('Stage 7 structural engine: six patterns, partial clearing, nonminimal common multiple, errors, swapping, immutable history and exact solution checks passed.');

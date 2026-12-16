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
// +1 does not require an expansion step; -1 still does.
const direct=multiply(fromTerms([[1,2,3,5]],[[1,0,7,1]]),5).state;
assert.equal(phase(direct),'linear');
assert.deepEqual(toLinear(direct).state,[2,3,0,35]);
const negative=multiply(fromTerms([[-1,2,3,5]],[[1,0,7,1]]),5).state;
assert.equal(phase(negative),'expand');
assert.equal(pendingGroups(negative)[0].term.k,-1n);
let both=fromTerms([[1,2,0,1],[1,0,4,1],[1,3,0,1],[-1,0,3,1]],[[1,0,24,1]]);
assert.equal(phase(both),'combine');
assert.equal(model.combineSide(both,'left',4,'+',1).error,'combineCoefficient');
assert.equal(model.combineSide(both,'left',5,'-',1).error,'combineSign');
assert.equal(model.combineSide(both,'left',5,'+',2).error,'combineConstant');
assert.deepEqual(toLinear(model.combineSide(both,'left',5,'+',1).state).state,[5,1,0,24]);
const zero=fromTerms([[1,2,0,1],[-1,2,0,1],[1,0,3,1],[-1,0,3,1]],[[1,1,0,1]]);
for(const sign of ['+','-'])assert.deepEqual(toLinear(model.combineSide(zero,'left',0,sign,0).state).state,[0,0,1,0]);
// Common misconceptions: reversed factors, omitted right side and missing parentheses.
const sample=fromTerms([[1,3,1,4],[1,1,-1,3]],[[-1,0,8,1]]);
const candidates=model.clearDistractors(sample,12);
assert.deepEqual(candidates.map(c=>c.code),['clearFactors','clearRight','clearBrackets']);
assert.deepEqual(exact(candidates[0].state).left,[15n,1n]);
assert.deepEqual(exact(candidates[0].state).right,[0n,-96n]);
assert.deepEqual(exact(candidates[1].state).left,[13n,-1n]);
assert.deepEqual(exact(candidates[1].state).right,[0n,-8n]);
const solutionZero=fromTerms([[1,1,3,2]],[[1,1,3,2],[1,1,0,1]]);
assert.ok(!model.clearDistractors(solutionZero,2).some(c=>c.code==='clearRight'));
console.log('Stage 7 structural engine: six patterns, partial clearing, nonminimal common multiple, errors, swapping, immutable history and exact solution checks passed.');

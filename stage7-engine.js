/* Stage 7: structural, exact equation transformations.
   A term is k(a*x+b)/d; k is signed, d is positive.
   Keep numerator groups intact until the learner explicitly expands them.
   This module is UI-independent; it does not read or write learning records. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.BalanceStage7=api;
})(globalThis,function(){
 'use strict';
 const LIMIT=1000000000n;
 const abs=n=>n<0n?-n:n;
 function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a||1n;}
 const lcm=(a,b)=>a/gcd(a,b)*b;
 function integer(value){
  if(typeof value==='bigint')return value;
  if(typeof value==='number'&&Number.isSafeInteger(value))return BigInt(value);
  if(typeof value==='string'&&/^[-+]?\d{1,10}$/.test(value))return BigInt(value);
  throw Error('invalid');
 }
 function term(k,a,b,d=1n){
  [k,a,b,d]=[k,a,b,d].map(integer);
  if(d<=0n)throw Error('invalid');
  const g=gcd(k,d);k/=g;d/=g;
  if([k,a,b,d,k*a,k*b].some(v=>abs(v)>LIMIT))throw Error('limit');
  return Object.freeze({k,a,b,d});
 }
 const atom=(kind,n)=>kind==='x'?term(n,1,0):term(n,0,1);
 // A numerator whose multiplier is +1 and denominator is 1 needs no brackets.
 const clean=ts=>Object.freeze(ts.filter(t=>t.k&&(t.a||t.b)).flatMap(t=>
  t.d===1n&&t.k===1n&&t.a&&t.b?[atom('x',t.a),atom('number',t.b)]:[t]));
 const state=(left,right)=>Object.freeze({left:clean(left),right:clean(right)});
 function fromTerms(left,right){
  const make=([sign,a,b,d])=>{
   if(sign!==1&&sign!==-1)throw Error('invalid');
   return term(sign,a,b,d);
  };
  return state(left.map(make),right.map(make));
 }
 const all=s=>[...s.left,...s.right];
 const denominator=s=>all(s).reduce((v,t)=>lcm(v,t.d),1n);
 const isGroup=t=>t.a!==0n&&t.b!==0n;
 function pendingGroups(s){
  return ['left','right'].flatMap(side=>s[side].flatMap((t,index)=>isGroup(t)?[{side,index,term:t}]:[]));
 }
 function pendingCombinations(s){
  const result=[];
  for(const side of ['left','right'])for(const kind of ['x','number']){
   const entries=s[side].map((t,index)=>({t,index})).filter(({t})=>kind==='x'?t.a!==0n&&t.b===0n:t.a===0n&&t.b!==0n);
   if(entries.length>1)result.push({side,kind,indices:entries.map(e=>e.index),values:entries.map(({t})=>t.k*(kind==='x'?t.a:t.b))});
  }
  return result;
 }
 function phase(s){return denominator(s)>1n?'denominator':pendingGroups(s).length?'expand':pendingCombinations(s).length?'combine':'linear';}
 function multiply(s,value){
  try{
   const n=integer(value);if(!n)return {error:'zeroMultiply'};
   if(phase(s)!=='denominator')return {error:'finishStructure'};
   if(n===1n)return {error:'unchanged'};
   if(abs(n)>LIMIT)return {error:'limit'};
   const map=ts=>ts.map(t=>term(t.k*n,t.a,t.b,t.d));
   return {state:state(map(s.left),map(s.right))};
  }catch(e){return {error:e.message==='limit'?'limit':'invalid'};}
 }
 function swap(s){return {state:state(s.right,s.left)};}
 function expand(s,side,index,coefficient,sign,magnitude){
  if(phase(s)!=='expand')return {error:'wrongPhase'};
  const t=s[side]?.[index];if(!t||!isGroup(t))return {error:'invalid'};
  let x,m;
  try{x=integer(coefficient);m=integer(magnitude);}catch{return {error:'invalid'};}
  if(!['+','-','−'].includes(sign)||m<0n)return {error:'invalid'};
  const b=sign==='+'?m:-m;
  if(x!==t.k*t.a)return {error:'coefficient'};
  if((b<0n)!==(t.k*t.b<0n))return {error:'sign'};
  if(b!==t.k*t.b)return {error:'constant'};
  const ts=s[side].slice();ts.splice(index,1,atom('x',x),atom('number',b));
  return {state:side==='left'?state(ts,s.right):state(s.left,ts)};
 }
 function combine(s,side,kind,value){
  if(phase(s)!=='combine')return {error:'wrongPhase'};
  const group=pendingCombinations(s).find(g=>g.side===side&&g.kind===kind);
  if(!group)return {error:'invalid'};
  let n;try{n=integer(value);}catch{return {error:'invalid'};}
  const expected=group.values.reduce((a,b)=>a+b,0n);
  if(n!==expected)return {error:'combine'};
  if(abs(n)>LIMIT)return {error:'limit'};
  const first=group.indices[0],indices=new Set(group.indices);
  const ts=s[side].flatMap((t,i)=>i===first?[atom(kind,n)]:indices.has(i)?[]:[t]);
  return {state:side==='left'?state(ts,s.right):state(s.left,ts)};
 }
 function coefficients(ts,D=1n){
  return ts.reduce(([a,b],t)=>[a+t.k*t.a*(D/t.d),b+t.k*t.b*(D/t.d)],[0n,0n]);
 }
 function combineSide(s,side,coefficient,sign,magnitude){
  if(phase(s)!=='combine'||!['left','right'].includes(side)||!pendingCombinations(s).some(g=>g.side===side))return {error:'wrongPhase'};
  let a,m;try{a=integer(coefficient);m=integer(magnitude);}catch{return {error:'invalid'};}
  if(!['+','-','−'].includes(sign)||m<0n)return {error:'invalid'};
  const b=sign==='+'?m:-m,[expectedA,expectedB]=coefficients(s[side]);
  if(a!==expectedA)return {error:'combineCoefficient'};
  if(m!==0n&&expectedB!==0n&&(b<0n)!==(expectedB<0n))return {error:'combineSign'};
  if(b!==expectedB)return {error:'combineConstant'};
  if([a,b].some(n=>abs(n)>LIMIT))return {error:'limit'};
  const ts=[atom('x',a),atom('number',b)];
  return {state:side==='left'?state(ts,s.right):state(s.left,ts)};
 }
 function toLinear(s){
  if(phase(s)!=='linear')return {error:'finishStructure'};
  const result=[...coefficients(s.left),...coefficients(s.right)];
  if(result.some(n=>abs(n)>LIMIT))return {error:'limit'};
  return {state:result.map(Number)};
 }
 // Wrong answers are built from plausible operations on the original terms.
 // Reject any candidate with the same solution set (or the same equation).
 function clearDistractors(before,value){
  const n=integer(value),correct=multiply(before,n).state;
  if(!correct||denominator(correct)!==1n)return [];
  const e=exact(correct),A=e.left[0]-e.right[0],B=e.right[1]-e.left[1];
  const key=s=>JSON.stringify(s,(_,v)=>typeof v==='bigint'?String(v):v);
  const seen=new Set([key(correct)]),out=[];
  function add(code,wrong){
   const w=exact(wrong),a=w.left[0]-w.right[0],b=w.right[1]-w.left[1];
   if((a!==0n&&a*B===A*b)||(a===0n&&b===0n)||seen.has(key(wrong)))return;
   seen.add(key(wrong));out.push({code,state:wrong});
  }
  function attempt(code,fn){try{add(code,fn());}catch{/* A distractor may exceed the display limit. */}}
  const scaled=ts=>ts.map(t=>term(t.k*n,t.a,t.b,t.d));
  const denoms=[...new Set(all(before).filter(t=>t.d>1n).map(t=>t.d))];
  if(denoms.length>1){
   // Exchange the clearing factors for the first two distinct denominators.
   const [p,q]=denoms;
   const reverse=ts=>ts.map(t=>t.d===p?term(t.k*(n/q),t.a,t.b):t.d===q?term(t.k*(n/p),t.a,t.b):term(t.k*n,t.a,t.b,t.d));
   attempt('clearFactors',()=>state(reverse(before.left),reverse(before.right)));
  }
  attempt('clearRight',()=>state(scaled(before.left),before.right));
  for(const {side,index,term:t} of pendingGroups(correct)){
   attempt('clearBrackets',()=>{
    const ts=correct[side].slice();
    ts.splice(index,1,atom('x',t.k*t.a),atom('number',t.b));
    return side==='left'?state(ts,correct.right):state(correct.left,ts);
   });
  }
  // Other common omission: an integer term on the left was not multiplied.
  for(const [i,t] of before.left.entries())if(t.d===1n){
   attempt('clearTerm',()=>state(before.left.map((v,j)=>j===i?v:term(v.k*n,v.a,v.b,v.d)),scaled(before.right)));
  }
  return out.slice(0,3);
 }
 function exact(s){
  const d=denominator(s);return {d,left:coefficients(s.left,d),right:coefficients(s.right,d)};
 }
 return Object.freeze({fromTerms,denominator,phase,pendingGroups,pendingCombinations,multiply,swap,expand,combine,combineSide,toLinear,exact,clearDistractors});
});

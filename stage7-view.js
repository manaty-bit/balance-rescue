/* Stage 7 rendering helpers. MathML preserves numerator grouping and operator spacing. */
(function(root){
 'use strict';
 const NS='http://www.w3.org/1998/Math/MathML';
 const abs=n=>n<0n?-n:n;
 function node(tag,value){const e=document.createElementNS(NS,tag);if(value!==undefined)e.textContent=String(value);return e;}
 const op=value=>node('mo',value),num=value=>node('mn',value),variable=()=>node('mi','x');
 function polynomial(a,b){
  const row=node('mrow');
  if(a){
   if(a<0n)row.append(op('−'));
   if(abs(a)!==1n)row.append(num(abs(a)));
   row.append(variable());
  }
  if(b||!a){
   if(b<0n)row.append(op('−'));else if(a)row.append(op('+'));
   row.append(num(abs(b)));
  }
  return row;
 }
 function signedParts(t){
  if(t.a&&t.b)return {negative:t.k<0n,group:true,k:abs(t.k),a:t.a,b:t.b,d:t.d};
  const a=t.k*t.a,b=t.k*t.b,negative=(a||b)<0n;
  return {negative,group:false,k:1n,a:abs(a),b:abs(b),d:t.d};
 }
 function appendTerm(row,t,first,omitGroup=false){
  if(omitGroup&&t.a&&t.b&&t.d===1n){
   appendTerm(row,{k:1n,a:t.k*t.a,b:0n,d:1n},first);
   appendTerm(row,{k:1n,a:0n,b:t.b,d:1n},false);
   return;
  }
  const p=signedParts(t);
  if(p.negative)row.append(op('−'));else if(!first)row.append(op('+'));
  if(p.group&&p.k!==1n)row.append(num(p.k));
  if(p.d>1n){
   const fraction=node('mfrac');
   fraction.append(polynomial(p.a,p.b),num(p.d));row.append(fraction);
  }else if(p.group){
   if(!omitGroup)row.append(op('('));
   row.append(polynomial(p.a,p.b));
   if(!omitGroup)row.append(op(')'));
  }else row.append(polynomial(p.a,p.b));
 }
 function side(terms,wrongIndex=-1){
  const row=node('mrow');
  if(!terms.length)row.append(num(0));
  terms.forEach((t,i)=>appendTerm(row,t,i===0,i===wrongIndex));
  return row;
 }
 function equation(s,wrong=null){
  const math=node('math'),row=node('mrow');
  row.append(side(s.left,wrong?.side==='left'?wrong.index:-1),op('='),side(s.right,wrong?.side==='right'?wrong.index:-1));
  math.append(row);return math;
 }
 function weight(t,first=true){
  const math=node('math'),row=node('mrow');appendTerm(row,t,first);math.append(row);return math;
 }
 function paintPan(target,terms){
  target.dataset.group='true';target.replaceChildren();
  const row=document.createElement('div');row.className='pan-row stage7-pan-row';
  for(const [i,t] of terms.entries()){
   const tile=document.createElement('span'),p=signedParts(t);
   tile.className='token stage7-weight'+(p.negative?' negative':'')+(t.a&&!t.b?' variable':'');
   tile.dataset.bundle='true';tile.dataset.termIndex=String(i);tile.append(weight(t,i===0));row.append(tile);
  }
  if(!terms.length){
   const tile=document.createElement('span');tile.className='token stage7-weight';tile.append(weight({k:1n,a:0n,b:0n,d:1n}));row.append(tile);
  }
  target.append(row);
 }
 function textTerm(t,first=true){
  const p=signedParts(t);
  const poly=(a,b)=>{
   const x=a?(a<0n?'−':'')+(abs(a)===1n?'':String(abs(a)))+'x':'';
   return x+(b||!a?(b<0n?'−':x?'+':'')+String(abs(b)):'');
  };
  const prefix=p.negative?'−':first?'':'+';
  const body=poly(p.a,p.b);
  return prefix+(p.group&&p.k!==1n?String(p.k):'')+(p.d>1n?(p.group?'('+body+')':body)+'/'+p.d:p.group?'('+body+')':body);
 }
 function textEquation(s){return ['left','right'].map(k=>s[k].map((t,i)=>textTerm(t,i===0)).join(' ')||'0').join(' = ');}
 root.BalanceStage7View=Object.freeze({equation,weight,paintPan,textEquation});
})(globalThis);

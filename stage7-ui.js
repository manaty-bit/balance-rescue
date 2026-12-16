/* The structural part of Stage 7 uses the same board and the existing
   controls container. It does not manage navigation or learning records. */
(function(root){
 'use strict';
 const M=root.BalanceStage7,V=root.BalanceStage7View;
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 function button(text,fn,cls){
  const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;
 }
 const ns='http://www.w3.org/1998/Math/MathML';
 function math(tag,text){const e=document.createElementNS(ns,tag);if(text!==undefined)e.textContent=text;return e;}
 const abs=n=>n<0n?-n:n;
 function signedSum(values,kind){
  const out=math('math'),row=math('mrow');
  values.forEach((n,i)=>{
   if(n<0n||i)row.append(math('mo',n<0n?'−':'+'));
   if(kind!=='x'||abs(n)!==1n)row.append(math('mn',String(abs(n))));
   if(kind==='x')row.append(math('mi','x'));
  });
  row.append(math('mo','='));out.append(row);return out;
 }
 function render(container,s,opts){
  const {ja,memory:mem,pending}=opts;
  const phase=pending?'checkClear':M.phase(s);
  container.replaceChildren();container.hidden=false;
  const title=el('h2',ja?{checkClear:'分母を払った式を選ぼう',denominator:'両辺に何をかける？',expand:'分配法則でかっこを外そう',combine:'同類項をまとめよう'}[phase]:{checkClear:'Choose the equation after clearing denominators',denominator:'Multiply both sides by what?',expand:'Expand the brackets',combine:'Combine like terms'}[phase]);
  container.append(title);
  const message=el('p',mem.message||'','guide-message');message.setAttribute('role','status');
  function fail(code){
   const text=(ja?{coefficient:'文字の項にかっこの外の数をかけよう。',sign:'かっこの外の符号は、中の両方の項にかかるよ。',constant:'定数項にもかっこの外の数をかけよう。',combine:'符号を含めて同じ種類の項を計算しよう。',clear:'分子全体をひとまとまりにし、すべての項に同じ数をかけよう。',multiple:'すべての分母で割り切れる最小の正の整数を選ぼう。',limit:'表示できる桁数を超えます。別の操作を選ぼう。',invalid:'入力を確かめよう。'}:{coefficient:'Multiply the variable term by the outside number.',sign:'Distribute the outside sign to both terms.',constant:'Multiply the constant by the outside number too.',combine:'Check the signs and add like terms.',clear:'Keep each numerator grouped and multiply every term.',multiple:'Choose the least positive common multiple.',limit:'That exceeds the board limit. Choose another operation.',invalid:'Check your input.'})[code]|| (ja?'入力を確かめよう。':'Check your input.');
   mem.message=text;message.textContent=text;opts.onWrong(code);
  }
  if(phase==='checkClear'){
   container.append(el('p',ja?'かっこを外す前の式を選ぼう。':'Choose the equation before expanding any brackets.'));
   const choices=el('div',undefined,'guide-choices stage7-choices');
   const options=[null,...pending.wrong];
   if(!mem.order)mem.order=options.map((_,i)=>i).sort(()=>Math.random()-.5);
   for(const i of mem.order){
    const b=button(undefined,()=>{if(i===0)opts.onConfirm();else{fail('clear');b.dataset.wrong='true';}});
    b.dataset.stage7Choice=i===0?'correct':'wrong';
    b.append(V.equation(pending.state,options[i]));choices.append(b);
   }
   container.append(choices,message);return;
  }
  if(phase==='denominator'){
   const D=M.denominator(s);
   container.append(el('p',ja?'すべての分母を払える最小の正の整数を選ぼう。':'Choose the least positive integer that clears every denominator.'));
   const values=[...new Set([D,D+1n,D-1n,D*2n].filter(n=>n>0n).map(String))];
   if(!mem.order)mem.order=values.map((_,i)=>i).sort(()=>Math.random()-.5);
   const choices=el('div',undefined,'guide-choices stage7-choices');
   for(const i of mem.order){
    const n=values[i],b=button('× '+n,()=>{if(BigInt(n)===D)opts.onMultiply(Number(n));else{fail('multiple');b.dataset.wrong='true';}});
    b.dataset.stage7Multiplier=n;choices.append(b);
   }
   container.append(choices,message);return;
  }
  if(phase==='expand'){
   const groups=M.pendingGroups(s),choices=el('div',undefined,'stage7-group-list');
   for(const {side,index,term} of groups){
    const key=side+':'+index,b=button(undefined,()=>{mem.selected=key;mem.raw=['','',''];mem.slot=0;mem.message='';render(container,s,opts);container.querySelector('input')?.focus({preventScroll:true});});
    b.dataset.stage7Group=key;b.setAttribute('aria-pressed',String(mem.selected===key));
    b.append(el('span',ja?(side==='left'?'左辺':'右辺'):side),V.weight(term));choices.append(b);
   }
   container.append(el('p',ja?'開くおもりを選ぼう。':'Choose a grouped weight to open.'),choices);
   const g=groups.find(g=>g.side+':'+g.index===mem.selected);
   if(!g){container.append(message);return;}
   opts.onTarget?.(g.side,[g.index]);
   const prompt=el('div',undefined,'sign-line sign-math');prompt.append(V.weight(g.term),math('math'));prompt.lastChild.append(math('mo','='));container.append(prompt);
   const fields=el('div',undefined,'expand-fields expand-fields-split'),inputs=[];
   mem.raw??=['','',''];mem.slot??=0;
   const labels=ja?['文字の係数','演算符号','定数の大きさ']:['Coefficient','Operation','Constant magnitude'];
   const check=button(ja?'展開を確かめる':'Check expansion',()=>{
    const result=opts.onExpand(g.side,g.index,...mem.raw);
    if(result){fail(result);select(result==='coefficient'?0:result==='sign'?1:2);}
   },'primary stage7-check');
   function valid(){return /^[-+]?\d+$/.test(mem.raw[0])&&/^[+-]$/.test(mem.raw[1])&&/^\d+$/.test(mem.raw[2]);}
   function sync(){
    inputs.forEach((e,i)=>{e.value=mem.raw[i].replace('-','−');e.classList.toggle('active-slot',i===mem.slot);});
    check.disabled=!valid();
   }
   function select(i){mem.slot=i;sync();inputs[i].focus({preventScroll:true});}
   for(let i=0;i<3;i++){
    const label=el('label',undefined,'expand-field'),slot=el('span',undefined,'expand-value'),input=el('input');
    input.type='text';input.inputMode='none';input.autocomplete='off';input.maxLength=i===1?1:10;input.placeholder='□';input.dataset.stage7Input=String(i);input.setAttribute('aria-label',labels[i]);
    input.onfocus=()=>{mem.slot=i;sync();};
    input.oninput=()=>{const raw=input.value.replace(/−/g,'-');mem.raw[i]=i===0?raw.replace(/[^0-9+\-]/g,'').replace(/(?!^)[+\-]/g,'').slice(0,10):i===1?raw.replace(/[^+\-]/g,'').slice(-1):raw.replace(/\D/g,'').slice(0,10);sync();if(i===1&&mem.raw[i])select(2);};
    input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(i<2)select(i+1);else if(valid())check.click();}};
    inputs.push(input);slot.append(input);
    if(i===0){const x=el('span',undefined,'expand-x'),m=math('math');m.append(math('mi','x'));x.append(m);slot.append(x);}
    label.append(slot);fields.append(label);
   }
   const keys=el('div',undefined,'expand-keys');
   for(const key of ['7','8','9','⌫','4','5','6','−','1','2','3','+','0','C','next']){
    const b=button(key==='next'?(ja?'次の枠':'Next field'):key,()=>{
     let i=mem.slot,v=mem.raw[i];
     if(key==='next'){select((i+1)%3);return;}
     if(key==='−'||key==='+'){
      const sign=key==='−'?'-':'+';
      if(i===0){mem.raw[0]=sign+v.replace(/^[-+]/,'');select(0);}
      else{mem.raw[1]=sign;select(2);}
      return;
     }
     if(key==='⌫')v=v.slice(0,-1);else if(key==='C')v='';else if(i!==1&&v.length<10)v+=key;
     mem.raw[i]=v;select(i);
    });b.dataset.key=key;keys.append(b);
   }
   container.append(fields,keys,check,message);sync();return;
  }
  if(phase==='combine'){
   const groups=M.pendingCombinations(s),choices=el('div',undefined,'stage7-group-list');
   for(const g of groups){
    const key=g.side+':'+g.kind;
    const b=button(undefined,()=>{mem.selected=key;mem.value='';mem.message='';render(container,s,opts);container.querySelector('input')?.focus({preventScroll:true});});
    b.dataset.stage7Combine=key;b.setAttribute('aria-pressed',String(mem.selected===key));
    b.append(el('span',ja?(g.side==='left'?'左辺':'右辺')+(g.kind==='x'?'・文字の項':'・数の項'):g.side+' · '+g.kind),signedSum(g.values,g.kind));choices.append(b);
   }
   container.append(choices);
   const g=groups.find(g=>g.side+':'+g.kind===mem.selected);
   if(!g){container.append(message);return;}
   opts.onTarget?.(g.side,g.indices);
   const prompt=el('div',undefined,'sign-line sign-math');prompt.append(signedSum(g.values,g.kind));container.append(prompt);
   const fields=el('div',undefined,'expand-fields'),slot=el('span',undefined,'expand-value'),input=el('input');
   input.type='text';input.inputMode='none';input.autocomplete='off';input.maxLength=11;input.placeholder='□';input.className='active-slot';input.dataset.stage7Sum='true';input.setAttribute('aria-label',ja?'計算結果':'Calculation result');slot.append(input);
   if(g.kind==='x'){const x=math('math');x.append(math('mi','x'));slot.append(x);}
   fields.append(slot);mem.value??='';
   const check=button(ja?'計算を確かめる':'Check calculation',()=>{
    const result=opts.onCombine(g.side,g.kind,mem.value);if(result){fail(result);input.focus({preventScroll:true});}
   },'primary stage7-check');
   const sync=()=>{input.value=mem.value.replace('-','−');check.disabled=!/^[-+]?\d+$/.test(mem.value);};
   input.oninput=()=>{mem.value=input.value.replace(/−/g,'-').replace(/[^0-9+\-]/g,'').replace(/(?!^)[+\-]/g,'').slice(0,11);sync();};
   input.onkeydown=e=>{if(e.key==='Enter'&&!check.disabled){e.preventDefault();check.click();}};
   const keys=el('div',undefined,'expand-keys');
   for(const key of ['7','8','9','⌫','4','5','6','−','1','2','3','+','0','C']){
    const b=button(key,()=>{let v=mem.value;if(key==='−'||key==='+')v=(key==='−'?'-':'+')+v.replace(/^[-+]/,'');else if(key==='⌫')v=v.slice(0,-1);else if(key==='C')v='';else if(v.length<11)v+=key;mem.value=v;sync();input.focus({preventScroll:true});});b.dataset.key=key;keys.append(b);
   }
   container.append(fields,keys,check,message);sync();
  }
 }
 root.BalanceStage7UI=Object.freeze({render});
})(globalThis);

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
 // Shared editor: the middle field is always an explicit two-choice control.
 function expressionEditor(container,opts){
  const {ja,mem,checkLabel,onCheck,fail}=opts;
  mem.raw??=['','',''];mem.slot??=0;
  const fields=el('div',undefined,'expand-fields stage7-expression-editor');
  const inputs={},signs={};let signSlot,signMenu;
  const valid=()=>/^[-+]?\d+$/.test(mem.raw[0])&&/^[+-]$/.test(mem.raw[1])&&/^\d+$/.test(mem.raw[2]);
  const check=button(checkLabel,()=>{
   const result=onCheck(...mem.raw);
   if(result){fail(result);select(['coefficient','combineCoefficient'].includes(result)?0:['sign','combineSign'].includes(result)?1:2);}
  },'primary stage7-check');
  function sync(){
   for(const i of [0,2]){inputs[i].value=mem.raw[i].replace('-','−');inputs[i].classList.toggle('active-slot',i===mem.slot);}
   for(const sign of ['+','-'])signs[sign].setAttribute('aria-pressed',String(mem.raw[1]===sign));
   signSlot.textContent=mem.raw[1]==='-'?'−':mem.raw[1]||'□';signSlot.classList.toggle('active-slot',mem.slot===1);check.disabled=!valid();
  }
  function setMenu(open){signMenu.hidden=!open;signSlot.setAttribute('aria-expanded',String(open));}
  function select(i){mem.slot=i;sync();setMenu(i===1);if(i===1)(signs[mem.raw[1]]||signs['+']).focus({preventScroll:true});else inputs[i].focus({preventScroll:true});}
  function choose(sign){mem.raw[1]=sign;select(2);}
  for(const i of [0,1,2]){
   if(i===1){
    const signGroup=el('div',undefined,'stage7-sign-group');
    signSlot=button('□',()=>{if(signMenu.hidden){mem.slot=1;sync();setMenu(true);signs[mem.raw[1]||'+'].focus({preventScroll:true});}else setMenu(false);},'stage7-sign-slot');
    signSlot.setAttribute('aria-label',ja?'演算符号を選ぶ':(document.documentElement.lang==='zh-CN'?'选择运算符号':'Choose operation sign'));signSlot.setAttribute('aria-expanded','false');signSlot.setAttribute('aria-controls','stage7-sign-menu');
    signMenu=el('div',undefined,'stage7-sign-menu');signMenu.id='stage7-sign-menu';signMenu.hidden=true;signMenu.setAttribute('role','group');signMenu.setAttribute('aria-label',ja?'足す・引くを選択':(document.documentElement.lang==='zh-CN'?'选择加号或减号':'Choose plus or minus'));
    signGroup.append(signSlot,signMenu);signGroup.addEventListener('focusout',e=>{if(e.relatedTarget&&!signGroup.contains(e.relatedTarget))setMenu(false);});signGroup.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();setMenu(false);signSlot.focus();}else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();setMenu(true);(document.activeElement===signs['+']?signs['-']:signs['+']).focus();}});
    for(const sign of ['+','-']){
     const b=button(sign==='-'?'−':'+',()=>choose(sign));b.dataset.stage7Sign=sign;b.setAttribute('aria-label',ja?(sign==='+'?'足す':'引く'):(sign==='+'?(document.documentElement.lang==='zh-CN'?'加号':'Plus'):(document.documentElement.lang==='zh-CN'?'减号':'Minus')));signs[sign]=b;signMenu.append(b);
    }
    fields.append(signGroup);continue;
   }
   const label=el('label',undefined,'expand-field'),slot=el('span',undefined,'expand-value'),input=el('input');
   input.type='text';input.inputMode='none';input.autocomplete='off';input.maxLength=11;input.placeholder='□';input.dataset.stage7Input=String(i);
   input.setAttribute('aria-label',ja?(i===0?'文字の係数':'定数の大きさ'):(i===0?(document.documentElement.lang==='zh-CN'?'系数':'Coefficient'):(document.documentElement.lang==='zh-CN'?'常数项的绝对值':'Constant magnitude')));
   input.onfocus=()=>{mem.slot=i;sync();setMenu(false);};
   input.oninput=()=>{const raw=input.value.replace(/−/g,'-');mem.raw[i]=i===0?raw.replace(/[^0-9+\-]/g,'').replace(/(?!^)[+\-]/g,'').slice(0,11):raw.replace(/\D/g,'').slice(0,10);sync();};
   input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(i===0)select(1);else if(valid())check.click();}};
   inputs[i]=input;slot.append(input);
   if(i===0){const x=el('span',undefined,'expand-x'),m=math('math');m.append(math('mi','x'));x.append(m);slot.append(x);}
   label.append(slot);fields.append(label);
  }
  const keys=el('div',undefined,'expand-keys stage7-number-keys');
  for(const key of ['7','8','9','⌫','4','5','6','±','1','2','3','C','0','next']){
   const b=button(key==='next'?(ja?'次の枠':(document.documentElement.lang==='zh-CN'?'下一个输入框':'Next field')):key,()=>{
    let i=mem.slot;
    if(key==='next'){select((i+1)%3);return;}
    if(key==='±'){const v=mem.raw[0];mem.raw[0]=v.startsWith('-')?v.slice(1):'-'+v.replace(/^\+/,'');select(0);return;}
    if(i===1){select(1);return;}
    let v=mem.raw[i];if(key==='⌫')v=v.slice(0,-1);else if(key==='C')v='';else if(v.length<10)v+=key;
    mem.raw[i]=v;select(i);
   });b.dataset.key=key;keys.append(b);
  }
  container.append(fields,keys,check);sync();
 }
 function render(container,s,opts){
  const {ja,memory:mem,pending}=opts;
  const phase=pending?'checkClear':M.phase(s);
  container.replaceChildren();container.hidden=false;
  const title=el('h2',ja?{checkClear:'分母を払った式を選ぼう',denominator:'両辺に何をかける？',expand:'分配法則でかっこを外そう',combine:'同類項をまとめよう'}[phase]:{checkClear:(document.documentElement.lang==='zh-CN'?'选择去分母后的方程':'Choose the equation after clearing denominators'),denominator:(document.documentElement.lang==='zh-CN'?'两边同时乘以几？':'Multiply both sides by what?'),expand:(document.documentElement.lang==='zh-CN'?'去括号':'Expand the brackets'),combine:(document.documentElement.lang==='zh-CN'?'合并同类项':'Combine like terms')}[phase]);
  container.append(title);
  const message=el('p',undefined,'guide-message');message.setAttribute('role','status');
  function messageFor(code){
   return (ja?{coefficient:'文字の項にかっこの外の数をかけよう。',sign:'かっこの外の符号は、中の両方の項にかかるよ。',constant:'定数項にもかっこの外の数をかけよう。',combine:'符号を含めて同じ種類の項を計算しよう。',combineCoefficient:'文字の項の係数をまとめよう。',combineSign:'定数項の和の符号を確認しよう。',combineConstant:'数の項を符号も含めて計算しよう。',clear:'分子全体をひとまとまりにし、すべての項に同じ数をかけよう。',clearBrackets:'分子全体をかっこでまとめよう。定数項にも数をかけるよ。',clearFactors:'かっこの前の数は、両辺にかけた数をその分母で割って求めよう。',clearRight:'左辺だけでなく、右辺にも同じ数をかけよう。',clearTerm:'整数の項にも同じ数をかけよう。',multiple:'すべての分母で割り切れる最小の正の整数を選ぼう。',limit:'表示できる桁数を超えます。別の操作を選ぼう。',invalid:'入力を確かめよう。'}:{coefficient:(document.documentElement.lang==='zh-CN'?'含未知数的项也要乘以括号外的数。':'Multiply the variable term by the outside number.'),sign:(document.documentElement.lang==='zh-CN'?'括号外的符号作用于两项。':'Distribute the outside sign to both terms.'),constant:(document.documentElement.lang==='zh-CN'?'常数项也要乘以括号外的数。':'Multiply the constant by the outside number too.'),combine:(document.documentElement.lang==='zh-CN'?'检查符号，再合并同类项。':'Check the signs and add like terms.'),combineCoefficient:(document.documentElement.lang==='zh-CN'?'把 x 的系数相加。':'Combine the coefficients of x.'),combineSign:(document.documentElement.lang==='zh-CN'?'检查常数项之和的符号。':'Check the sign of the constant sum.'),combineConstant:(document.documentElement.lang==='zh-CN'?'带着符号把常数项相加。':'Add the constant terms, including their signs.'),clear:(document.documentElement.lang==='zh-CN'?'把分子作为整体，每一项都要乘。':'Keep each numerator grouped and multiply every term.'),clearBrackets:(document.documentElement.lang==='zh-CN'?'把分子作为整体，常数项也要乘。':'Keep the numerator grouped. Multiply the constant term too.'),clearFactors:(document.documentElement.lang==='zh-CN'?'用乘数除以各项原来的分母，求出系数。':'Divide the multiplier by each original denominator to find the coefficient.'),clearRight:(document.documentElement.lang==='zh-CN'?'右边也要乘以相同的数。':'Multiply the right side by the same number as the left side.'),clearTerm:(document.documentElement.lang==='zh-CN'?'整数项也要乘。':'Multiply the integer term too.'),multiple:(document.documentElement.lang==='zh-CN'?'选择最小公倍数。':'Choose the least positive common multiple.'),limit:(document.documentElement.lang==='zh-CN'?'数值超出范围，请换一种运算。':'That exceeds the board limit. Choose another operation.'),invalid:(document.documentElement.lang==='zh-CN'?'检查输入。':'Check your input.')})[code]|| (ja?'入力を確かめよう。':(document.documentElement.lang==='zh-CN'?'检查输入。':'Check your input.'));
  }
  function fail(code){mem.messageCode=code;message.textContent=messageFor(code);opts.onWrong(code);}
  if(mem.messageCode)message.textContent=messageFor(mem.messageCode);
  if(phase==='checkClear'){
   container.append(el('p',ja?'かっこを外す前の式を選ぼう。':(document.documentElement.lang==='zh-CN'?'选择去括号前的方程。':'Choose the equation before expanding any brackets.')));
   const choices=el('div',undefined,'guide-choices stage7-choices');
   const options=[null,...pending.wrong];
   if(!mem.order)mem.order=options.map((_,i)=>i).sort(()=>Math.random()-.5);
   for(const i of mem.order){
    const b=button(undefined,()=>{if(i===0)opts.onConfirm();else{fail(options[i].code);b.dataset.wrong='true';}});
    b.dataset.stage7Choice=i===0?'correct':'wrong';
    if(i!==0)b.dataset.stage7Mistake=options[i].code;
    b.append(V.equation(i===0?pending.state:options[i].state));choices.append(b);
   }
   container.append(choices,message);return;
  }
  if(phase==='denominator'){
   const D=M.denominator(s);
   container.append(el('p',ja?'すべての分母を払える最小の正の整数を選ぼう。':(document.documentElement.lang==='zh-CN'?'选择能消去所有分母的最小正整数。':'Choose the least positive integer that clears every denominator.')));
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
   for(const [ordinal,{side,index,term}] of groups.entries()){
    const key=side+':'+index,b=button(undefined,()=>{mem.selected=key;mem.raw=['','',''];mem.slot=0;mem.message='';render(container,s,opts);container.querySelector('input')?.focus({preventScroll:true});});
    b.dataset.stage7Group=key;b.setAttribute('aria-pressed',String(mem.selected===key));
    b.append(el('span',ja?(ordinal+1)+'つめ':(document.documentElement.lang==='zh-CN'?'第 ':'Group ')+(ordinal+1)),V.weight(term));choices.append(b);
   }
   container.append(el('p',ja?'開くおもりを選ぼう。':(document.documentElement.lang==='zh-CN'?'选择要展开的砝码组。':'Choose a grouped weight to open.')),choices);
   const g=groups.find(g=>g.side+':'+g.index===mem.selected);
   if(!g){container.append(message);return;}
   opts.onTarget?.(g.side,[g.index]);
   const prompt=el('div',undefined,'sign-line sign-math');prompt.append(V.weight(g.term),math('math'));prompt.lastChild.append(math('mo','='));container.append(prompt);
   expressionEditor(container,{ja,mem,checkLabel:ja?'展開を確かめる':(document.documentElement.lang==='zh-CN'?'检查展开式':'Check expansion'),onCheck:(...raw)=>opts.onExpand(g.side,g.index,...raw),fail});
   container.append(message);return;
  }
  if(phase==='combine'){
   const sides=[...new Set(M.pendingCombinations(s).map(g=>g.side))];
   // When only one side needs simplification, open its editor immediately.
   if(sides.length===1)mem.selected=sides[0];
   if(sides.length>1){
    const choices=el('div',undefined,'stage7-group-list');
    for(const side of sides){
     const b=button(ja?(side==='left'?'左辺':'右辺'):(side==='left'?(document.documentElement.lang==='zh-CN'?'左边':'Left side'):(document.documentElement.lang==='zh-CN'?'右边':'Right side')),()=>{mem.selected=side;mem.raw=['','',''];mem.slot=0;mem.message='';render(container,s,opts);container.querySelector('input')?.focus({preventScroll:true});});
     b.dataset.stage7CombineSide=side;b.setAttribute('aria-pressed',String(mem.selected===side));choices.append(b);
    }
    container.append(choices);
   }
   const side=mem.selected;if(!sides.includes(side)){container.append(message);return;}
   title.textContent=ja?(side==='left'?'左辺':'右辺')+'を整理すると？':(side==='left'?(document.documentElement.lang==='zh-CN'?'化简左边':'Simplify the left side'):(document.documentElement.lang==='zh-CN'?'化简右边':'Simplify the right side'));
   opts.onTarget?.(side,s[side].map((_,i)=>i));
   const prompt=el('div',undefined,'sign-line sign-math stage7-side-prompt');
   const eq=V.equation({left:s[side],right:[]});const row=eq.firstChild;row.replaceChildren(row.firstChild,math('mo','='));
   prompt.append(eq);container.append(prompt);
   expressionEditor(container,{ja,mem,checkLabel:ja?'整理した式を確かめる':(document.documentElement.lang==='zh-CN'?'检查化简结果':'Check simplified expression'),onCheck:(...raw)=>opts.onCombineSide(side,...raw),fail});
   container.append(message);
  }
 }
 root.BalanceStage7UI=Object.freeze({render});
})(globalThis);

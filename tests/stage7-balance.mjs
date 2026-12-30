import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import M from '../stage7-engine.js';

const url=pathToFileURL(resolve('index.html')).href;
async function selectNavigation(page,locator){
 if(await page.locator('#focusMenu').getAttribute('aria-expanded')!=='true')await page.locator('#focusMenu').click();
 assert.ok(await page.locator('#focusClose').isVisible());
 await locator.click();
 if(await page.locator('#focusMenu').getAttribute('aria-expanded')==='true'&&!(await page.locator('dialog[open]:not(#focusDrawer)').count()))await page.locator('#focusClose').click();
}
async function chooseSetting(page,selector){
 const menu=page.locator('#appSettings');
 if(await menu.getAttribute('open')===null)await page.locator('#appSettingsLabel').click();
 assert.ok(await menu.locator('.app-settings-menu').isVisible());
 await page.locator(selector).click();
 assert.equal(await page.locator(selector).getAttribute('aria-pressed'),'true');
 await page.locator('#appSettingsLabel').click();
 assert.ok(!await menu.locator('.app-settings-menu').isVisible());
}
const browser=await chromium.launch({headless:true});
const examples=[
 {left:[[1,2,3,5]],right:[[1,0,7,1]]},
 {left:[[1,1,2,3],[1,1,-1,2]],right:[[1,0,4,1]]},
 {left:[[1,3,-4,4],[-1,1,2,3]],right:[[1,0,5,1]]},
 {left:[[1,-3,-5,2]],right:[[1,-2,-10,3]]},
 {left:[[1,0,5,1],[-1,2,-6,4]],right:[[1,3,-1,2]]},
 {left:[[1,2,-3,6],[-1,3,1,4]],right:[[1,0,2,1],[-1,1,0,1]]}
];
const abs=n=>n<0n?-n:n;
try{
 const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
 const errors=[],remote=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
 const key=async k=>page.locator('#freeKeys button[data-key="'+k+'"]').click();
 async function operation(op,amount){
  const pair=Array.isArray(amount)?amount:[amount,1];
  const [n,d]=pair;
  const variable=op==='addVariable'||op==='remove';
  const buttonOp=op==='addVariable'?'add':op==='remove'?'subtract':op;
  await page.locator('#cards button[data-op="'+buttonOp+'"]').click();
  await key('C');
  for(const ch of String(n))await key(ch==='-'?'−':ch);
  if(d!==1){await key('/');for(const ch of String(d))await key(ch);}
  if(variable)await key('x');
  await page.locator('#drop').click();
 }
 async function assertStructure(s){
  const expected=await page.evaluate(state=>BalanceStage7View.equation(state).textContent,s);
  assert.equal(await page.locator('#equation math').textContent(),expected);
  assert.equal(await page.locator('.play-layout').isVisible(),true);
  assert.ok(await page.locator('#left .stage7-weight').count()>0);
  assert.ok(await page.locator('#right .stage7-weight').count()>0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'viewport overflow');
  const weights=await page.evaluate(()=>{
   const problems=[];
   for(const pan of document.querySelectorAll('#left,#right')){
    const bounds=pan.getBoundingClientRect();
    const tiles=[...pan.querySelectorAll('.stage7-weight')];
    for(let i=0;i<tiles.length;i++){
     const tile=tiles[i],r=tile.getBoundingClientRect(),fraction=tile.querySelector('mfrac'),math=tile.querySelector('math');
     if(r.height<(fraction?48:35)-1)problems.push('weight too short');
     if(parseFloat(getComputedStyle(math).fontSize)<(fraction?17:16))problems.push('math too small');
     if(r.left<bounds.left-1||r.right>bounds.right+1||r.top<bounds.top-1||r.bottom>bounds.bottom+1)problems.push('weight outside pan');
     for(const other of tiles.slice(i+1)){
      const b=other.getBoundingClientRect();
      if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>1&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1)problems.push('weights overlap');
     }
    }
   }
   return problems;
  });
  assert.deepEqual(weights,[]);
 }
 async function checkSignedInput(field){
  for(const value of ['-4','-12','-99']){
   await field.fill(value);
   const fits=await field.evaluate(el=>{
    const cs=getComputedStyle(el),ctx=document.createElement('canvas').getContext('2d');
    ctx.font=cs.fontSize+' '+cs.fontFamily;
    const width=el.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
    const row=el.closest('.expand-fields');
    return ctx.measureText(el.value).width<=width+1&&row.scrollWidth<=row.clientWidth+1;
   });
   assert.ok(fits,'signed coefficient clipped: '+value);
  }
 }
 async function expand(s,wrong=false){
  const {side,index,term:t}=M.pendingGroups(s)[0],a=t.k*t.a,b=t.k*t.b;
  await page.locator('[data-stage7-group="'+side+':'+index+'"]').click();
  const input=i=>page.locator('[data-stage7-input="'+i+'"]');
  if(page.viewportSize().width===320)await checkSignedInput(input(0));
  await input(0).fill(String(a));
  const sign=v=>page.locator('[data-stage7-sign="'+v+'"]');
  assert.equal(await page.locator('[data-stage7-sign]').count(),2);
  assert.equal(await sign('+').isVisible(),false);
  assert.equal(await page.locator('.stage7-sign-slot').textContent(),'□');
  await page.locator('.stage7-sign-slot').click();
  await sign(wrong?(b<0n?'+':'-'):(b<0n?'-':'+')).click();
  assert.equal(await sign('+').isVisible(),false);
  await input(2).fill(String(abs(b)));
  await page.locator('#stage7Task .stage7-check').click();
  if(wrong){
   assert.match(await page.locator('#stage7Task .guide-message').innerText(),/符号/);
   if(!await sign('+').isVisible())await page.locator('.stage7-sign-slot').click();
   await sign(b<0n?'-':'+').click();
   await page.locator('#stage7Task .stage7-check').click();
  }
  return M.expand(s,side,index,a,b<0n?'-':'+',abs(b)).state;
 }
 async function combine(s){
  const {side}=M.pendingCombinations(s)[0],sides=[...new Set(M.pendingCombinations(s).map(g=>g.side))];
  if(sides.length>1)await page.locator('[data-stage7-combine-side="'+side+'"]').click();
  const [a,b]=M.exact(s)[side];
  assert.match(await page.locator('#stage7Task h2').innerText(),/を整理すると？/);
  await page.locator('[data-stage7-input="0"]').fill(String(a));
  await page.locator('.stage7-sign-slot').click();
  await page.locator('[data-stage7-sign="'+(b<0n?'-':'+')+'"]').click();
  assert.equal(await page.locator('.stage7-sign-menu').isVisible(),false);
  await page.locator('[data-stage7-input="2"]').fill(String(abs(b)));
  await page.locator('#stage7Task .stage7-check').click();
  return M.combineSide(s,side,a,b<0n?'-':'+',abs(b)).state;
 }
 await page.setViewportSize({width:320,height:568});
 await page.goto(url+'?stage=6');
 await page.locator('#openGroup').click();
 await checkSignedInput(page.locator('#expandTerm0'));
 await page.setViewportSize({width:1366,height:768});
 await page.goto(url+'?stage=7');
 assert.match(await page.locator('#stageName').innerText(),/7.*分数の応用/);
 for(let i=0;i<examples.length;i++){
  const q=examples[i];let s=M.fromTerms(q.left,q.right);
  if(i===1)await page.setViewportSize({width:320,height:568});
  if(i===3)await page.setViewportSize({width:1366,height:768});
  await assertStructure(s);
  if(i===1){
   await operation('multiply',2);
   s=M.multiply(s,2).state;await assertStructure(s);
   assert.match(await page.locator('#feedback').innerText(),/まだ分母/);
   await page.locator('#undo').click();s=M.fromTerms(q.left,q.right);await assertStructure(s);
  }
  if(i===2){
   await page.locator('#swapSides').click();s=M.swap(s).state;await assertStructure(s);
   await page.locator('#swapSides').click();s=M.swap(s).state;await assertStructure(s);
  }
  const factor=Number(M.denominator(s))*(i===2?2:1);
  await operation('multiply',factor);
  const next=M.multiply(s,factor).state;
  if(M.pendingGroups(next).some(g=>g.term.k!==1n)){
   assert.equal(await page.locator('#stage7Task [data-stage7-choice=correct]').isVisible(),true);
   if(i===2){
    await page.locator('#stage7Task [data-stage7-mistake=clearFactors]').click();
    assert.match(await page.locator('#stage7Task .guide-message').innerText(),/分母/);
    await page.locator('#stage7Task [data-stage7-mistake=clearRight]').click();
    assert.match(await page.locator('#stage7Task .guide-message').innerText(),/右辺/);
    await page.locator('#stage7Task [data-stage7-mistake=clearBrackets]').click();
    assert.match(await page.locator('#stage7Task .guide-message').innerText(),/分子/);
    await page.locator('#undo').click();await assertStructure(s);
    await operation('multiply',factor);
   }
   await page.locator('#stage7Task [data-stage7-choice=correct]').click();
  }
  s=next;
  if(M.phase(s)!=='linear')await assertStructure(s);
  if(i===0){
   assert.equal(await page.locator('#stage7Task').isVisible(),false);
   assert.match(await page.locator('#equation').textContent(),/2x\s*\+\s*3\s*=\s*35/);
   assert.ok(!(await page.locator('#equation').textContent()).includes('('));
   await page.locator('#undo').click();await assertStructure(M.fromTerms(q.left,q.right));
   await operation('multiply',factor);
  }
  let first=true;
  while(M.phase(s)==='expand'){
   const before=s;s=await expand(s,i===2&&first);
   if(i===0&&first){
    // Undo the structural-to-linear handoff and expand again.
    await page.locator('#undo').click();await assertStructure(before);s=await expand(before);
   }
   first=false;
   if(M.phase(s)!=='linear')await assertStructure(s);
  }
  while(M.phase(s)==='combine'){
   s=await combine(s);if(M.phase(s)!=='linear')await assertStructure(s);
  }
  assert.equal(await page.locator('#stage7Task').isVisible(),false);
  let linear=M.toLinear(s).state;
  for(let guard=0;guard<8;guard++){
   const done=await page.evaluate(state=>BalanceRescue.form(state)===3,linear);
   if(done)break;
   const [op,n]=await page.evaluate(state=>BalanceRescue.directMove(state),linear);
   const r=await page.evaluate(({state,op,n})=>BalanceRescue.apply(state,op,n),{state:linear,op,n});
   assert.ok(r.state,JSON.stringify(r));
   await operation(op,n);
   linear=r.state;
  }
  assert.equal(await page.evaluate(state=>BalanceRescue.form(state)===3,linear),true);
  assert.equal(await page.locator('#next').isVisible(),true);
  // In balance mode the solved state replaces the transient feedback with a verification panel.
  const check=page.locator('#solution #checkWork');
  assert.ok(await check.isVisible());
  assert.match(await check.innerText(),/解が求まりました/);
  assert.match(await check.innerText(),/左辺と右辺が一致しました/);
  assert.equal(await page.locator('#feedback').textContent(),'');
  assert.ok(await check.locator('math').count()>0);
  assert.ok(await page.locator('#history math').count()>0);
  await page.locator('#next').click();
  if(i<examples.length-1)assert.ok(await check.isHidden());
 }
 assert.equal(await page.locator('#recordDialog').isVisible(),true);
 assert.match(await page.locator('#recordList').innerText(),/全6問/);
 const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('balance-rescue-record-v1')));
 assert.equal(stored.stages[7].best.total,6);
 await page.locator('#closeRecords').click();
 await page.goto(url+'?stage=7&mode=quiz');
 assert.equal(await page.locator('#stage7Task [data-stage7-multiplier="5"]').isVisible(),true);
 await page.locator('#stage7Task [data-stage7-multiplier="6"]').click();
 assert.match(await page.locator('#stage7Task .guide-message').innerText(),/最小/);
 await page.locator('#stage7Task [data-stage7-multiplier="5"]').click();
 assert.equal(await page.locator('#stage7Task').isVisible(),false);
 assert.equal(await page.locator('#guidedQuiz').isVisible(),true);
 await chooseSetting(page,'#language');
 assert.match(await page.locator('#stageName').innerText(),/Fraction expressions/);
 await chooseSetting(page,'#languageJa');
 await selectNavigation(page,page.locator('.br2-nav button').nth(1));
 assert.equal(await page.locator('#br2-topic').isVisible(),true);
 await selectNavigation(page,page.locator('.br2-nav button').first());
 assert.match(await page.locator('#stageName').innerText(),/分数の応用/);
 assert.deepEqual(errors,[]);
 assert.deepEqual(remote,[]);
 console.log('Stage 7: all six balance patterns, partial clearing, nonminimal multiple, bracket/sign feedback, undo, swap, handoff, records, mobile, quiz and language switch passed.');
}finally{await browser.close();}

import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({acceptDownloads:true});
 const errors=[];
 const remote=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('request',request=>{if(/^https?:/.test(request.url()))remote.push(request.url());});
 await page.addInitScript(()=>{
  const stamp='2026-12-13T01:02:03.456Z';
  const stages=[{attempts:1,best:{correct:3,total:3,accuracy:100,grade:'gold',stage:0,attempt:1,stamp}}];
  localStorage.setItem('balance-rescue-record-v1',JSON.stringify({stages,challengeBest:27}));
  localStorage.setItem('balance-rescue-practice-v2',JSON.stringify(Array.from({length:6},()=>({n:7,c:5}))));
 });
 await page.goto(pathToFileURL(resolve('index.html')).href);
 const count=await page.evaluate(()=>{
  const {bank,parse}=BalanceRescuePractice;
  const {apply,stageResult,retainStage}=BalanceRescue;
  for(const q of bank){
   const [n,d]=q.solution.map(BigInt);
   const [a,b,c,k]=[q.a,q.b,q.c,q.d].map(BigInt);
   if(a===c||(a-c)*n!==(k-b)*d)throw Error('non-unique or invalid solution');
   const [p,r]=q.solution;
   if(parse(String(p*2)+'/'+String(r*2)).join()!==q.solution.join())throw Error('equivalent fraction rejected');
  }
  const start=[3,5,0,20];
  for(const op of ['add','subtract','multiply','divide','addVariable','remove']){
   for(const amount of [[2,1],[-3,2],[-1,10]]){
    const right=apply(start,op,amount).state;
    if(!right||(right[0]-right[2])*5!==right[3]-right[1])throw Error('solution set changed');
   }
  }
  if(apply(start,'multiply',[0,1]).error!=='zeroMultiply'||apply(start,'divide',[0,1]).error!=='zeroDivide')throw Error('zero operation accepted');
  const results=[stageResult([true,true,true],3),stageResult([true,false,true],3)];
  if(results[0].grade!=='gold'||results[1].grade!=='silver'||retainStage(...results)!==results[0])throw Error('legacy award changed');
  return bank.length;
 });
 assert.ok(count>100);
 const keypad=async value=>{
  const keys=page.locator('.br2-keypad');
  await keys.locator('[data-key="C"]').click();
  for(const c of String(value)){
   const key=c==='-'?'−':c;
   await keys.locator('[data-key="'+key+'"]').click();
  }
  await keys.locator('[data-key="決定"]').click();
 };
 const solve=async()=>{
  const [a,b,c,d]=await page.locator('.br2-equation math').evaluate(e=>{
   const text=e.textContent.replace(/−/g,'-');
   const parseSide=s=>{
    if(!s.includes("x"))return [0,Number(s)];
    const [coef,cons]=s.split('x');return [Number(coef===''?1:coef==='-'?-1:coef),Number(cons||0)];
   };
   return text.split('=').flatMap(parseSide);
  });
  const n=d-b,m=a-c;
  assert.ok(Number.isInteger(n)&&Number.isInteger(m)&&m!==0);
  await keypad(m===1?n:m<0?(-n)+'/'+(-m):n+'/'+m);
 };
 for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
  await page.setViewportSize({width,height});
  await page.reload();
  await page.locator('.br2-nav button').first().click();
  const headerLayout=await page.evaluate(()=>{
   const bounds=selector=>{const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect();return {x,y,width,height};};
   const buttons=[...document.querySelectorAll('.stage-buttons button')];
   return {nav:bounds('.top-navigation'),title:bounds('.top-navigation .intro'),switcher:bounds('.top-navigation .br2-nav'),toolbar:bounds('.top-navigation .toolbar'),stages:bounds('.top-navigation .stage-nav'),label:bounds('#stageLabel'),selected:bounds('#stageName'),rows:new Set(buttons.map(b=>Math.round(b.getBoundingClientRect().y))).size,buttons:buttons.map(b=>({width:b.clientWidth,height:b.clientHeight})),overflow:document.documentElement.scrollWidth>innerWidth+2};
  });
  assert.equal(headerLayout.overflow,false);
  assert.equal(headerLayout.buttons.length,9);
  assert.ok(Math.abs(headerLayout.label.y-headerLayout.selected.y)<5,'stage label and selected name not aligned');
  if(width>=1200){
   assert.ok(headerLayout.switcher.x>=headerLayout.title.x+headerLayout.title.width-2,'desktop title/switcher overlap');
   assert.ok(headerLayout.stages.x>=headerLayout.toolbar.x+headerLayout.toolbar.width-2,'desktop toolbar/stage overlap');
   assert.equal(headerLayout.rows,1);
   assert.ok(headerLayout.stages.y<=headerLayout.title.y+8,'stage card should span both header rows');
   assert.ok(headerLayout.nav.height<=115,'desktop navigation uses excessive vertical space');
  }else if(width<=580){
   assert.ok(headerLayout.stages.y>=headerLayout.toolbar.y+headerLayout.toolbar.height-2,'mobile toolbar/stage overlap');
   assert.equal(headerLayout.rows,width<=359?3:2);
   assert.ok(headerLayout.buttons.every(b=>b.height>=40),'mobile stage target too small');
  }else assert.equal(headerLayout.rows,1);
  await page.locator('.br2-nav button').nth(1).click();
  await page.locator('#br2-topic').selectOption('0');
  assert.equal(await page.locator('.br2-practice-head #br2-topic').count(),1);
  assert.equal(await page.locator('.br2-work .br2-practice-board .br2-equation').isVisible(),true);
  assert.match(await page.locator('.br2-question-number').innerText(),/\b[1-9]\d*$/);
  assert.ok(await page.locator('.br2-equation').evaluate(e=>e.scrollHeight<=e.clientHeight+2),'vertical equation clipping');
  const metricColors=await page.locator('.br2-metrics>div').evaluateAll(nodes=>nodes.map(e=>getComputedStyle(e).backgroundColor));
  if(await page.locator('body').getAttribute('data-br2-theme')!=='simple')assert.ok(new Set(metricColors).size>=3);
  assert.equal(await page.locator('.br2-work .br2-explain').isVisible(),false);
  assert.equal(await page.locator('.br2-input-panel .br2-keypad').isVisible(),true);
  const questionBox=await page.locator('.br2-practice-board').boundingBox(),inputBox=await page.locator('.br2-input-panel').boundingBox();
  if(width>=850)assert.ok(inputBox.x>=questionBox.x+questionBox.width-2);
  else assert.ok(inputBox.y>=questionBox.y+questionBox.height-2);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await keypad('');
  assert.equal(await page.locator('.br2-feedback').getAttribute('data-outcome'),'invalid');
  await solve();
  assert.equal(await page.locator('.br2-work .br2-explain').isVisible(),true);
  assert.equal(await page.locator('[data-metric=combo] strong').textContent(),'1');
  await page.getByRole('button',{name:/次の問題/}).click();
  await keypad('9999');
  assert.equal(await page.locator('[data-metric=combo] strong').textContent(),'0');
  await solve();
  assert.equal(await page.locator('[data-metric=score] strong').textContent(),'2 / 2');
  assert.equal(await page.locator('[data-metric=combo] strong').textContent(),'0');
  await page.getByRole('button',{name:/次の問題/}).click();
  await page.getByRole('button',{name:/解答・解説を見る/}).click();
  assert.equal(await page.locator('[data-metric=score] strong').textContent(),'2 / 3');
  await page.getByRole('button',{name:'演習を終える',exact:true}).click();
  assert.match(await page.locator('.br2-stats dl').innerText(),/67%.*33%/s);
  const png=page.waitForEvent('download');
  await page.locator('.br2-stats-actions button').first().click();
  assert.match((await png).suggestedFilename(),/\.png$/);
  await page.getByRole('button',{name:'もう一度練習する',exact:true}).click();
  assert.equal(await page.locator('[data-metric=score] strong').textContent(),'0 / 0');
  await page.locator('#language').click();
  assert.match(await page.locator('.br2-nav').innerText(),/Random practice/);
  await page.locator('.bl-theme').click();
  await page.locator('#language').click();
  await page.locator('.bl-theme').click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  const old=await page.evaluate(()=>JSON.parse(localStorage.getItem('balance-rescue-record-v1')));
  assert.equal(old.challengeBest,27);
 }
 // New numerator-expression bank: exact common-denominator arithmetic and level coverage.
 const advanced=await page.evaluate(()=>{
  const {bank,fractionCoeffs,solutions}=BalanceRescuePractice;
  const qs=bank.filter(q=>q.t===6);
  for(const q of qs){
   const g=q.group.advanced;
   if(fractionCoeffs(g.left,g.L).join()!==[q.a,q.b].join()||fractionCoeffs(g.right,g.L).join()!==[q.c,q.d].join())throw Error('wrong numerator coefficients');
   if([...g.left,...g.right].some(t=>g.L%t[3]))throw Error('denominator not cleared');
   if(g.wrongClear.includes(g.cleared)||g.wrongExpand.includes(g.expanded))throw Error('ambiguous exact choice');
   if(solutions(q)[0][1]!==g.cleared||solutions(q)[1][1]!==g.expanded)throw Error('missing transformation');
  }
  return [1,2,3,4,5].map(i=>qs.filter(q=>q.group.advanced.level===i).length);
 });
 assert.deepEqual(advanced,[30,30,30,30,30]);
 for(const width of [320,1366]){
  await page.setViewportSize({width,height:width===320?568:768});
  await page.reload();
  await page.locator('.br2-nav button').nth(1).click();
  await page.locator('#br2-topic').selectOption('6');
  await page.locator('#br2-advanced-level').selectOption('3');
  assert.ok(await page.locator('.br2-equation mfrac mrow').count()>=2);
  assert.equal(await page.locator('.br2-input-row').isVisible(),false);
  const q=await page.locator('.br2-equation math').evaluate(e=>BalanceRescuePractice.bank.find(q=>q.display.replace(/-/g,'−')===e.getAttribute('aria-label')));
  assert.equal(q.group.advanced.level,3);
  const g=q.group.advanced;
  const choice=async value=>{
   const item=page.locator('.br2-advanced-guide button').filter({has:page.locator('math')});
   const i=await item.evaluateAll((nodes,v)=>nodes.findIndex(n=>n.dataset.guideValue===v),value);
   assert.ok(i>=0);await item.nth(i).click();
  };
  await choice(String(g.L));
  await choice(g.wrongClear[0]);
  assert.match(await page.locator('.br2-guide-error').innerText(),/分子/);
  await choice(g.cleared);
  await choice(g.wrongExpand[0]);
  assert.match(await page.locator('.br2-guide-error').innerText(),/符号/);
  await choice(g.expanded);
  assert.equal(await page.locator('.br2-input-row').isVisible(),true);
  await keypad(q.solution[1]===1?q.solution[0]:q.solution.join('/'));
  assert.equal(await page.locator('.br2-feedback').getAttribute('data-outcome'),'correct');
  assert.equal(await page.locator('[data-metric=combo] strong').textContent(),'0');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('balance-rescue-practice-v2'))[0].n),7);
  await page.getByRole('button',{name:/次の問題/}).click();
  await page.locator('.br2-advanced-controls input[type=checkbox]').uncheck();
  assert.equal(await page.locator('.br2-input-row').isVisible(),true);
  await page.locator('#language').click();
  assert.match(await page.locator('.br2-advanced-controls').innerText(),/Check intermediate steps/);
  await page.locator('#language').click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 }
 // Stage 6: explicitly separate binary operation from the constant magnitude.
 for(const width of [320,1366]){
  await page.setViewportSize({width,height:width===320?568:768});
  await page.goto(pathToFileURL(resolve('index.html')).href+'?stage=6&mode=quiz');
  await page.locator('#openGroup').click();
  assert.equal(await page.locator('.expand-fields-split input').count(),3);
  const expr=await page.locator('#expandedPreview math').textContent();
  const parsed=expr.replace(/−/g,'-').match(/^(-?\d+)\(x([+-])(\d+)\)$/);
  assert.ok(parsed,expr);
  const k=Number(parsed[1]),b=k*Number(parsed[2]+parsed[3]);
  const keys=page.locator('.expand-keys');
  const tap=async key=>keys.locator('[data-key="'+key+'"]').click();
  for(const ch of String(k))await tap(ch==='-'?'−':ch);
  await tap('次の枠');
  await tap(b<0?'+':'−');
  for(const ch of String(Math.abs(b)))await tap(ch);
  await page.locator('#checkSigns').click();
  assert.equal(await page.locator('#expandTerm1').evaluate(e=>e===document.activeElement),true);
  await tap(b<0?'−':'+');
  await page.locator('#checkSigns').click();
  assert.equal(await page.locator('.expand-fields-split').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await page.locator('#stageAdvanced').click();
  assert.match(await page.locator('#stageName').innerText(),/7.*分数の応用/);
  assert.equal(await page.locator('.play-layout').isVisible(),true);
  assert.equal(await page.locator('#stage7Task').isVisible(),true);
  assert.ok(await page.locator('#equation mfrac').count()>0);
  await page.locator('#language').click();
  assert.match(await page.locator('#stageName').innerText(),/Fraction expressions/);
  await page.locator('#language').click();
  await page.locator('.br2-nav button').nth(1).click();
  assert.equal(await page.locator('#br2-topic').isVisible(),true);
  assert.match(await page.locator('.br2-kicker').innerText(),/RANDOM PRACTICE/);
  await page.locator('.br2-nav button').first().click();
  assert.equal(await page.locator('.play-layout').isVisible(),true);
  assert.equal(await page.locator('#stageAdvanced').isVisible(),true);
  assert.match(await page.locator('#stageName').innerText(),/7.*分数の応用/);
 }
 await page.setViewportSize({width:1366,height:768});
 await page.goto(pathToFileURL(resolve('index.html')).href+'?stage=7');
 assert.match(await page.locator('#stageName').innerText(),/7.*分数の応用/);
 assert.equal(await page.locator('.play-layout').isVisible(),true);
 assert.ok(await page.locator('#equation mfrac').count()>0);
 await page.locator('#records').click();
 assert.match(await page.locator('#recordSummary').innerText(),/27/);
 await page.locator('#recordList button').first().click();
 const award=page.waitForEvent('download');
 await page.locator('#saveAward').click();
 assert.match((await award).suggestedFilename(),/20261213010203456/);
 await page.locator('#closeRecords').click();
 await page.locator('#challenge').click();
 await page.locator('#startChallenge').click();
 await page.locator('#challenge').click();
 assert.match(await page.locator('#recordDialog').innerText(),/27/);
 assert.deepEqual(errors,[]);
 assert.deepEqual(remote,[]);
 console.log('BALANCE Practice V1: four viewports, existing history/PNG and legacy award boundaries; validated generated bank:',count);
}finally{await browser.close();}

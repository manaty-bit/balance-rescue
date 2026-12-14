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
  await page.reload();
  await page.locator('.br2-nav button').nth(1).click();
  await page.locator('#br2-topic').selectOption('0');
  await keypad('');
  assert.equal(await page.locator('.br2-feedback').getAttribute('data-outcome'),'invalid');
  await solve();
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
 await page.locator('.br2-nav button').first().click();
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

import {shotInk} from './shot-ink.mjs';
import {phoneGo} from './phone-go.mjs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

await import('./teacher-session.cjs');
const browser=await chromium.launch({headless:true});
await phoneGo(browser,pathToFileURL(resolve('index.html')).href);
await shotInk(browser,pathToFileURL(resolve('index.html')).href);
const openNavigation=async page=>{
 if(await page.locator('#focusMenu').getAttribute('aria-expanded')!=='true')await page.locator('#focusMenu').click();
 assert.ok(await page.locator('#focusClose').isVisible());
};
const closeNavigation=async page=>{
 if(await page.locator('#focusMenu').getAttribute('aria-expanded')==='true')await page.locator('#focusClose').click();
};
const selectNavigation=async(page,locator)=>{
 await openNavigation(page);await locator.click();
 if(!(await page.locator('dialog[open]:not(#focusDrawer)').count()))await closeNavigation(page);
};
const openSettings=async page=>{
 const root=page.locator('#appSettings');
 if(await root.getAttribute('open')===null)await page.locator('#appSettingsLabel').click();
 assert.ok(await root.locator('.app-settings-menu').isVisible());
 const rect=await root.locator('.app-settings-menu').boundingBox();
 assert.ok(rect&&rect.x>=0&&rect.x+rect.width<=(await page.evaluate(()=>innerWidth))+1,'settings menu fits');
};
const selectSetting=async(page,selector)=>{
 await openSettings(page);
 // Existing test steps toggled the old two-state controls. Exercise the
 // equivalent explicit options in the new menu, without changing expectations.
 if(selector==='#bl-appearance')selector=(await page.locator('html').getAttribute('data-appearance'))==='dark'?'#bl-light':'#bl-appearance';
 if(selector==='.bl-theme')selector=(await page.locator('body').getAttribute('data-br2-theme'))==='fun'?'#bl-simple':'#bl-fun';
 if(selector==='#language')selector=(await page.locator('html').getAttribute('lang'))==='ja'?'#language':'#languageJa';
 await page.locator(selector).click();
 assert.equal(await page.locator(selector).getAttribute('aria-pressed'),'true');
 await page.locator('#appSettingsLabel').click();
 assert.ok(!(await page.locator('#appSettings .app-settings-menu').isVisible()));
};
try{
 for(const [width,height] of [[320,568],[390,844],[844,390],[768,1024],[1024,768],[1366,768],[1920,1080]]){
  const focus=await browser.newPage({viewport:{width,height}}), errs=[];
  focus.on('pageerror',e=>errs.push(e.message));
  await focus.goto(pathToFileURL(resolve('index.html')).href+'?stage=1');
  const menu=focus.locator('#focusMenu'),header=focus.locator('#focusHeader');
  const question=await focus.locator('#equation').textContent();
  assert.equal(await menu.getAttribute('aria-expanded'),'false');
  await focus.locator('#cards [data-op=subtract]').click();
  await focus.locator('#freeKeys [data-key="4"]').click();
  const raw=await focus.locator('#cards [data-op=subtract] .free-blank').textContent();
  await header.click();assert.equal(await focus.locator('body>header').isVisible(),false);
  await openNavigation(focus);assert.ok(await focus.locator('#stageAdvanced').isVisible());
  assert.ok(await focus.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await closeNavigation(focus);
  assert.equal(await focus.locator('#equation').textContent(),question);
  assert.equal(await focus.locator('#cards [data-op=subtract] .free-blank').textContent(),raw);
  await header.click();assert.ok(await focus.locator('body>header').isVisible());
  await selectSetting(focus,'#bl-appearance');
  await selectSetting(focus,'#language');
  assert.match(await menu.getAttribute('aria-label'),/Learning menu/);
  await openNavigation(focus);await focus.locator('#stageAdvanced').click();
  assert.equal(await menu.getAttribute('aria-expanded'),width>=1100?'true':'false');
  await closeNavigation(focus);
  assert.match(await focus.locator('#focusSelection').textContent(),/STAGE 7/);
  await selectNavigation(focus,focus.locator('.br2-nav button').nth(1));
  assert.ok(await focus.locator('#br2-topic').isVisible());
  await focus.locator('#br2-topic').selectOption('0');
  assert.match(await focus.locator('#focusSelection').textContent(),/Random practice/i);
  await selectNavigation(focus,focus.locator('.br2-nav button').first());
  await selectNavigation(focus,focus.locator('#challenge'));
  await focus.locator('#startChallenge').click();await closeNavigation(focus);
  assert.ok(await focus.locator('#challengeClock').isVisible());
  await focus.locator('#focusStop').click();
  assert.ok(await focus.locator('#recordDialog').isVisible());
  await focus.locator('#closeRecords').click();assert.equal(await focus.locator('#focusClock').isVisible(),false);
  await header.click();await focus.reload();assert.equal(await focus.locator('body>header').isVisible(),false);
  assert.ok(await focus.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  assert.deepEqual(errs,[]);await focus.close();
 }
 console.log('Focus navigation: seven viewports, input preservation, stage, random, challenge, localization and persistence PASS');
 const mobile=await browser.newPage();
 const mobileErrors=[];mobile.on('pageerror',e=>mobileErrors.push(e.message));
 await mobile.goto(pathToFileURL(resolve('index.html')).href+'?teacher=1&stage=1');
 const press=key=>mobile.locator('#freeKeys [data-key="'+key+'"]').click({timeout:4500});
 const field=mobile.locator('#cards [data-op=subtract] .free-blank');
 const darkInputContrast=async()=>{
  if(await mobile.locator('html').getAttribute('data-appearance')!=='dark')return;
  const bad=await mobile.evaluate(()=>{
   const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number);
   const luminance=c=>rgb(c).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
   return [...document.querySelectorAll('#cards button[data-op],#cards .free-blank,#cards .fraction-cell,#cards .fraction-label,#cards .fraction-digit,#swapSides')].filter(e=>e.getBoundingClientRect().width>0&&!e.disabled).flatMap(e=>{
    const style=getComputedStyle(e);let surface=e;
    while(surface&&getComputedStyle(surface).backgroundColor==='rgba(0, 0, 0, 0)')surface=surface.parentElement;
    const bg=getComputedStyle(surface).backgroundColor,a=luminance(style.color),b=luminance(bg);
    const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    return ratio<4.5?[[e.className||e.id,style.color,bg,ratio]]:[];
   });
  });
  assert.deepEqual(bad,[],'DARK visible operation/input contrast');
 };

 for(const [width,height] of [[320,568],[375,667],[390,844],[844,390],[768,1024],[1024,768],[1366,768],[1920,1080]]){
  await mobile.setViewportSize({width,height});
  await mobile.evaluate(()=>document.fonts.ready);
  await mobile.locator('#cards [data-op=subtract]').click();
  await press('C');await press('−');await press('4');
  assert.equal(await field.textContent(),'−4');
  await darkInputContrast();
  const fits=()=>mobile.evaluate(()=>{
   const problems=[];
   for(const e of document.querySelectorAll('#cards [aria-pressed=true] .free-blank,#cards .fraction-digit,.board .pan-row .token-value')){
    const box=e.getBoundingClientRect();if(!box.width)continue;
    const parent=e.closest('.token,.fraction-cell,button').getBoundingClientRect();
    const range=document.createRange();range.selectNodeContents(e);
    const ink=range.getBoundingClientRect();
    if(ink.left<parent.left-1||ink.right>parent.right+1||ink.top<parent.top-1||ink.bottom>parent.bottom+1||box.left<0||box.right>innerWidth+1)problems.push([e.className,e.textContent,ink.toJSON(),parent.toJSON()]);
   }
   if(document.documentElement.scrollWidth>innerWidth+2)problems.push('page overflow');
   return problems;
  });
  assert.deepEqual(await fits(),[],'signed input '+width);
  await press('/');await press('7');
  const digits=field.locator('.fraction-digit');
  assert.deepEqual(await digits.allTextContents(),['−4','7']);
  const bar=await field.locator('.fraction-bar').boundingBox();
  const num=await digits.first().boundingBox(),den=await digits.last().boundingBox();
  assert.ok(num.y+num.height<=bar.y+1&&den.y>=bar.y+bar.height-1,'fraction order '+width);
  const equation=await mobile.locator('#equation').textContent();
  await selectSetting(mobile,'#bl-appearance');
  await darkInputContrast();
  await selectSetting(mobile,'.bl-theme');
  await darkInputContrast();
  assert.equal(await mobile.locator('#equation').textContent(),equation);
  assert.deepEqual(await digits.allTextContents(),['−4','7']);
  assert.deepEqual(await fits(),[],'signed fraction '+width);
  await press('C');
  console.log('Balance signed input and fraction layout PASS',width,height);
 }
 await selectSetting(mobile,'#languageZh');
 await press('4');await press('/');await press('0');
 assert.match(await mobile.locator('#dropPreview').textContent(),/分母不能为零/);
 assert.equal(await mobile.locator('#drop').isDisabled(),true);
 assert.deepEqual(mobileErrors,[]);await mobile.close();
 const classroom=await browser.newContext({viewport:{width:390,height:844}});
 const normal=await classroom.newPage();
 await normal.goto(pathToFileURL(resolve('index.html')).href);
 const snapshot=()=>normal.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 await selectSetting(normal,'#language');
 await openSettings(normal);await normal.locator('#teacherBadge').click();
 const before=await snapshot();
 const opening=classroom.waitForEvent('page');
 await normal.locator('#teacherStart').click();
 const demo=await opening;
 await demo.locator('#appSettings[data-teacher]').waitFor();
 await openSettings(demo);
 await demo.locator('#teacherMenu[data-active]').waitFor();
 assert.equal(await demo.locator('html').getAttribute('lang'),'ja');
 assert.equal(await demo.locator('body').getAttribute('data-br2-theme'),'simple');
 await selectSetting(demo,'#bl-appearance');
 assert.equal(await demo.locator('html').getAttribute('data-appearance'),'dark');
 await selectSetting(demo,'.bl-theme');
 assert.equal(await demo.locator('html').getAttribute('data-appearance'),'dark');
 await selectSetting(demo,'#language');
 assert.equal(await demo.locator('#teacherBadge').textContent(),'Teaching ▾');
 assert.equal(await snapshot(),before);
 demo.on('dialog',dialog=>dialog.accept());
 await openSettings(demo);await demo.locator('#teacherBadge').click();
 await Promise.all([demo.waitForEvent('load'),demo.locator('#teacherReset').click()]);
 assert.equal(await demo.locator('html').getAttribute('lang'),'ja');
 assert.equal(await demo.locator('body').getAttribute('data-br2-theme'),'simple');
 await openSettings(demo);await demo.locator('#teacherBadge').click();
 await Promise.all([demo.waitForEvent('close'),demo.locator('#teacherEnd').click()]);
 assert.equal(await normal.locator('html').getAttribute('lang'),'en');
 assert.equal(await snapshot(),before);
 for(const width of [320,375,390,844,768,1024,1366,1920]){
  await normal.setViewportSize({width,height:width===844?390:768});
  const state=()=>normal.evaluate(()=>JSON.stringify([document.querySelector('.board').textContent,...Object.entries(localStorage).filter(([k])=>!['balance-rescue-appearance-v1','balance-rescue-theme-v2'].includes(k)).sort()]));
  const initial=await state();
  for(const selector of ['#bl-appearance','.bl-theme','#bl-appearance','.bl-theme']){
   await selectSetting(normal,selector);
   assert.equal(await state(),initial);
   assert.ok(await normal.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'width '+width);
   const visual=await normal.evaluate(()=>[document.documentElement.dataset.appearance,document.body.dataset.mode,getComputedStyle(document.querySelector('.board')).backgroundColor]);
   assert.equal(visual[2],visual[0]==='dark'?'rgb(23, 38, 56)':visual[1]==='drop'?'rgb(255, 254, 248)':'rgb(255, 255, 255)');
  }
 }
 await selectSetting(normal,'#bl-appearance');
 await normal.reload();
 assert.equal(await normal.locator('html').getAttribute('data-appearance'),'dark');
 assert.equal(await normal.locator('body').getAttribute('data-br2-theme'),'simple');
 await selectSetting(normal,'#languageZh');
 assert.equal(await normal.locator('html').getAttribute('lang'),'zh-CN');
 assert.match(await normal.locator('.br2-nav').innerText(),/随机练习/);
 await selectNavigation(normal,normal.locator('#stageAdvanced'));
 assert.match(await normal.locator('#stageName').innerText(),/分数综合/);
 await selectNavigation(normal,normal.locator('.br2-nav button').nth(1));
 assert.match(await normal.locator('.br2-panel').innerText(),/解下列方程/);
 await selectSetting(normal,'#language');
 assert.equal(await normal.locator('html').getAttribute('lang'),'ja');
 await classroom.close();
 console.log('BALANCE classroom popup, theme, reset, exit and normal storage PASS');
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
  await keypad(n%m===0?n/m:m<0?(-n)+'/'+(-m):n+'/'+m);
 };
 for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
  await page.setViewportSize({width,height});
  await page.reload();
  await selectNavigation(page,page.locator('.br2-nav button').nth(1));
  await page.locator('#br2-topic').selectOption('0');
  assert.equal(await page.locator('.br2-practice-head #br2-topic').count(),1);
  assert.equal(await page.locator('.br2-work .br2-practice-board .br2-equation').isVisible(),true);
  assert.equal(await page.locator('.br2-work .br2-explain').isVisible(),false);
  assert.equal(await page.locator('.br2-input-panel .br2-keypad').isVisible(),true);
  const questionBox=await page.locator('.br2-practice-board').boundingBox(),inputBox=await page.locator('.br2-input-panel').boundingBox();
  if(width>=700)assert.ok(inputBox.x>=questionBox.x+questionBox.width-2);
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
  await selectSetting(page,'#language');
  assert.match(await page.locator('.br2-nav').innerText(),/Random practice/);
  await selectSetting(page,'.bl-theme');
  await selectSetting(page,'#language');
  await selectSetting(page,'.bl-theme');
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
  await selectNavigation(page,page.locator('.br2-nav button').nth(1));
  await page.locator('#br2-topic').selectOption('6');
  await page.locator('#br2-advanced-level').selectOption('3');
  assert.ok(await page.locator('.br2-equation mfrac mrow').count()>=2);
  assert.equal(await page.locator(".br2-input-row").isVisible(),true);
  await page.locator(".br2-advanced-controls input[type=checkbox]").check();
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
  await selectSetting(page,'#languageZh');
  assert.match(await page.locator('.br2-guide-error').innerText(),/分子作为整体/);
  await selectSetting(page,'#language');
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
  await selectSetting(page,'#language');
  assert.match(await page.locator('.br2-advanced-controls').innerText(),/Check intermediate steps/);
  await selectSetting(page,'#language');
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
  await selectNavigation(page,page.locator('#stageAdvanced'));
  assert.match(await page.locator('#stageName').innerText(),/7.*分数の応用/);
  assert.equal(await page.locator('.play-layout').isVisible(),true);
  assert.equal(await page.locator('#stage7Task').isVisible(),true);
  assert.ok(await page.locator('#equation mfrac').count()>0);
  await selectSetting(page,'#language');
  assert.match(await page.locator('#stageName').innerText(),/Fraction expressions/);
  await selectSetting(page,'#language');
  await selectNavigation(page,page.locator('.br2-nav button').nth(1));
  assert.equal(await page.locator('#br2-topic').isVisible(),true);
  assert.match(await page.locator('.br2-kicker').innerText(),/RANDOM PRACTICE/);
  await selectNavigation(page,page.locator('.br2-nav button').first());
  assert.equal(await page.locator('.play-layout').isVisible(),true);
  await openNavigation(page);assert.equal(await page.locator('#stageAdvanced').isVisible(),true);await closeNavigation(page);
  assert.match(await page.locator('#stageName').innerText(),/7.*分数の応用/);
 }
 // Stage 7: preserve the current problem and translate an existing mistake.
 for(const [width,height] of [[320,568],[390,844],[1366,768]]){
  await page.setViewportSize({width,height});
  await page.goto(pathToFileURL(resolve('index.html')).href+'?stage=7&mode=quiz');
  const eq=await page.locator('#equation math').textContent();
  const choices=page.locator('[data-stage7-multiplier]');
  const values=(await choices.evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.stage7Multiplier)))).sort((a,b)=>a-b);
  await page.locator('[data-stage7-multiplier="'+values.at(-1)+'"]').click();
  assert.match(await page.locator('#stage7Task .guide-message').innerText(),/最小/);
  await selectSetting(page,'#languageZh');
  assert.match(await page.locator('#stage7Task .guide-message').innerText(),/最小公倍数/);
  assert.equal(await page.locator('#equation math').textContent(),eq);
  assert.deepEqual(await choices.evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.stage7Multiplier)).sort((a,b)=>a-b)),values);
  await selectSetting(page,'#bl-appearance');
  assert.equal(await page.locator('#equation math').textContent(),eq);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'stage7 page overflow '+width);
  const fractions=await page.locator('#equation mfrac').evaluateAll(nodes=>nodes.map(n=>{const a=n.children[0].getBoundingClientRect(),b=n.children[1].getBoundingClientRect();return a.width>0&&b.width>0&&a.bottom<=b.top+1;}));
  assert.ok(fractions.length&&fractions.every(Boolean),'stage7 numerator/denominator '+width);
  await selectSetting(page,'#language');
  assert.match(await page.locator('#stage7Task .guide-message').innerText(),/最小/);
  await selectSetting(page,'#language');
  assert.match(await page.locator('#stage7Task .guide-message').innerText(),/least positive common multiple/);
  await selectSetting(page,'#language');
 }
 // Legacy gold and Stage 7 silver: actual PNG, local names, fixed records, three languages.
 const awards=await browser.newPage({acceptDownloads:true,viewport:{width:390,height:844}});
 await awards.addInitScript(()=>{
  const stamp='2026-12-13T01:02:03.456Z',stages=[];
  stages[0]={attempts:1,best:{grade:'gold',stage:0,total:3,correct:3,accuracy:100,attempt:1,stamp}};
  stages[7]={attempts:2,best:{grade:'silver',stage:7,total:4,correct:3,accuracy:75,attempt:2,stamp}};
  localStorage.setItem('balance-rescue-record-v1',JSON.stringify({stages,challengeBest:0}));
  window.drawn=[];
  const draw=CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText=function(text,...args){window.drawn.push(String(text));return draw.call(this,text,...args);};
 });
 await awards.goto(pathToFileURL(resolve('index.html')).href);
 const {readFile}=await import('node:fs/promises');
 const saved=await awards.evaluate(()=>localStorage.getItem('balance-rescue-record-v1'));
 for(const [selector,lang,gold,silver,stageName] of [[null,'ja','金賞状','銀賞状','分数の応用'],['#language','en','Gold award','Silver award','Fraction expressions'],['#languageZh','zh-CN','金奖','银奖','分数综合']]){
  if(selector)await selectSetting(awards,selector);
  assert.equal(await awards.locator('html').getAttribute('lang'),lang);
  for(const [i,title] of [[0,gold],[1,silver]]){
   await selectNavigation(awards,awards.locator('#records'));
   await awards.locator('#recordList button').nth(i).click();
   assert.equal(await awards.locator('#recordTitle').textContent(),title);
   await awards.locator('#nickname').fill('テスト 学习者 Learning Test 123');
   await awards.evaluate(()=>window.drawn=[]);
   const pending=awards.waitForEvent('download');
   await awards.locator('#saveAward').click();
   const download=await pending;
   const png=await readFile(await download.path());
   assert.equal(png.readUInt32BE(16),2400);assert.equal(png.readUInt32BE(20),1600);
   assert.match(download.suggestedFilename(),/20261213010203456/);
   const drawn=await awards.evaluate(()=>window.drawn);
   assert.ok(drawn.includes((i?'◆ ':'★ ')+title));
   assert.ok(drawn.some(x=>x.includes('学习者')));
   if(i)assert.ok(drawn.some(x=>x.includes(stageName)));
   assert.equal(await awards.evaluate(()=>localStorage.getItem('balance-rescue-record-v1')),saved);
   await awards.locator('#closeRecords').click();await closeNavigation(awards);
  }
 }
 await awards.close();
 console.log('Stage 7 localized feedback, fraction bounds and six localized certificate PNGs PASS');
 await page.setViewportSize({width:1366,height:768});
 await page.goto(pathToFileURL(resolve('index.html')).href+'?stage=7');
 assert.match(await page.locator('#stageName').innerText(),/7.*分数の応用/);
 assert.equal(await page.locator('.play-layout').isVisible(),true);
 assert.ok(await page.locator('#equation mfrac').count()>0);
 await selectNavigation(page,page.locator('#records'));
 assert.match(await page.locator('#recordSummary').innerText(),/27/);
 await page.locator('#recordList button').first().click();
 const award=page.waitForEvent('download');
 await page.locator('#saveAward').click();
 assert.match((await award).suggestedFilename(),/20261213010203456/);
 await page.locator('#closeRecords').click();await closeNavigation(page);
 await selectNavigation(page,page.locator('#challenge'));
 await page.locator('#startChallenge').click();
 await selectNavigation(page,page.locator('#challenge'));
 assert.match(await page.locator('#recordDialog').innerText(),/27/);
 assert.deepEqual(errors,[]);
 assert.deepEqual(remote,[]);
 console.log('BALANCE Practice V2: four viewports, existing history/PNG and legacy award boundaries; validated generated bank:',count);
}finally{await browser.close();}

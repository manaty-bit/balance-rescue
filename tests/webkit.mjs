import {shotInk} from './shot-ink.mjs';
import {phoneGo} from './phone-go.mjs';
import { webkit } from 'playwright';
import assert from 'node:assert/strict';
import {readFile, mkdir} from 'node:fs/promises';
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
const browser=await webkit.launch({headless:true});
await phoneGo(browser,'http://127.0.0.1:8767/index.html');
await shotInk(browser,'http://127.0.0.1:8767/index.html');
const url='http://127.0.0.1:8767/index.html';
const errors=[],remote=[];
const observe=page=>{
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:8767/'))remote.push(r.url());});
};
try{
 const page=await browser.newPage();
 observe(page);
 await page.goto(url+'?teacher=1&stage=1');
 await page.evaluate(()=>document.fonts.ready);
 let states=0, math=0;
 for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
  await page.setViewportSize({width,height});
  for(const lang of ['ja','en','zh-CN']){
   if(await page.locator('html').getAttribute('lang')!==lang){
    await chooseSetting(page,lang==='zh-CN'?'#languageZh':lang==='ja'?'#languageJa':'#language');
   }
   assert.equal(await page.locator('html').getAttribute('lang'),lang);
   for(const appearance of ['light','dark']){
    if(await page.locator('html').getAttribute('data-appearance')!==appearance)await chooseSetting(page,appearance==='dark'?'#bl-appearance':'#bl-light');
    for(const stage of [-1,0,1,2,3,4,5,7,6]){
     await selectNavigation(page,page.locator('#stage [data-stage="'+stage+'"]'));
     const equation=await page.locator('#equation').textContent();
     await page.locator('#hint').click();
     const snapshot=await page.evaluate(()=>{
      const eq=document.querySelector('#equation');
      const b=eq.getBoundingClientRect();
      const fractions=[...eq.querySelectorAll('mfrac')].map(f=>{
       const a=f.children[0].getBoundingClientRect(),d=f.children[1].getBoundingClientRect();
       return !!a.width&&!!d.width&&a.bottom<=d.top+2;
      });
      return {width:document.documentElement.scrollWidth,viewport:innerWidth,left:b.left,right:b.right,fractions,feedback:document.querySelector('#feedback').textContent};
     });
     assert.ok(snapshot.width<=snapshot.viewport+2,JSON.stringify({width,lang,appearance,stage,snapshot}));
     assert.ok(snapshot.left>=-1&&snapshot.right<=width+1,'equation viewport '+JSON.stringify({width,lang,stage,snapshot}));
     assert.ok(snapshot.fractions.every(Boolean),'fraction order '+JSON.stringify({width,lang,stage,snapshot}));
     assert.ok(snapshot.feedback.trim(),'missing hint '+lang+' stage '+stage);
     assert.equal(await page.locator('#equation').textContent(),equation);
     math+=snapshot.fractions.length;states++;
    }
   }
  }
  console.log('WebKit stage/hint layout PASS',width,height);
 }
 assert.equal(states,216);
 await page.goto(url+'?teacher=1&stage=1');
 await page.setViewportSize({width:320,height:568});
 await page.locator('#cards [data-op=subtract]').click();
 const press=key=>page.locator('#freeKeys [data-key="'+key+'"]').click();
 for(const key of ['C','−','4','/','7'])await press(key);
 const field=page.locator('#cards [data-op=subtract] .free-blank');
 assert.deepEqual(await field.locator('.fraction-digit').allTextContents(),['−4','7']);
 const [num,den]=await Promise.all([field.locator('.fraction-digit').first().boundingBox(),field.locator('.fraction-digit').last().boundingBox()]);
 const bar=await field.locator('.fraction-bar').boundingBox();
 assert.ok(num.y+num.height<=bar.y+1&&den.y>=bar.y+bar.height-1);
 await chooseSetting(page,'#languageZh');
 assert.deepEqual(await field.locator('.fraction-digit').allTextContents(),['−4','7']);
 await chooseSetting(page,'#bl-appearance');
 assert.deepEqual(await field.locator('.fraction-digit').allTextContents(),['−4','7']);
 await selectNavigation(page,page.locator('.br2-nav button').nth(1));
 await page.locator('#br2-topic').selectOption('6');
 await page.locator('#br2-advanced-level').selectOption('5');
 for(const id of ['#br2-topic','#br2-advanced-level']){
  const style=await page.locator(id).evaluate(e=>{const s=getComputedStyle(e);return [s.color,s.backgroundColor,s.appearance||s.webkitAppearance,s.backgroundImage]});
  assert.equal(style[0],'rgb(244, 248, 255)');assert.equal(style[1],'rgb(48, 65, 85)');
  assert.equal(style[2],'none');assert.match(style[3],/linear-gradient/);
 }

 await page.locator('.br2-advanced-controls input[type=checkbox]').uncheck();
 await page.getByRole('button',{name:'查看解答',exact:true}).click();
 assert.ok(await page.locator('.br2-step-equation').count()>0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await mkdir('qa-webkit',{recursive:true});
 await page.screenshot({path:'qa-webkit/explanation-320-zh-dark.png',fullPage:true});
 await page.close();
 const awards=await browser.newPage({acceptDownloads:true,viewport:{width:390,height:844}});
 observe(awards);
 awards.on('console',msg=>{if(msg.text().startsWith('Certificate render failed'))console.log(msg.text())});
 await awards.addInitScript(()=>{
  const stamp='2026-12-13T01:02:03.456Z',stages=[];
  stages[0]={attempts:1,best:{grade:'gold',stage:0,total:3,correct:3,accuracy:100,attempt:1,stamp}};
  stages[7]={attempts:2,best:{grade:'silver',stage:7,total:4,correct:3,accuracy:75,attempt:2,stamp}};
  localStorage.setItem('balance-rescue-record-v1',JSON.stringify({stages,challengeBest:0}));
 });
 await awards.goto(url);
 const original=await awards.evaluate(()=>localStorage.getItem('balance-rescue-record-v1'));
 for(const [selector,lang,gold,silver] of [[null,'ja','金賞状','銀賞状'],['#language','en','Gold award','Silver award'],['#languageZh','zh-CN','金奖','银奖']]){
  if(selector)await chooseSetting(awards,selector);
  assert.equal(await awards.locator('html').getAttribute('lang'),lang);
  for(const [i,title] of [[0,gold],[1,silver]]){
   await selectNavigation(awards,awards.locator('#records'));
   await awards.locator('#recordList button').nth(i).click();
   assert.equal(await awards.locator('#recordTitle').textContent(),title);
   await awards.locator('#nickname').fill('架空名 Test 学习者');
   console.log('PNG check',lang,i);
   const pending=awards.waitForEvent('download');
   await awards.locator('#saveAward').click();
   const download=await pending;
   const png=await readFile(await download.path());
   assert.equal(png.readUInt32BE(16),2400);assert.equal(png.readUInt32BE(20),1600);
   assert.match(download.suggestedFilename(),/20261213010203456/);
   assert.equal(await awards.evaluate(()=>localStorage.getItem('balance-rescue-record-v1')),original);
   await awards.locator('#closeRecords').click();if(await awards.locator('#focusMenu').getAttribute('aria-expanded')==='true')await awards.locator('#focusClose').click();
  }
 }
 await awards.close();
 assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
 console.log('WebKit PASS',states,'stage/hint displays,',math,'fractions, signed input and six localized PNG downloads; no external requests');
}finally{await browser.close();}

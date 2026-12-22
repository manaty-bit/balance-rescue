import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
try{
 const p=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 const url=pathToFileURL(resolve('index.html')).href;
 await p.goto(url);
 const btn=s=>p.getByRole('button',{name:s,exact:true}).click({timeout:3000});
 const key=s=>p.locator('.br2-keypad [data-key="'+s+'"]').click({timeout:3000});
 async function answer(raw){
  await key('C');
  for(const ch of raw.replaceAll('-','−'))await key(ch);
  await key('決定');
 }
 const root=()=>p.locator('.br2-equation math').evaluate(m=>{
   const q=BalanceRescuePractice.bank.find(q=>q.display.replaceAll('-','−')===m.getAttribute('aria-label'));
   return String((q.d-q.b)/(q.a-q.c));
 });
 const combo=()=>p.locator('[data-metric=combo] strong').textContent();
 await p.locator('#focusMenu').click();
 await p.locator('.br2-nav button').nth(1).click();
 await p.locator('#br2-topic').selectOption('0');
 assert.equal(await p.locator('.br2-question-number').innerText(),'問題 1');
 await answer('99999');await answer(await root());
 await btn('演習を終える');
 const report=await p.locator('.br2-stats dl').innerText();
 assert.match(report,/初回正答率\s*0%\s*最終正答率\s*100%\s*自力正答率\s*0%/);
 await p.locator('#try-weak').click();
 for(let i=1;i<=2;i++){
  await answer(await root());assert.equal(await combo(),String(i));await btn('次の問題');
 }
 const n=await root();
 await answer((Number(n)*2)+'/2');
 assert.match(await p.locator('.br2-feedback').innerText(),/約分/);
 assert.equal(await combo(),'2');
 const hint=()=>p.locator('#practice-hint').click();
 await hint();await hint();await answer(n);
 assert.equal(await combo(),'2');await btn('次の問題');
 await hint();assert.equal(await combo(),'0');
 await answer(await root());await btn('演習を終える');
 assert.match(await p.locator('#growth-summary').innerText(),/類題を自力で2問/);
 assert.deepEqual(errors,[]);
 console.log('PASS first, retry, independent, hints, simplification, recovery');
 let total=0;
 for(const mode of ['study','practice','result']){
  await p.goto(url+'?teacher=1&case='+mode);
  if(mode!=='study'){
   await p.evaluate(()=>document.querySelector('.br2-nav button:nth-child(2)').click());
   await p.locator('#br2-topic').selectOption('6');
  }
  if(mode==='result'){await answer('99999');await btn('演習を終える');}
  for(const [width,height] of [[320,568],[390,844],[844,390],[768,1024],[1366,768]]){
   await p.setViewportSize({width,height});
   for(const l of ['languageJa','language','languageZh'])for(const a of ['bl-light','bl-appearance'])for(const f of ['bl-simple','bl-fun']){
    const check=await p.evaluate(async ids=>{
      for(const id of ids)document.getElementById(id).click();
      await document.fonts.ready;
      return ids.every(id=>document.getElementById(id).getAttribute('aria-pressed')==='true')&&document.documentElement.scrollWidth<=innerWidth;
    },[l,a,f]);
    assert.ok(check,[mode,width,l,a,f].join('/'));total++;
   }
  }
 }
 assert.deepEqual(errors,[]);console.log('PASS mode / width / language / theme / effects',total);
}finally{await browser.close();}

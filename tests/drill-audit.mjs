import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const {createSession}=createRequire(import.meta.url)('../practice-session-v1.js');
for(const version of [1,2]){
 const v=createSession(version);
 for(let i=0;i<5;i++){v.begin('a'+i);v.answer('a'+i,true);}
 v.begin('h');v.hint('h');v.hint('h');v.answer('h',true);
 assert.equal(v.snapshot().combo,5);v.begin('j');v.hint('j');
 assert.equal(v.snapshot().combo,version===2?0:5);
 v.answer('j',true);v.begin('k');v.answer('k',false);v.answer('k',true);
 assert.equal(v.end().retryCorrect,1);
}
const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
try{
 const page=await b.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const url=pathToFileURL(resolve('index.html')).href;
 await page.goto(url);
 const result=await page.evaluate(()=>{
  const get=s=>document.querySelector(s);
  const click=s=>get(s).click();
  const {bank,parse}=BalanceRescuePractice;
  if(parse('1/0')||parse('')||parse('3..2')||parse('999999999999999999999'))throw Error('invalid input');
  if(parse('－０．５').join()!=='-1,2')throw Error('decimal');
  const known=new Map(bank.map(q=>[q.display.replace(/-/g,'−'),q]));
  click('.br2-nav button:nth-child(2)');
  const submit=raw=>{
   get('#br2-answer').value=raw;
   click('.br2-keypad [data-key="決定"]');
   return get('.br2-feedback').dataset.outcome;
  };
  const counts=[];
  for(let t=0;t<7;t++){
   const menu=get('#br2-topic');menu.value=t;menu.dispatchEvent(new Event('change'));
   const seen=new Set();
   const count=bank.filter(q=>q.t===t).length;
   for(let i=0;i<count;i++){
    const q=known.get(get('.br2-equation math').getAttribute('aria-label'));
    if(!q||q.t!==t||seen.has(q.key))throw Error('wrong topic or duplicate '+t+':'+i);
    seen.add(q.key);
    let n=q.d-q.b,d=q.a-q.c;
    if(d<0){n=-n;d=-d;}
    if(!d||!Number.isSafeInteger(n)||!Number.isSafeInteger(d))throw Error('bad equation');
    let a=Math.abs(n),c=d;while(c)[a,c]=[c,a%c];
    n/=a;d/=a;
    if(submit('99999999')!=='incorrect')throw Error('wrong accepted '+q.key);
    if(submit((2*n)+'/'+(2*d))!=='invalid')throw Error('unreduced accepted '+q.key);
    if(submit(d===1?String(n):n+'/'+d)!=='correct')throw Error('right rejected '+q.key);
    if(i+1<count)click('.br2-actions .primary:not([hidden])');
   }
   counts.push(seen.size);
   Array.from(document.querySelectorAll('.br2-actions button')).find(b=>b.textContent==='演習を終える').click();
   if(t!==6)Array.from(document.querySelectorAll('.br2-actions button')).find(b=>b.textContent==='もう一度練習する').click();
  }
  return counts;
 });
 console.log('pairs',result);
 const track=await page.evaluate(()=>{
  const key='balance-lab-growth-v2';
  const first=localStorage.getItem(key);
  document.getElementById('exclude-round').click();
  const prior=localStorage.getItem(key);
  document.getElementById('exclude-round').click();
  return [JSON.parse(first).n,JSON.parse(prior).n,first===localStorage.getItem(key)];
 });
 assert.deepEqual(track,[1014,864,true]);
 await page.reload();
 const storage=await page.evaluate(()=>{
   const before=localStorage.getItem('balance-lab-growth-v2');
   const orig=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,val){
     if(key==='balance-lab-growth-v2')throw new DOMException('Quota','QuotaExceededError');
     return orig.call(this,key,val);
   };
   document.querySelector('.br2-nav button:nth-child(2)').click();
   document.querySelector('#br2-answer').value='99999';
   document.querySelector('.br2-keypad [data-key="決定"]').click();
   Array.from(document.querySelectorAll('.br2-actions button')).find(b=>b.textContent==='演習を終える').click();
   return [before===localStorage.getItem('balance-lab-growth-v2'),document.body.innerText.includes('保存できません')];
 });
 assert.deepEqual(storage,[true,true]);
 const download=page.waitForEvent('download');
 await page.locator('.br2-stats-actions button').first().click();
 assert.match((await download).suggestedFilename(),/png$/);
 const old=await page.evaluate(()=>localStorage.getItem('balance-lab-growth-v2'));
 await page.goto(url+'?teacher=1');
 await page.evaluate(()=>{
   document.querySelector('.br2-nav button:nth-child(2)').click();
   document.querySelector('#br2-answer').value='99999';
   document.querySelector('.br2-keypad [data-key="決定"]').click();
   Array.from(document.querySelectorAll('.br2-actions button')).find(b=>b.textContent==='演習を終える').click();
 });
 assert.equal(await page.evaluate(()=>localStorage.getItem('balance-lab-growth-v2')),old);
 assert.deepEqual(errors,[]);
 console.log('PASS exclusion, quota fallback, teacher session, no remote requests');
 assert.deepEqual(result,[144,144,144,144,144,144,150]);
 assert.deepEqual(errors,[]);
}finally{await b.close();}

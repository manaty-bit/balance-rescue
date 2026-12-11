const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch();const dir='qa-screenshots/balance-lab';fs.mkdirSync(dir,{recursive:true});try{
 for(const [width,height] of [[1366,768],[1920,1080],[1024,768],[390,844],[320,568],[844,390]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8767/');await page.locator('.br2-nav button').last().click();
 const fit=async()=>{await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+width);};
 const key=k=>page.locator('.br2-keypad button[data-key="'+k+'"]').click();
 const snap=async name=>{await fit();await page.screenshot({path:dir+'/'+width+'x'+height+'-'+name+'.png',fullPage:true});};
 const heightBefore=await page.locator('.br2-input-row').evaluate(e=>e.getBoundingClientRect().height);
 await key('−');await key('3');await snap('integer');assert.equal(await page.locator('#br2-answer').inputValue(),'-3');
 await key('/');await key('7');await snap('fraction');assert.equal(await page.locator('#br2-answer').inputValue(),'-3/7');assert.equal(await page.locator('.br2-answer-preview mfrac').count(),1);
 const heightAfter=await page.locator('.br2-input-row').evaluate(e=>e.getBoundingClientRect().height);
 assert.ok(heightAfter-heightBefore<=10,'fraction composer stable '+width);
 const side=await page.evaluate(()=>{const a=document.querySelector('.br2-editor').getBoundingClientRect(),b=document.querySelector('.br2-preview-card').getBoundingClientRect();return a.right<=b.left+1;});assert.ok(side,'adjacent preview');
 await key('C');const question=await page.locator('.br2-equation math').getAttribute('aria-label');const ans=await page.evaluate(q=>window.BalanceRescuePractice.bank.find(x=>x.display.replace(/-/g,'−')===q)?.solution,question);assert.ok(ans);
 if(ans[0]<0)await key('−');for(const ch of String(Math.abs(ans[0])))await key(ch);
 if(ans[1]!==1){await key('/');for(const ch of String(ans[1]))await key(ch);}
 await key('決定');assert.equal(await page.locator('.br2-feedback').getAttribute('data-outcome'),'correct');
 await page.locator('.bl-theme').click();await snap('theme');
 await page.locator('.br2-actions button').filter({hasText:'次の問題'}).click();await page.locator('.br2-actions button').filter({hasText:'結果を見る'}).click();assert.ok(await page.locator('.br2-stats').evaluate(e=>e.open));
 await page.locator('.br2-nav button').first().click();assert.ok(await page.locator('.play-layout').isVisible());assert.deepEqual(errors,[]);console.log('BALANCE LAB PASS '+width+'x'+height);await page.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

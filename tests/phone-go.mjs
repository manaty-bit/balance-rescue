import assert from 'node:assert/strict';
export async function phoneGo(browser,url){
 for(const height of [660,740]){
  const p=await browser.newPage({viewport:{width:390,height},hasTouch:true,isMobile:true});
  await p.goto(url+'?stage=1');
  await p.evaluate(()=>document.fonts.ready);
  const check=async()=>{
   const layout=await p.evaluate(()=>Object.fromEntries(['#focusBar','.board','#equation','.pans','#left','.control-panel','#swapSides','#cards','#freeKeys','#drop'].map(s=>{
    const {y,height,bottom}=document.querySelector(s).getBoundingClientRect();
    return [s,[y,height,bottom]];
   })));
   console.log('phone',height,JSON.stringify(layout));
   assert.ok(layout['#drop'][2]<=height && await p.evaluate(()=>scrollY===0));
   assert.ok(await p.locator('#freeKeys button').evaluateAll(keys=>keys.every(k=>k.offsetHeight>=44)));
  };
  await check();
  await p.locator('#cards [data-op=add]').tap();
  await p.locator('#freeKeys [data-key="9"]').tap();
  await check();
  const go=p.locator('#drop');
  assert.ok(await go.isEnabled());
  await go.tap();
  assert.equal(await p.evaluate(()=>scrollY),0);
  await p.close();
 }
}

import assert from 'node:assert/strict';
export async function shotInk(browser,url,width=390){
 const p=await browser.newPage({viewport:{width,height:780},hasTouch:true});
 try{
  p.setDefaultTimeout(5500);
  await p.goto(url+'?teacher=1&stage=1');
  const click=s=>p.locator(s).click();
  const setting=async s=>{await click('#appSettingsLabel');await click(s)};
  const shot=async()=>{await setting('#lessonTools button:nth-child(2)');await p.locator('#paper').waitFor({state:'visible'});assert.ok(await p.locator('#ground').isDisabled())};
  const mode=async dark=>{
   if((await p.locator('html').getAttribute('data-appearance')==='dark')!==dark){
    await setting(dark?'#bl-appearance':'#bl-light');
    if(await p.locator('#appSettingsLabel').evaluate(el=>el.parentElement.open))await click('#appSettingsLabel');
   }
  };
  const selected=()=>p.locator('#inks [aria-pressed=true]').evaluate(el=>el.style.backgroundColor);
  const pixel=()=>p.locator('#sheet').evaluate(c=>Array.from(c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data));
  await mode(true);await shot();
  assert.equal(await selected(),'rgb(255, 227, 108)');
  await p.touchscreen.tap(width/2,390);
  assert.deepEqual(await pixel(),[255,227,108,255]);
  await click('#inks [data-pen="1"]');
  assert.equal(await selected(),'rgb(255, 151, 154)');
  await click('#leaveTool');
  await mode(false);await shot();
  assert.equal(await selected(),'rgb(196, 33, 50)');
  await click('#prevPage');
  assert.deepEqual(await pixel(),[255,227,108,255]);
  await click('#undoBtn');assert.notDeepEqual(await pixel(),[255,227,108,255]);
  await click('#redoBtn');assert.deepEqual(await pixel(),[255,227,108,255]);
  await click('#dock [data-command="7"]');
  await p.locator('#ground').selectOption({index:0});
  assert.equal(await selected(),'rgb(23, 36, 59)');
  console.log('Snapshot ink OK',width);
 }finally{await p.close()}
}

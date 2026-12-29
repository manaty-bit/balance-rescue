import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
const url=pathToFileURL(resolve('index.html')).href;
const errors=[];
try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  p.setDefaultTimeout(5000);
  p.on('pageerror',err=>errors.push(err.message));
  const click=sel=>p.locator(sel).tap();
  const key=v=>click('#freeKeys [data-key="'+v+'"]');
  const op=v=>click('#cards [data-op="'+v+'"]');
  const eq=async()=> (await p.locator('#equation').textContent()).replaceAll(' ','');
  const apply=async()=>{
    await click('#drop');
    await p.waitForFunction(()=>!document.querySelector('.desk-busy'));
  };
  await p.goto(url+'?stage=0');
  assert.equal(await eq(),'x+1=3');
  const pans=()=>p.locator('#left, #right').evaluateAll(nodes=>nodes.map(node=>node.innerHTML));
  const initialPans=await pans();
  await op('subtract');await key('1');
  assert.equal(await p.locator('#deskBoth .desk-change').count(),2);
  assert.deepEqual(await pans(),initialPans);
  assert.equal((await p.locator('#drop').innerText()).replace(/\s+/g,' '),'両辺から 1 をひく');
  await click('#showSteps');await click('#focusHeader');
  assert.equal(await eq(),'x+1=3');
  assert.equal(await p.locator('#history li').count(),1);
  await click('#showBalance');await apply();
  assert.equal(await eq(),'x=2');
  await click('#showSteps');assert.equal(await p.locator('#history li').count(),2);
  await click('#undo');assert.equal(await eq(),'x+1=3');
  await click('#focusHeader');await click('#showBalance');
  await p.emulateMedia({reducedMotion:'reduce'});
  await op('divide');await key('0');
  assert.ok(await p.locator('#drop').isDisabled());
  await key('C');await op('multiply');await key('2');await apply();
  assert.equal(await eq(),'2x+2=6');
  await op('subtract');await key('2');await apply();
  assert.equal(await eq(),'2x=4');
  await op('divide');await key('2');assert.equal((await p.locator('#drop').innerText()).replace(/\s+/g,' '),'両辺を 2 でわる');
  await apply();assert.equal(await eq(),'x=2');
  await p.goto(url+'?stage=0&demo=nine');
  assert.equal(await eq(),'x+9=4');
  assert.match(await p.locator('#practiceGuide').innerText(),/両辺から\s*9\s*をひいて/);
  await op('subtract');await key('9');await apply();
  assert.equal(await eq(),'x=−5');
  assert.match(await p.locator('#checkWork').innerText(),/左辺と右辺が一致しました/);
  await click('#undo');assert.equal(await eq(),'x+9=4');
  await p.goto(url+'?stage=7');
  await p.evaluate(()=>document.fonts.ready);
  await op('multiply');await key('6');
  const sizes=[[320,568],[375,667],[390,844],[844,390],[768,1024],[1024,768],[1366,768],[1920,1080]];
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const report=await p.evaluate(()=>{
      const center=node=>{const r=node.getBoundingClientRect();return r.left+r.width/2};
      const mid=center(document.querySelector('.board'));
      const main=document.querySelector('#equation math').firstElementChild.children[1];
      return [Math.abs(center(main)-mid),Math.abs(center(document.querySelector('#deskBoth .desk-equals'))-mid),
        document.documentElement.scrollWidth-innerWidth,document.querySelector('#drop').getBoundingClientRect().bottom-innerHeight];
    });
    assert.ok(report.every(x=>x<=1),width+' '+report);
  }
  await p.goto(url+'?mode=quiz');
  assert.equal(await p.locator('#showSteps').getAttribute('aria-pressed'),'true');
  assert.ok(await p.locator('#deskFlow').isVisible());
  // Keep the first grouped pattern first. A subtraction must not preview an unrequested expansion.
  await p.addInitScript(()=>{Math.random=()=>0.99999});
  await p.goto(url+'?stage=6&teacher=1');
  assert.equal(await eq(),'2(x+3)=14');
  await op('subtract');await key('3');
  assert.ok(await p.locator('.group-token').isVisible());
  assert.equal(await p.locator('.desk-parts').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS balance preview, undo, zero guard, multi-step alternative, fractions, eight widths, quiz');
}finally{await browser.close();}

import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

async function chooseSetting(page,selector){
 const menu=page.locator('#appSettings');
 if(await menu.getAttribute('open')===null)await page.locator('#appSettingsLabel').click();
 assert.ok(await menu.locator('.app-settings-menu').isVisible());
 await page.locator(selector).click();
 assert.equal(await page.locator(selector).getAttribute('aria-pressed'),'true');
 await page.locator('#appSettingsLabel').click();
 assert.ok(!await menu.locator('.app-settings-menu').isVisible());
}
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();
 await page.goto(pathToFileURL(resolve('index.html')).href);
 await page.addScriptTag({path:resolve('stage7-engine.js')});
 await page.addScriptTag({path:resolve('stage7-view.js')});
 const result=await page.evaluate(()=>{
  const M=BalanceStage7,V=BalanceStage7View;
  const bank=BalanceRescuePractice.bank.filter(q=>q.group?.advanced);
  const check=(ok,msg)=>{if(!ok)throw Error(msg);};
  const abs=n=>n<0n?-n:n;
  let stages=0;
  for(const q of bank){
   const g=q.group.advanced;
   let s=M.fromTerms(g.left,g.right);
   const [n,d]=q.solution.map(BigInt);
   const verify=()=>{
    const e=M.exact(s),[a,b]=e.left,[c,k]=e.right;
    check(a!==c&&(a-c)*n===(k-b)*d,'equation equivalence lost: '+q.display);
   };
   verify();
   const original=s,math=V.equation(s);
   check(math.querySelectorAll('mfrac').length===[...s.left,...s.right].filter(t=>t.d>1n).length,'fraction count');
   check(math.querySelectorAll('mi').length>0,'missing x');
   const D=M.denominator(s);
   for(const factor of [D,D*2n,-D]){
    const seen=new Set();
    for(const c of M.clearDistractors(s,factor)){
     const e=M.exact(c.state),[a,b]=e.left,[r,k]=e.right;
     check((a-r)*n!==(k-b)*d,'distractor has correct solution: '+q.display+' '+c.code);
     const text=V.equation(c.state).textContent;
     check(!seen.has(text),'duplicate choice');seen.add(text);
    }
   }
   s=M.multiply(s,D*2n).state;check(s&&M.denominator(s)===1n,'nonminimal multiple');
   verify();
   const grouped=V.equation(s);
   check(grouped.querySelectorAll('mfrac').length===0,'denominator still visible');
   while(M.phase(s)==='expand'){
    const {side,index,term:t}=M.pendingGroups(s)[0],a=t.k*t.a,b=t.k*t.b;
    check(M.expand(s,side,index,a,b<0n?'+':'-',abs(b)).error==='sign','incorrect sign accepted');
    s=M.expand(s,side,index,a,b<0n?'-':'+',abs(b)).state;
    check(Boolean(s),'expand rejected');verify();stages++;
   }
   while(M.phase(s)==='combine'){
    const {side}=M.pendingCombinations(s)[0];
    const [a,b]=M.exact(s)[side];
    s=M.combineSide(s,side,a,b<0n?'-':'+',abs(b)).state;
    check(Boolean(s),'combination rejected');verify();stages++;
   }
   check(Boolean(M.toLinear(s).state),'handoff failed');
   check(M.denominator(original)===D,'prior state mutated');
  }
  const sample=M.fromTerms([[1,3,-4,4],[-1,1,2,3]],[[1,0,5,1]]);
  const eq=V.equation(sample);
  const fracs=[...eq.querySelectorAll('mfrac')].map(f=>[f.children[0].textContent,f.children[1].textContent]);
  const pan=document.createElement('div');
  V.paintPan(pan,sample.left);
  const colors=[...pan.querySelectorAll('.stage7-weight')].map(x=>x.classList.contains('negative'));
  const clear=M.multiply(sample,12).state;
  return {count:bank.length,stages,fracs,colors,cleared:V.textEquation(clear),clearedMath:V.equation(clear).textContent};
 });
 assert.equal(result.count,150);
 assert.ok(result.stages>=150);
 assert.deepEqual(result.fracs,[['3x−4','4'],['x+2','3']]);
 assert.deepEqual(result.colors,[false,true]);
 assert.equal(result.cleared,'3(3x−4) −4(x+2) = 60');
 assert.equal(result.clearedMath,'3(3x−4)−4(x+2)=60');
 console.log('Stage 7 view and all 150 practice patterns verified:',result.count,'questions;',result.stages,'structural steps');
 // Measure the actual learning-board DOM with every generated initial expression,
 // including both signs of the additional variable term in the sixth pattern.
 const audit=await browser.newPage();
 const url=pathToFileURL(resolve('index.html')).href;
 await audit.goto(url+'?stage=7&mode=quiz&teacher=1');
 await audit.evaluate(()=>document.fonts.ready);
 const {mkdir}=await import('node:fs/promises');
 await mkdir('qa-screens',{recursive:true});
 async function contrast(selector){
  const value=await audit.locator(selector).first().evaluate(e=>{
   const cs=getComputedStyle(e),color=cs.color;
   let p=e,background;
   while(p){const c=getComputedStyle(p).backgroundColor;if(c!=='rgba(0, 0, 0, 0)'&&c!=='transparent'){background=c;break;}p=p.parentElement;}
   function l(rgb){const vals=rgb.match(/[\d.]+/g).slice(0,3).map(x=>{x=Number(x)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return vals[0]*.2126+vals[1]*.7152+vals[2]*.0722}
   return (Math.max(l(color),l(background))+.05)/(Math.min(l(color),l(background))+.05);
  });
  assert.ok(value>=4.5,selector+' contrast '+value);
 }
 let measured=0,scrollable=0,weights=0,failures=[];
 for(const [width,height] of [[320,568],[375,667],[390,844],[844,390],[768,1024],[1024,768],[1366,768],[1920,1080]]){
  await audit.setViewportSize({width,height});
  for(const appearance of ['light','dark']){
   const result=await audit.evaluate(({width,appearance})=>{
    document.documentElement.dataset.appearance=appearance;
    const M=BalanceStage7,V=BalanceStage7View,eq=document.querySelector('#equation'),left=document.querySelector('#left'),right=document.querySelector('#right');
    const bank=BalanceRescuePractice.bank.filter(q=>q.group?.advanced);
    const states=bank.flatMap(q=>{
     const g=q.group.advanced,initial=M.fromTerms(g.left,g.right);
     return [initial,...(g.level===5?[1,-1].map(k=>M.fromTerms([...g.left,[k,1,0,1]],[...g.right,[k,1,0,1]])):[])];
    });
    const failures=[];let count=0,scrollable=0,weights=0;
    const check=(el,container,state)=>{
     const a=el.getBoundingClientRect(),b=container.getBoundingClientRect();
     const sx=container.scrollWidth-container.clientWidth;
     if(sx>2)scrollable++;
     if(!a.width||!a.height||a.left<b.left-2||a.right>b.right+sx+3||a.top<b.top-2||a.bottom>b.bottom+2)failures.push({width,appearance,eq:state,kind:container.id||container.className,math:a.toJSON(),box:b.toJSON(),sx});
    };
    for(const state of states){
     eq.replaceChildren(V.equation(state));V.paintPan(left,state.left);V.paintPan(right,state.right);
     const key=V.textEquation(state);count++;
     if(document.documentElement.scrollWidth>innerWidth+2)failures.push({width,appearance,eq:key,kind:'page overflow'});
     check(eq.querySelector('math'),eq,key);
     for(const tile of document.querySelectorAll('.stage7-weight')){check(tile.querySelector('math'),tile,key);weights++;}
     for(const f of document.querySelectorAll('#equation mfrac,.stage7-weight mfrac')){
      const n=f.children[0].getBoundingClientRect(),d=f.children[1].getBoundingClientRect();
      if(!n.width||!d.width||n.bottom>d.top+1)failures.push({width,appearance,eq:key,kind:'fraction order'});
     }
    }
    return {count,scrollable,weights,failures};
   },{width,appearance});
   measured+=result.count;scrollable+=result.scrollable;weights+=result.weights;failures.push(...result.failures);
   console.log('Stage 7 layout',width,appearance,result.count,'equations,',result.weights,'weights,',result.failures.length,'findings');
  }
 }
 assert.deepEqual(failures.slice(0,8),[],'Stage 7 layout findings: '+failures.length);
 assert.equal(measured,3360);
 console.log('Stage 7 layout total',measured,'states,',weights,'weights;',scrollable,'scrollable math containers');
 // Actual user-operated representative learning and explanation screens.
 for(const [width,height] of [[320,568],[1366,768]]){
  await audit.setViewportSize({width,height});
  await audit.goto(url+'?stage=7&mode=quiz&teacher=1');
  for(const appearance of ['light','dark']){
   if(await audit.locator('html').getAttribute('data-appearance')!==appearance)await chooseSetting(audit,appearance==='dark'?'#bl-appearance':'#bl-light');
   for(const selector of ['#stageAdvanced','#stage7Task h2','#stage7Task p','#shapeStatus','body>footer','body>footer a'])await contrast(selector);
   await audit.screenshot({path:'qa-screens/stage7-'+width+'-'+appearance+'.png',fullPage:true});
  }
  await audit.locator('#focusMenu').click();
  await audit.locator('.br2-nav button').nth(1).click();
  if(await audit.locator('#focusMenu').getAttribute('aria-expanded')==='true')await audit.locator('#focusClose').click();
  await audit.locator('#br2-topic').selectOption('6');
  await audit.locator('#br2-advanced-level').selectOption('5');
  await audit.locator('.br2-advanced-controls input[type=checkbox]').uncheck();
  await audit.getByRole('button',{name:/解答・解説を見る/}).click();
  for(const appearance of ['light','dark']){
   if(await audit.locator('html').getAttribute('data-appearance')!==appearance)await chooseSetting(audit,appearance==='dark'?'#bl-appearance':'#bl-light');
   assert.ok(await audit.locator('.br2-explain').isVisible());
   assert.ok(await audit.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   for(const selector of ['.br2-topic','.br2-feedback','.br2-step p','.br2-kicker','.br2-input-panel .br2-muted','.br2-stats summary'])await contrast(selector);
   assert.ok(await audit.locator('.br2-step-equation').count()>0);
   await audit.screenshot({path:'qa-screens/explanation-'+width+'-'+appearance+'.png',fullPage:true});
  }
 }
 await audit.close();

}finally{await browser.close();}

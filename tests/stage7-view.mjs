import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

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
}finally{await browser.close();}

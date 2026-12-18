(() => {
'use strict';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const NS='http://www.w3.org/1998/Math/MathML';
const m=(tag,text)=>{const n=document.createElementNS(NS,tag);if(text!==undefined)n.textContent=text;return n;};
const abs=Math.abs;
function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a||1;}
function rational(n,d=1){if(d<0){n=-n;d=-d;}const g=gcd(n,d);return [n/g,d/g];}
function parse(raw){
 const s=raw.trim().replace(/[０-９]/g,c=>String(c.charCodeAt(0)-65296)).replace(/[−－]/g,'-').replace(/＋/g,'+').replace(/／/g,'/').replace(/．/g,'.');
 if(s.length>32)return null;
 let n,d;
 const f=s.match(/^([+-]?\d{1,9})\s*\/\s*([+-]?\d{1,9})$/);
 const t=s.match(/^([+-]?)(?:(\d{1,9})(?:\.(\d{1,8}))?|\.(\d{1,8}))$/);
 if(f){n=Number(f[1]);d=Number(f[2]);}
 else if(t){const decimals=t[3]||t[4]||'';d=10**decimals.length;n=Number((t[2]||'0')+decimals)*(t[1]==='-'?-1:1);}
 else return null;
 if(!d||!Number.isSafeInteger(n)||!Number.isSafeInteger(d))return null;
 return rational(n,d);
}
const fmt=(n,d=1,style='fraction')=>{const [a,b]=rational(n,d);if(b===1)return String(a);if(style==='decimal')return String(a/b);return a+'/'+b;};
function term(a,b,d=1,style='fraction'){
 let x='';
 if(a){const c=fmt(abs(a),d,style);x=(a<0?'-':'')+(c==='1'?'':c)+'x';}
 if(b)x+=(x?(b<0?' - ':' + '):(b<0?'-':''))+fmt(abs(b),d,style);
 return x||'0';
}
const eq=(a,b,c,d,s=1,style='fraction')=>term(a,b,s,style)+' = '+term(c,d,s,style);
function formula(str){
 const math=m('math');math.setAttribute('aria-label',str.replace(/-/g,'−'));
 const row=m('mrow');
 for(const match of str.matchAll(/\([^()]+\)\/\d+|\d+\/\d+|\d+(?:\.\d+)?|x|[=+\-()×÷]/g)){
  const token=match[0];
  if(token.includes('/')){const [n,d]=token.split('/'),f=m('mfrac');f.append(n.startsWith('(')?formula(n.slice(1,-1)).firstChild:m('mn',n),m('mn',d));row.append(f);}
  else row.append(m(token==='x'?'mi':/^\d/.test(token)?'mn':'mo',token==='-'?'−':token));
 }
 math.append(row);return math;
}
// Wrap only at the equality, without breaking a numerator or a signed term.
function stepFormula(expr){
 const row=el('div',undefined,'br2-step-equation');
 const pair=expr.split(' = ');
 if(pair.length===2)row.append(formula(pair[0]),formula('= '+pair[1]));
 else row.append(formula(expr));
 return row;
}
const labels={zh:{learn:'学习',practice:'随机练习',simple:'SIMPLE',fun:'FUN',unit:'一元一次方程',select:'题型',all:'全部题型',topic:['基础加减','基础乘除','两边都有未知数','小数','分数','括号','分数综合'],intro:'不借助天平，独立解方程。',question:'解下列方程。',answer:'输入解',check:'核对答案',next:'下一题',reveal:'查看解答',invalid:'请输入整数、小数或分母不为零的分数。',correct:'答对了！',incorrect:'请检查方程，再试一次。',shown:'已显示解答。',result:'练习结果',total:'已答题数',right:'答对题数',accuracy:'正确率',combo:'连对',best:'最高连对',none:'尚未作答',save:'保存成绩 PNG',clear:'重置本次练习',confirm:'确定重置本次练习成绩吗？',lifetime:'本机累计',privacy:'成绩保存在本设备上。不会发送个人信息，也不使用机器学习。',steps:['去括号。','两边同时乘以同一个非零数，去分母或化去小数。','两边同时减去右边含未知数的项。','两边同时减去左边的常数项。','两边同时除以 x 的系数。'],verify:'代入原方程检验。',saveError:'图片保存失败。',inputHelp:'例如 −3、1/2、0.5。等值分数也可以。',skip:'查看解答计为答错。',learnModes:'选择学习方式'},ja:{
 learn:'学習',practice:'ランダム演習',simple:'SIMPLE',fun:'FUN',unit:'１次方程式',select:'出題範囲',all:'全範囲',topic:['基本（加減）','基本（乗除・分数解）','両辺に文字','小数','分数','かっこのある式','分数の応用'],
 intro:'てんびんで学んだ解き方を、式だけで練習しよう。',question:'次の方程式を解きなさい。',answer:'解を入力',check:'答え合わせ',next:'次の問題',reveal:'解答・解説を見る',invalid:'整数・小数・分数で入力してください。分母を0にすることはできません。',
 correct:'正解！',incorrect:'不正解。解き方を確認しよう。',shown:'解答を表示しました。',result:'今回の演習結果',total:'解答数',right:'正解数',accuracy:'正答率',combo:'コンボ',best:'最高コンボ',none:'未演習',save:'結果を画像保存',clear:'今回の結果をリセット',confirm:'今回の演習結果をリセットしますか？',lifetime:'この端末の累計',privacy:'学習結果はこの端末内に保存します。個人情報の送信や機械学習は行いません。',steps:['分配法則でかっこを外す。','両辺に同じ数をかけ、整数の式にする。','両辺から右辺の文字の項を引く（負の項なら足す）。','両辺から左辺の定数項を引く（負の項なら足す）。','両辺を文字の係数で割る。'],verify:'最初の式に代入して確かめよう。',saveError:'画像を保存できませんでした。',inputHelp:'例：−3、1/2、0.5。分数は約分前でも判定します。',skip:'解答表示は不正解として集計します。',learnModes:'学習方法を選択'},
 en:{learn:'Learn',practice:'Random practice',simple:'SIMPLE',fun:'FUN',unit:'Linear equations',select:'Topic',all:'All topics',topic:['Basic (addition/subtraction)','Basic (multiplication/division)','Variables on both sides','Decimals','Fractions','Brackets','Fraction expressions'],intro:'Practise solving equations without the balance.',question:'Solve the following equation.',answer:'Enter the solution',check:'Check answer',next:'Next question',reveal:'Show solution',invalid:'Enter an integer, decimal or fraction with a nonzero denominator.',correct:'Correct!',incorrect:'Check the equation and try again.',shown:'Solution revealed.',result:'Practice results',total:'Answered',right:'Correct',accuracy:'Accuracy',combo:'Combo',best:'Best combo',none:'Not attempted',save:'Save results PNG',clear:'Reset this session',confirm:'Reset these session results?',lifetime:'Device totals',privacy:'Learning results are stored on this device. No personal information is transmitted; no machine learning is used.',steps:['Expand the brackets.','Multiply both sides by the same number to clear fractions or decimals.','Subtract the variable term on the right from both sides (add its opposite if negative).','Subtract the constant on the left from both sides (add its opposite if negative).','Divide both sides by the coefficient of x.'],verify:'Check by substitution into the original equation.',saveError:'Could not save the image.',inputHelp:'Examples: −3, 1/2, 0.5. Equivalent fractions are accepted.',skip:'Revealing a solution counts as incorrect.',learnModes:'Choose a learning method'}
};
const lang=()=>document.documentElement.lang==='zh-CN'?'zh':document.documentElement.lang==='en'?'en':'ja', w=()=>labels[lang()];
const empty=()=>Array.from({length:7},()=>({n:0,c:0}));
const storage='balance-rescue-practice-v2';
let cumulative=empty(),session=empty(),combo=0,best=0,filter=-1,question=null,answered=false,outcome='',bag=[],lastKey='';
let practice=ManatyPracticeV1.createSession(),practiceId=0,legacyChecked=false;
const elapsed=ManatyPracticeV1.createVisibleTimer(()=>performance.now(),ms=>practice.addVisibleTime(ms),false);
const updateTimer=()=>elapsed.setRunning(active&&!document.hidden&&!practice.snapshot().closed);
document.addEventListener('visibilitychange',updateTimer);
try{const data=JSON.parse(balanceSession.storage.getItem(storage));if(Array.isArray(data)&&[6,7].includes(data.length)&&data.every(v=>Number.isSafeInteger(v.n)&&Number.isSafeInteger(v.c)&&v.n>=v.c&&v.c>=0))cumulative=data.concat(empty().slice(data.length));}catch{}
function persist(){try{balanceSession.storage.setItem(storage,JSON.stringify(cumulative));}catch{}}
const bank=[],displayKeys=new Set();
function add(t,a,b,c,d,s=1,style='fraction',group=null){
 if(a===c)return;
 const solution=rational(d-b,a-c);
 const display=group?group.text:eq(a,b,c,d,s,style);
 if(displayKeys.has(display))return;
 displayKeys.add(display);bank.push({t,a,b,c,d,s,style,group,display,solution,key:t+':'+display});
}
for(let i=0;i<12;i++){
 const v=[-5,-4,-3,-2,-1,1,2,3,4,5,6,7][i],b=[3,-2,5,-4,7,-6,2,-3,4,-5,8,-7][i];
 add(0,1,b,0,v+b);
 const a=[2,3,-2,4,-3,5,-4,6,3,-5,2,-6][i],p=[5,-7,3,9,-5,7,11,-5,8,13,-3,7][i];
 add(1,a,0,0,p);
 add(1,a,b,0,p+b);
 const c=[1,-1,2,-2,1,2,-1,3,-2,1,3,-3][i];
 add(2,a,b,c,b+(a-c)*v);
 add(2,a,-b,c,p-b);
 add(3,a,b,c,b+(a-c)*v,10,'decimal');
 add(4,a,b,c,p+b,[2,3,4,6][i%4]);
 const k=[2,-2,3,-3,4,-4][i%6],inside=b,outer=i%3===0?1:0;
 const gA=k,gB=k*inside+outer,rhs=gB+k*v;
 const groupText=String(k)+'(x'+(inside<0?' - ':' + ')+abs(inside)+')'+(outer?' + '+outer:'')+' = '+rhs;
 add(5,gA,gB,0,rhs,1,'fraction',{text:groupText});
 add(5,gA,gB,c,gB+(gA-c)*v,1,'fraction',{text:String(k)+'(x'+(inside<0?' - ':' + ')+abs(inside)+')'+(outer?' + '+outer:'')+' = '+term(c,gB+(gA-c)*v)});
}
// Deterministic curated templates: vary structure, sign and position,
// not just the right-hand constant. Each topic has 144 distinct questions.
let seed=20261209;
function rnd(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);}
const pick=list=>list[rnd(list.length)];
const signed=max=>pick([-1,1])*(1+rnd(max));
function bracket(k,h,b){
 return String(k)+'('+term(h,b)+')';
}
function appendTerm(expr,n,variable=false){
 if(!n)return expr;
 return expr+(n<0?' - ':' + ')+(variable?term(abs(n),0):abs(n));
}
for(let t=0;t<6;t++){
 let guard=0;
 while(bank.filter(q=>q.t===t).length<144&&guard++<12000){
  const a=pick([-7,-6,-5,-4,-3,-2,2,3,4,5,6,7]),b=signed(12),v=signed(12),other=pick([-6,-5,-4,-3,-2,-1,1,2,3,4,5,6]);
  const fractional=rnd(4)===0,p=fractional?signed(19):a*v;
  if(t===0){
   const style=rnd(4);
   if(style===0)add(t,1,b,0,v+b);
   else if(style===1)add(t,-1,b,0,b-v);
   else if(style===2)add(t,0,v+b,1,b);
   else add(t,0,b-v,-1,b);
  }else if(t===1){
   const constant=rnd(3)===0?0:b;
   if(rnd(3)===0)add(t,0,p+constant,a,constant);
   else add(t,a,constant,0,p+constant);
  }else if(t===2){
   if(a===other)continue;
   const left=rnd(4)===0?0:b,delta=fractional?signed(23):(a-other)*v;
   add(t,a,left,other,left+delta);
  }else if(t===3||t===4){
   const scale=t===3?pick([10,10,100]):pick([2,3,4,5,6,8,12]);
   const right=rnd(3)===0?other:0,left=rnd(4)===0?0:b;
   if(a===right)continue;
   const d=left+(fractional?signed(19):(a-right)*v);
   if([a,left,right,d].every(n=>n%scale===0))continue;
   if(rnd(4)===0&&right===0)add(t,right,d,a,left,scale,t===3?'decimal':'fraction');
   else add(t,a,left,right,d,scale,t===3?'decimal':'fraction');
  }else{
   const k=pick([-4,-3,-2,2,3,4]),h=pick([-2,-1,1,2,3]),inside=signed(5);
   const outerX=rnd(3)===0?signed(4):0,outerN=rnd(2)?signed(7):0;
   const A=k*h+outerX,B=k*inside+outerN,C=rnd(3)===0?0:other;
   if(A===C)continue;
   const D=B+(fractional?signed(21):(A-C)*v);
   if(abs(D)>75)continue;
   let expression=appendTerm(appendTerm(bracket(k,h,inside),outerX,true),outerN);
   if(rnd(3)===0)add(t,C,D,A,B,1,'fraction',{text:term(C,D)+' = '+expression});
   else add(t,A,B,C,D,1,'fraction',{text:expression+' = '+term(C,D)});
  }
 }
}
// Fraction expression bank: term = [external sign, numerator x coefficient, numerator constant, positive denominator].
const lcm=(a,b)=>a/gcd(a,b)*b;
function fractionSide(terms,mode,L=1,wrong=-1){
 return terms.map(([sign,a,b,d],i)=>{
  const k=L/d,negative=sign<0,lead=i?(negative?' - ':' + '):(negative?'-':'');
  if(mode==='display')return lead+(d===1?term(a,b):'('+term(a,b)+')/'+d);
  if(mode==='clear'){
   const body=term(a,b),group=Boolean(a&&b)||a<0||b<0;
   if(i===wrong){
    const bad=term(sign*k*a,b);
    return i?(bad.startsWith('-')?' - '+bad.slice(1):' + '+bad):bad;
   }
   if(d===1&&!a){const n=sign*L*b;return i?(n<0?' - ':' + ')+abs(n):String(n);}
   return lead+(group?(k===1?'':k)+'('+body+')':term(k*a,k*b));
  }
  return '';
 }).join('');
}
function fractionCoeffs(terms,L){return terms.reduce(([a,b],[sign,x,y,d])=>[a+sign*L/d*x,b+sign*L/d*y],[0,0]);}
function advancedQuestion(left,right,level){
 const L=[...left,...right].reduce((v,t)=>lcm(v,t[3]),1);
 const [a,b]=fractionCoeffs(left,L),[c,d]=fractionCoeffs(right,L);
 if(a===c)return;
 const join=(mode)=>fractionSide(left,mode,L)+' = '+fractionSide(right,mode,L);
 const cleared=join('clear'),expanded=eq(a,b,c,d);
 let target=left.findIndex(([sign,x,y,den])=>x&&y&&(sign<0||L/den>1));
 let side=left,other=right,isLeft=true;
 if(target<0){target=right.findIndex(([sign,x,y,den])=>x&&y&&(sign<0||L/den>1));side=right;other=left;isLeft=false;}
 const badSide=target<0?null:fractionSide(side,'clear',L,target);
 const missing=badSide===null?null:isLeft?badSide+' = '+fractionSide(other,'clear',L):fractionSide(other,'clear',L)+' = '+badSide;
 const wrongClear=[missing,eq(a,b,c,d+(d===0?1:-d)),eq(a,b+1,c,d)].filter(v=>v&&v!==cleared&&v!==expanded);
 // Change one constant or variable coefficient only: these are not equivalent expansions.
 const wrongExpand=[];
 for(const [terms,leftSide] of [[left,true],[right,false]]){
  for(const [sign,x,y,den] of terms){
   if(!x||!y)continue;
   const delta=2*sign*L/den*y;
   wrongExpand.push(leftSide?eq(a,b-delta,c,d):eq(a,b,c,d-delta));
   if(L/den!==1)wrongExpand.push(leftSide?eq(a,b-sign*(L/den-1)*y,c,d):eq(a,b,c,d-sign*(L/den-1)*y));
  }
 }
 wrongExpand.push(eq(a,b+1,c,d),eq(a+1,b,c,d));
 add(6,a,b,c,d,L,'fraction',{text:join('display'),advanced:{level,L,cleared,expanded,wrongClear:[...new Set(wrongClear)],wrongExpand:[...new Set(wrongExpand)].filter(v=>v!==expanded).slice(0,3),left,right}});
}
for(let level=1;level<=5;level++){
 let guard=0;
 while(bank.filter(q=>q.group?.advanced?.level===level).length<30&&guard++<3000){
  const p=pick([2,3,4,5,6]),q=pick([2,3,4,5,6].filter(x=>x!==p));
  const A=()=>pick([1,2,3,4,-1,-2,-3]),B=()=>signed(7);
  const f=(d,sign=1)=>[sign,A(),B(),d],constant=()=>[1,0,signed(8),1];
  if(level===1)advancedQuestion([f(p)],[constant()],level);
  else if(level===2)advancedQuestion([f(p),f(q)],[constant()],level);
  else if(level===3)advancedQuestion([f(p),f(q,-1)],[constant()],level);
  else if(level===4)advancedQuestion([f(p)],[f(q)],level);
  else advancedQuestion([[1,0,signed(7),1],f(p,-1)],[f(q)],level);
 }
}
const recentStorage='balance-lab-practice-recent-v2';
let recent=[];
try{const data=JSON.parse(balanceSession.storage.getItem(recentStorage));if(Array.isArray(data))recent=data.filter(x=>typeof x==='string').slice(-96);}catch{}
function remember(q){
 recent=recent.filter(k=>k!==q.key).concat(q.key).slice(-96);
 try{balanceSession.storage.setItem(recentStorage,JSON.stringify(recent));}catch{}
}
function shuffle(list){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function refill(){
 const pool=bank.filter(q=>(filter<0||q.t===filter)&&!(filter===6&&advancedLevel&&q.group?.advanced?.level!==advancedLevel)),seen=new Set(recent);
 // Pop unused/recently unseen items first; preserve no repeats in a cycle.
 bag=shuffle(pool.filter(q=>seen.has(q.key))).concat(shuffle(pool.filter(q=>!seen.has(q.key))));
 if(bag.length>1&&bag.at(-1).key===lastKey)[bag[0],bag[bag.length-1]]=[bag.at(-1),bag[0]];
}
function next(){
 if(!bag.length)refill();
 // In mixed mode, avoid a run of identical topics where possible. Within a
 // topic, prefer different coefficient/sign patterns when available.
 const previous=question;
 if(previous&&bag.length>1){
  const recentSet=new Set(recent);
  const tail=bag.at(-1),fresh=!recentSet.has(tail.key);
  const shape=q=>[q.a===0,q.b===0,q.c===0,Math.sign(q.a),Math.sign(q.b),Math.sign(q.c),Boolean(q.group),q.group?.text.startsWith('(')].join(',');
  const index=bag.findLastIndex(q=>(!fresh||!recentSet.has(q.key))&&q.key!==lastKey&&(filter<0?q.t!==previous.t:shape(q)!==shape(previous)));
  if(index>=0)[bag[index],bag[bag.length-1]]=[bag[bag.length-1],bag[index]];
 }
 elapsed.checkpoint();
 question=bag.pop();guidedStep=0;guidedWrong=false;guidedMessage='';guidedOptions=[];practice.begin(String(++practiceId),question.t);legacyChecked=false;lastKey=question.key;remember(question);answered=false;outcome='';input.value='';answerPart=0;renderQuestion();
}
function solutions(q){
 const {a,b,c,d,s,group}=q, steps=[];
 if(group?.advanced){steps.push([1,group.advanced.cleared,'('+fractionSide(group.advanced.left,'display')+') × '+s+' = ('+fractionSide(group.advanced.right,'display')+') × '+s]);steps.push([0,group.advanced.expanded]);}
 else {
 if(group)steps.push([0,eq(a,b,c,d,s)]);
 if(s!==1)steps.push([1,eq(a,b,c,d),'('+term(a,b,s,q.style)+') × '+s+' = ('+term(c,d,s,q.style)+') × '+s]);
 }
 if(c){const suffix=(c>0?' - ':' + ')+term(abs(c),0);steps.push([2,eq(a-c,b,0,d),term(a,b)+suffix+' = '+term(c,d)+suffix]);}
 if(b){const suffix=(b>0?' - ':' + ')+abs(b);steps.push([3,eq(a-c,0,0,d-b),term(a-c,b)+suffix+' = '+d+suffix]);}
 const k=a-c;
 if(k!==1){const divisor=k<0?'('+k+')':String(k);steps.push([4,'x = '+fmt(...q.solution),term(k,0)+' ÷ '+divisor+' = '+(d-b)+' ÷ '+divisor]);}
 if(!steps.length)steps.push([4,'x = '+fmt(...q.solution)]);
 return steps;
}
const nav=el('div',undefined,'br2-nav');nav.setAttribute('role','group');
const learnBtn=el('button'),practiceBtn=el('button'),themeBtn=el('button');
for(const btn of [learnBtn,practiceBtn,themeBtn])btn.type='button';
nav.append(learnBtn,practiceBtn);document.querySelector('.intro').after(nav);
const makeSettingsGroup=(id)=>{const group=el('div',undefined,'settings-group'),label=el('span'),options=el('div',undefined,'settings-options');group.id=id;group.setAttribute('role','group');label.id=id+'Label';group.setAttribute('aria-labelledby',label.id);group.append(label,options);$('teacherMenu').before(group);return {label,options};};
const toneGroup=makeSettingsGroup('toneGroup'),effectsGroup=makeSettingsGroup('effectsGroup');
const simpleBtn=el('button','SIMPLE'),lightBtn=el('button');simpleBtn.type=lightBtn.type='button';
themeBtn.classList.add('bl-theme');themeBtn.id='bl-fun';simpleBtn.id='bl-simple';lightBtn.id='bl-light';
effectsGroup.options.append(simpleBtn,themeBtn);
const panel=el('section',undefined,'br2-panel');panel.hidden=true;document.querySelector('.play-layout').after(panel);
const header=el('div',undefined,'br2-header'),selectLabel=el('label'),select=el('select');select.id='br2-topic';selectLabel.htmlFor=select.id;header.append(selectLabel,select);
const intro=el('p',undefined,'br2-intro-note'),layout=el('div',undefined,'br2-layout'),work=el('section',undefined,'panel br2-work'),inputPanel=el('section',undefined,'panel br2-input-panel'),stats=el('details',undefined,'panel br2-stats');
const topic=el('p',undefined,'br2-topic'),prompt=el('p'),display=el('div',undefined,'br2-equation');display.setAttribute('aria-live','polite');
const form=el('form',undefined,'br2-form'),answerLabel=el('label'),input=el('input');input.id='br2-answer';input.type='text';input.autocomplete='off';input.maxLength=32;input.inputMode='none';input.readOnly=true;input.spellcheck=false;answerLabel.htmlFor=input.id;
const inputRow=el('div',undefined,'br2-input-row');const answerPreview=el('div',undefined,'br2-answer-preview');answerPreview.setAttribute('aria-label',(document.documentElement.lang==='zh-CN'?'答案预览':'Answer preview'));inputRow.append(formula('x ='),input,answerPreview);const help=el('p',undefined,'br2-muted');input.setAttribute('aria-describedby','br2-input-help');help.id='br2-input-help';
const keypad=el('div',undefined,'br2-keypad');keypad.setAttribute('aria-label','画面入力');
let answerPart=0, guidedStep=0, guidedWrong=false, guidedMessage='', guidedOptions=[], guideEnabled=true, advancedLevel=0;
function updateAnswerPreview(){
 const raw=input.value;const parts=raw.split('/');
 answerPreview.replaceChildren();
 inputRow.dataset.fraction=String(parts.length===2);
 keypad.querySelector('[data-key="/"]').setAttribute('aria-pressed',String(parts.length===2));
 keypad.querySelector('[data-key="."]').disabled=answered||parts.length===2;
 if(parts.length===2){
  answerPreview.replaceChildren(makeFractionInput(raw,answerPart,answered,lang(),part=>{answerPart=part;updateAnswerPreview();}));
  help.textContent=lang()==='ja'?(answerPart===0?'分子を入力。分数ボタンまたは分母の枠で移動。':'分母を入力。分数ボタンまたは分子の枠で移動。'):(answerPart===0?(document.documentElement.lang==='zh-CN'?'输入分子，点击分数键或分母框切换。':'Enter numerator. Tap Fraction or denominator to move.'):(document.documentElement.lang==='zh-CN'?'输入分母，点击分数键或分子框切换。':'Enter denominator. Tap Fraction or numerator to move.'));
 }else{help.textContent=w().inputHelp;const math=m('math'),row=m('mrow');if(raw.startsWith('-'))row.append(m('mo','−'));const digits=raw.replace(/^-/,'');row.append(m('mn',digits||'□'));math.append(row);answerPreview.replaceChildren(math);}
}
function keyTap(key){
 if(answered)return;
 if(key==='決定'){submit();return;}
 const result=editFractionInput(input.value,answerPart,key,32);
 input.value=result.raw;answerPart=result.part;updateAnswerPreview();
}
for(const key of ['7','8','9','⌫','4','5','6','−','1','2','3','/','0','.','C','決定']){
 const btn=el('button',key==='/'?'分数':key);btn.type='button';btn.dataset.key=key;if(key==='決定')btn.className='primary';keypad.append(btn);
 btn.onclick=()=>keyTap(key);
}
const actions=el('div',undefined,'br2-actions'),check=el('button',undefined,'primary'),reveal=el('button'),nextBtn=el('button',undefined,'primary'),viewResults=el('button');
check.type='submit';reveal.type=nextBtn.type=viewResults.type='button';actions.append(check,reveal,nextBtn,viewResults);
const feedback=el('p',undefined,'br2-feedback');feedback.setAttribute('role','status');const explanation=el('div',undefined,'br2-explain');explanation.hidden=true;
const advancedControls=el('div',undefined,'br2-advanced-controls'),levelSelect=el('select'),levelLabel=el('label'),guideLabel=el('label'),guideCheck=el('input');
levelSelect.id='br2-advanced-level';levelLabel.htmlFor=levelSelect.id;guideCheck.type='checkbox';guideCheck.checked=true;guideLabel.append(guideCheck,document.createTextNode(''));
advancedControls.append(levelLabel,levelSelect,guideLabel);
const guide=el('section',undefined,'br2-advanced-guide');guide.setAttribute('aria-label',(document.documentElement.lang==='zh-CN'?'分数变形':'Fraction transformation'));
form.append(guide,answerLabel,inputRow,keypad,feedback,actions,help,explanation);
const guideStyle=el('style');guideStyle.textContent='.br2-advanced-controls [hidden],.br2-header [hidden]{display:none!important}.br2-advanced-controls{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:8px 0}.br2-advanced-controls[hidden],.br2-advanced-guide[hidden],.br2-form [hidden]{display:none!important}.br2-advanced-controls select{max-width:100%}.br2-advanced-controls label{display:flex;align-items:center;gap:6px}.br2-advanced-guide{display:grid;gap:8px;min-width:0}.br2-advanced-guide button{width:100%;min-height:48px;white-space:normal;overflow-wrap:anywhere}.br2-advanced-guide math{font-family:var(--math-display);font-size:clamp(1rem,2.1vw,1.35rem)}.br2-advanced-guide .br2-guide-history{display:grid;gap:6px;padding:8px;border:1px solid var(--line);border-radius:8px;text-align:center}.br2-advanced-guide .br2-guide-error{font-weight:700;color:#a32228}.br2-advanced-guide .br2-guide-history math{max-width:100%}';document.head.append(guideStyle);
levelSelect.onchange=()=>{advancedLevel=Number(levelSelect.value);bag=[];next();};
guideCheck.onchange=()=>{guideEnabled=guideCheck.checked;guidedOptions=[];renderQuestion();};
function guideFeedback(step){const ja=lang()==='ja';return ja?['すべての分母で割り切れる最小の数を選ぼう。','分子全体をひとまとまりに。整数の項にも同じ数をかけよう。','かっこの前の符号・係数は中のすべての項にかかるよ。'][step]:[(document.documentElement.lang==='zh-CN'?'求最小公倍数。':'Find the least common multiple.'),(document.documentElement.lang==='zh-CN'?'把分子作为整体，每一项都要乘。':'Keep the whole numerator together and multiply every term.'),(document.documentElement.lang==='zh-CN'?'把带符号的系数分配给每一项。':'Distribute the signed coefficient to every term.')][step];}
function renderAdvanced(){
 const ja=lang()==='ja',g=question.group?.advanced,closed=practice.snapshot().closed,enabled=Boolean(g&&guideEnabled&&!answered&&!closed),blocking=enabled&&guidedStep<3;
 advancedControls.hidden=filter!==6&&!g;levelSelect.hidden=levelLabel.hidden=filter!==6;guideCheck.disabled=answered||closed||guidedStep>0||guidedWrong;levelSelect.disabled=closed;
 guide.hidden=!enabled;guide.replaceChildren();answerLabel.hidden=inputRow.hidden=keypad.hidden=help.hidden=blocking;
 if(!enabled)return;
 const history=el('div',undefined,'br2-guide-history');
 if(guidedStep>0)history.append(el('p',(ja?'両辺に × ':(document.documentElement.lang==='zh-CN'?'两边同时乘以 ':'Multiply both sides by '))+g.L));
 if(guidedStep>1)history.append(formula(g.cleared));
 if(guidedStep>2)history.append(formula(g.expanded));
 if(guidedStep>0)guide.append(history);
 if(!blocking)return;
 const prompts=lang()==='zh'?['① 去分母：两边要同时乘以哪个最小正整数？','② 选择去分母后的方程，注意把分子作为整体。','③ 去括号：注意符号和分配律。']:ja?['① 分母を払う：両辺にかける最小の正の整数は？','② 分母を払った式：分子全体をかっこでまとめよう。','③ かっこを外す：符号と分配法則に注意！']:['1. Choose the smallest positive integer to multiply both sides by.','2. Choose the equation after clearing denominators, keeping numerators grouped.','3. Expand the brackets. Check signs and distribution.'];
 guide.append(el('p',prompts[guidedStep]));
 const right=guidedStep===0?String(g.L):guidedStep===1?g.cleared:g.expanded;
 if(!guidedOptions.length){
  const wrong=guidedStep===0?[g.L-1,g.L+1,1].filter(n=>n>0&&n!==g.L).map(String):guidedStep===1?g.wrongClear:g.wrongExpand;
  guidedOptions=shuffle([...new Set([right,...wrong])]);
 }
 for(const value of guidedOptions){
  const btn=el('button');btn.type='button';btn.append(formula(value));btn.dataset.guideValue=value;
  btn.onclick=()=>{
   if(value!==right){
    guidedWrong=true;practice.answer(String(practiceId),false);
    guidedMessage=String(guidedStep);
   }else{guidedStep++;guidedMessage='';guidedOptions=[];}
   renderQuestion();
  };
  guide.append(btn);
 }
 if(guidedMessage)guide.append(el('p',guideFeedback(Number(guidedMessage)),'br2-guide-error'));
}inputPanel.append(form);
const statsTitle=el('summary'),metrics=el('div',undefined,'br2-metrics'),table=el('table',undefined,'br2-table'),totalInfo=el('p',undefined,'br2-muted'),save=el('button'),clear=el('button'),privacy=el('p',undefined,'br2-muted'),skip=el('p',undefined,'br2-muted');
const finish=el('button'),again=el('button'),practiceResults=el('dl',undefined,'br2-muted');
finish.type=again.type='button';again.hidden=true;
actions.append(finish,again);
const kicker=el('div','RANDOM PRACTICE','br2-kicker');const statsActions=el('div',undefined,'br2-stats-actions');const statsBody=el('div',undefined,'br2-stats-body');
statsTitle.tabIndex=0;viewResults.onclick=()=>{stats.open=true;statsTitle.focus({preventScroll:true});stats.scrollIntoView({block:'nearest',behavior:'instant'});};save.type=clear.type='button';statsActions.append(save,clear);statsBody.append(practiceResults,table,totalInfo,statsActions,privacy,skip);stats.append(statsTitle,statsBody);const practiceHead=el('div',undefined,'br2-practice-head'),practiceBoard=el('div',undefined,'br2-practice-board'),questionNumber=el('div',undefined,'br2-question-number'),boardTop=el('div',undefined,'br2-board-top');prompt.className='br2-question-prompt';boardTop.append(topic,questionNumber);const practiceTitle=el('h2',undefined,'br2-practice-title'),topline=el('div',undefined,'br2-practice-topline');topline.append(practiceTitle,kicker);practiceHead.append(topline,header,metrics,advancedControls);practiceBoard.append(boardTop,prompt,display,intro);work.append(practiceBoard,explanation);layout.append(work,inputPanel,stats);panel.append(practiceHead,layout);
function pct(n,c){return n?Math.round(c/n*100)+'%':w().none;}
function sum(list){return list.reduce((a,v)=>({n:a.n+v.n,c:a.c+v.c}),{n:0,c:0});}
function renderStats(){
 const t=w(),all=sum(cumulative),v=practice.snapshot(),ja=lang()==='ja';
 metrics.replaceChildren();practiceResults.replaceChildren();
 const rate=n=>n===null?'—':Math.round(n*100)+'%';
 const detail=[
  [ja?'最終正答率':(document.documentElement.lang==='zh-CN'?'最终正确率':'Final accuracy'),rate(v.rate)],[ja?'自力正答率':(document.documentElement.lang==='zh-CN'?'独立答对率':'Independent accuracy'),rate(v.selfRate)],
  [ja?'正答数 / 演習問題数':(document.documentElement.lang==='zh-CN'?'答对题数 / 总题数':'Correct / Questions'),(v.selfCorrect+v.hintCorrect+v.retryCorrect)+' / '+v.problems],
  [ja?'自力 / ヒント / 再挑戦':(document.documentElement.lang==='zh-CN'?'独立 / 提示 / 重试':'Independent / Assisted / Retry'),[v.selfCorrect,v.hintCorrect,v.retryCorrect].join(' / ')],
  [ja?'誤答経験 / 解答閲覧':(document.documentElement.lang==='zh-CN'?'曾答错 / 查看解答':'With error / Solution viewed'),v.incorrect+' / '+v.answersViewed],
  [ja?'スキップ / 未完了':(document.documentElement.lang==='zh-CN'?'跳过 / 未完成':'Skipped / Unfinished'),v.skipped+' / '+v.unfinished],
  [ja?'演習時間':(document.documentElement.lang==='zh-CN'?'练习时间':'Practice time'),Math.round(v.elapsedMs/1000)+(ja?' 秒':' s')]];
 for(const [name,value] of detail){const row=el('div');row.append(el('dt',name),el('dd',value));practiceResults.append(row);}
 for(const [i,[label,value]] of [[t.combo,v.combo],[t.best,v.bestCombo],[t.right+' / '+t.total,(v.selfCorrect+v.hintCorrect+v.retryCorrect)+' / '+v.problems],[ja?'最終正答率':(document.documentElement.lang==='zh-CN'?'最终正确率':'Final accuracy'),rate(v.rate)]].entries()){const box=el('div');box.dataset.metric=['combo','best','score','accuracy'][i];box.dataset.hot=String(i===0&&combo>=3);box.append(el('span',label),el('strong',String(value)));metrics.append(box);}
 const head=el('thead'),hr=el('tr');for(const label of [t.select,t.right+'/'+t.total,t.accuracy])hr.append(el('th',label));head.append(hr);
 const tbody=el('tbody');session.forEach((v,i)=>{const tr=el('tr');tr.append(el('th',t.topic[i]),el('td',v.n?v.c+'/'+v.n:'—'),el('td',pct(v.n,v.c)));tbody.append(tr);});table.replaceChildren(head,tbody);
 totalInfo.textContent=(ja?'旧ルールの初回集計・':(document.documentElement.lang==='zh-CN'?'旧版首次作答统计 · ':'Legacy first-attempt results · '))+t.lifetime+'：'+all.c+'/'+all.n+' · '+pct(all.n,all.c);
}
function renderQuestion(){
 if(!question)return;
 topic.textContent=w().topic[question.t];questionNumber.textContent=(lang()==='ja'?'問題 ':(lang()==='zh'?'题目 ':'QUESTION '))+String(practice.snapshot().problems);display.replaceChildren(formula(question.display));const closed=practice.snapshot().closed;input.disabled=answered||closed;keypad.querySelectorAll('button').forEach(b=>b.disabled=answered||closed);
 updateAnswerPreview();check.hidden=true;reveal.hidden=answered||closed;nextBtn.hidden=!answered||closed;explanation.hidden=!answered;finish.hidden=closed;again.hidden=!closed;select.disabled=closed;feedback.textContent=outcome?w()[outcome]:'';
 feedback.dataset.outcome=outcome;
 inputRow.dataset.outcome=outcome;inputRow.classList.toggle('answered',answered);
 if(answered){explanation.replaceChildren();for(const [i,expr,operation] of solutions(question)){const item=el('div',undefined,'br2-step');item.append(el('p',w().steps[i]));if(operation)item.append(stepFormula(operation));item.append(stepFormula(expr));explanation.append(item);}const [n,d]=question.solution;const left=fmt(question.a*n+question.b*d,question.s*d),right=fmt(question.c*n+question.d*d,question.s*d);explanation.append(el('p',w().verify),stepFormula(left+' = '+right));}
 else explanation.replaceChildren();
 renderAdvanced();renderStats();
}
function submit(show=false){
 if(answered||practice.snapshot().closed)return;
 if(!show&&question.group?.advanced&&guideEnabled&&guidedStep<3)return;
 elapsed.checkpoint();
 const ans=show?null:parse(input.value);if(!show&&!ans){feedback.textContent=w().invalid;feedback.dataset.outcome='invalid';input.focus();return;}
 const ok=!show&&ans[0]===question.solution[0]&&ans[1]===question.solution[1];
 if(show)practice.reveal(String(practiceId));else practice.answer(String(practiceId),ok);
 answered=show||ok;outcome=show?'shown':ok?'correct':'incorrect';
 if(!legacyChecked){
  legacyChecked=true;
  for(const record of [session,cumulative]){record[question.t].n++;if(ok&&!guidedWrong)record[question.t].c++;}
  combo=ok&&!guidedWrong?combo+1:0;best=Math.max(best,combo);persist();
 }
 renderQuestion();
 if(answered)nextBtn.focus();
 else input.focus({preventScroll:true});
}
form.onsubmit=e=>{e.preventDefault();submit();};
input.addEventListener('keydown',e=>{const map={Backspace:'⌫',Delete:'C',Enter:'決定','-':'−'};const k=map[e.key]||e.key;if(/^[0-9./]$/.test(k)||Object.values(map).includes(k)){e.preventDefault();keyTap(k);}});reveal.onclick=()=>submit(true);nextBtn.onclick=()=>{next();input.focus({preventScroll:true});};
select.onchange=()=>{filter=Number(select.value);advancedLevel=0;levelSelect.value='0';bag=[];next();};
function restartPractice(){
 elapsed.setRunning(false);practice.end();
 practice=ManatyPracticeV1.createSession();session=empty();combo=best=0;
 stats.open=false;next();updateTimer();
}
clear.onclick=()=>{if(confirm(w().confirm))restartPractice();};
finish.onclick=()=>{elapsed.setRunning(false);practice.end();renderQuestion();viewResults.click();};
again.onclick=restartPractice;
save.onclick=()=>{
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=950;const ctx=canvas.getContext('2d');if(!ctx){feedback.textContent=w().saveError;return;}
 ctx.fillStyle='#f6faf5';ctx.fillRect(0,0,1200,950);ctx.strokeStyle='#26705c';ctx.lineWidth=4;ctx.strokeRect(28,28,1144,894);
 ctx.fillStyle='#173a30';ctx.font='bold 36px system-ui,sans-serif';ctx.fillText('MANATY LAB | '+(lang()==='ja'?'BALANCE LAB':'BALANCE LAB'),60,95,1080);
 ctx.font='28px system-ui,sans-serif';const t=w(),s=sum(session);ctx.fillText(t.result+'   '+new Date().toLocaleString(lang()==='zh'?'zh-CN':lang(),{timeZone:'Asia/Tokyo'}),60,155,1080);ctx.fillText((lang()==='ja'?'初回集計：':lang()==='zh'?'首次作答统计：':'First-attempt results: ')+t.right+'/'+t.total+' '+s.c+'/'+s.n+'     '+t.accuracy+' '+pct(s.n,s.c)+'     '+t.best+' '+best,60,225,1080);
 session.forEach((v,i)=>{ctx.fillText(t.topic[i],60,310+i*78,680);ctx.fillText(v.n?v.c+'/'+v.n+'   '+pct(v.n,v.c):t.none,760,310+i*78,365);});ctx.font='22px system-ui,sans-serif';ctx.fillText(t.privacy,60,865,1080);
 canvas.toBlob(blob=>{if(!blob){feedback.textContent=t.saveError;return;}const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='balance-lab-practice-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);},'image/png');
};
let active=false,theme='simple',appearance='light';
const appearanceKey='balance-rescue-appearance-v1';
try{if(balanceSession.storage.getItem('balance-rescue-theme-v2')==='fun')theme='fun';}catch{}
try{if(balanceSession.storage.getItem(appearanceKey)==='dark')appearance='dark';}catch{}
const appearanceBtn=el('button');appearanceBtn.type='button';appearanceBtn.id='bl-appearance';
toneGroup.options.append(lightBtn,appearanceBtn);
function updateTheme(){
 document.body.dataset.br2Theme=theme;
 document.documentElement.dataset.appearance=appearance;
 const ja=lang()==='ja',zh=document.documentElement.lang==='zh-CN';
 toneGroup.label.textContent=ja?'外観':zh?'外观':'Appearance';
 effectsGroup.label.textContent=ja?'演出':zh?'反馈':'Effects';
 for(const [btn,value,label,pressed] of [[simpleBtn,'simple','SIMPLE',theme==='simple'],[themeBtn,'fun','FUN',theme==='fun'],[lightBtn,'light',ja?'ライト':zh?'浅色':'Light',appearance==='light'],[appearanceBtn,'dark',ja?'ダーク':zh?'深色':'Dark',appearance==='dark']]){
  btn.textContent=label;btn.setAttribute('aria-pressed',String(pressed));
 }
}
function chooseAppearance(value){appearance=value;try{balanceSession.storage.setItem(appearanceKey,appearance);}catch{}updateTheme();}
function chooseTheme(value){theme=value;try{balanceSession.storage.setItem('balance-rescue-theme-v2',theme);}catch{}updateTheme();}
appearanceBtn.onclick=()=>chooseAppearance('dark');
lightBtn.onclick=()=>chooseAppearance('light');
themeBtn.onclick=()=>chooseTheme('fun');
simpleBtn.onclick=()=>chooseTheme('simple');
function toggle(nextMode){
 if(nextMode&&($('dropMode').disabled||$('quizMode').disabled))return;
 active=nextMode;document.body.classList.toggle('br2-practice',active);panel.hidden=!active;
 learnBtn.setAttribute('aria-pressed',String(!active));practiceBtn.setAttribute('aria-pressed',String(active));
 if(active&&!question&&!practice.snapshot().closed)next();updateTimer();document.dispatchEvent(new Event('br2modechange'));
}
learnBtn.onclick=()=>toggle(false);
practiceBtn.onclick=()=>{if(practice.snapshot().closed)restartPractice();toggle(true);};
document.querySelector('[data-ml-app-home]').addEventListener('click',()=>toggle(false));
function translate(){
 const t=w();practiceTitle.textContent=lang()==='ja'?'１次方程式・ランダム演習':(document.documentElement.lang==='zh-CN'?'一元一次方程 · 随机练习':'Linear equations · Random practice');learnBtn.textContent=t.learn;practiceBtn.textContent=t.practice;nav.setAttribute('aria-label',t.learnModes);selectLabel.textContent=t.select;
 select.replaceChildren(...[t.all,...t.topic].map((v,i)=>{const opt=el('option',v);opt.value=String(i-1);return opt;}));select.value=String(filter);
 const ja=lang()==='ja';answerPreview.setAttribute('aria-label',ja?'入力した解':lang()==='zh'?'答案预览':'Answer preview');guide.setAttribute('aria-label',ja?'分数の変形':lang()==='zh'?'分数变形':'Fraction transformation');levelLabel.textContent=ja?'レベル':(document.documentElement.lang==='zh-CN'?'难度':'Level');levelSelect.replaceChildren(...(ja?['全レベル','1 分子が式','2 分数の和','3 分数の差','4 両辺に分数','5 整数・分数の混合']:[(document.documentElement.lang==='zh-CN'?'全部难度':'All levels'),(document.documentElement.lang==='zh-CN'?'1 分子为代数式':'1 Numerator expression'),(document.documentElement.lang==='zh-CN'?'2 分数相加':'2 Sum of fractions'),(document.documentElement.lang==='zh-CN'?'3 分数相减':'3 Difference of fractions'),(document.documentElement.lang==='zh-CN'?'4 两边都有分数':'4 Fractions on both sides'),(document.documentElement.lang==='zh-CN'?'5 整数与分数混合':'5 Mixed integer and fractions')]).map((label,i)=>{const option=el('option',label);option.value=String(i);return option;}));levelSelect.value=String(advancedLevel);guideLabel.lastChild.textContent=ja?'途中式チェック':(document.documentElement.lang==='zh-CN'?'检查中间步骤':'Check intermediate steps');
 intro.textContent=t.intro;prompt.textContent=t.question;answerLabel.textContent=lang()==='ja'?'解を入力しよう':(document.documentElement.lang==='zh-CN'?'请输入解':'Enter the solution');help.textContent=t.inputHelp;check.textContent=t.check;keypad.querySelector('[data-key="/"]').textContent=lang()==='ja'?'分数':(document.documentElement.lang==='zh-CN'?'分数':'Fraction');keypad.querySelector('[data-key="決定"]').textContent=lang()==='ja'?'決定':(document.documentElement.lang==='zh-CN'?'提交':'Submit');keypad.setAttribute('aria-label',lang()==='ja'?'画面入力':(document.documentElement.lang==='zh-CN'?'屏幕键盘':'On-screen keypad'));reveal.textContent=t.reveal;nextBtn.textContent=t.next;statsTitle.textContent=t.result+(lang()==='ja'?'・分野別の正答率と画像保存':(lang()==='zh'?' · 分题型正确率和图片导出':' · Topic accuracy and image export'));viewResults.textContent=lang()==='ja'?'結果を見る':(document.documentElement.lang==='zh-CN'?'查看成绩':'View results');save.textContent=t.save;clear.textContent=t.clear;privacy.textContent=t.privacy;skip.textContent=t.skip;
 finish.textContent=lang()==='ja'?'演習を終える':(document.documentElement.lang==='zh-CN'?'结束练习':'Finish practice');again.textContent=lang()==='ja'?'もう一度練習する':(document.documentElement.lang==='zh-CN'?'再练一次':'Practice again');
 updateTheme();renderQuestion();renderStats();
}
$('language').addEventListener('click',translate);document.addEventListener('balance-language',translate);
const observer=new MutationObserver(()=>{practiceBtn.disabled=$('dropMode').disabled||$('quizMode').disabled;});
observer.observe($('dropMode'),{attributes:true,attributeFilter:['disabled']});observer.observe($('quizMode'),{attributes:true,attributeFilter:['disabled']});
toggle(false);translate();
window.BalanceRescuePractice={parse,rational,bank,solutions,fractionCoeffs};
})();
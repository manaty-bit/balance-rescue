/* Local aggregates only. A round is committed once, on Finish. */
function balanceGrowth({lang,labels,el,table,details,totalInfo,privacy,skip,legacyTotals,practiceState,retry,store,teacher}){
 const t=(ja,en,zh)=>lang()==='ja'?ja:lang()==='en'?en:zh;
 const key='balance-lab-growth-v2';
 const fresh=()=>({n:0,ms:0,best:0,history:[],needs:Array(7).fill(0)});
 let disk=fresh(),failed=false,source=null,committedRaw=null;
 try{
   const raw=source=store.getItem(key);
   if(raw){
     const d=JSON.parse(raw);
     if(!Array.isArray(d.history)||d.history.length>60||!Array.isArray(d.needs)||d.needs.length!==7||
        ![d.n,d.ms,d.best,...d.needs].every(x=>Number.isFinite(x)&&x>=0)||
        !d.history.every(a=>a&&typeof a.scope==='string'&&Number.isFinite(a.rate)&&
          Number.isFinite(a.speed)&&Number.isFinite(a.ms)&&Array.isArray(a.by)&&a.by.length===7&&a.by.every(r=>r&&Number.isFinite(r.n)&&Number.isFinite(r.first))))throw Error();
     disk=d;
   }
 }catch{failed=true;}
 const exclude=el('input'),note=el('span'),tag=el('label'),focus=el('button'),insight=el('section');
 tag.className='growth-toggle';exclude.type='checkbox';exclude.id='exclude-round';tag.append(exclude,note);
 focus.type='button';focus.id='try-weak';insight.id='growth-summary';
 table.before(insight);totalInfo.after(tag,focus);
 let pendingStudy=false;
 let lastRender,committed=false,scope=new Set(),steps={},causes={},needs,prior,improved;
 const ratio=(x,n)=>n?Math.round(x*100/n)+'%':'—';
 const speed=(x,ms)=>ms?(60000*x/ms).toFixed(1):'—';
 function reset(){
   if(committedRaw!==null)source=committedRaw;
   committedRaw=null;
   committed=false;exclude.checked=false;exclude.disabled=false;
   scope.clear();if(!pendingStudy){steps={};causes={};}pendingStudy=false;prior=disk;needs=[...disk.needs];improved=new Set();
 }
 reset();
 function step(skill,ok,cause){

   const s=steps[skill]??={n:0,c:0};s.n++;s.c+=Number(ok);
   if(!ok)causes[cause]=(causes[cause]||0)+1;
 }
 function adjust(topic,wrong,independent){
   if(wrong){needs[topic]=2;improved.delete(topic);}
   else if(independent&&needs[topic]&&!--needs[topic])improved.add(topic);
 }
 function prefer(bag,last){
   const candidates=[];
   for(let i=0;i<bag.length;i++){
     const q=bag[i];
     if(needs[q.t]&&q.key!==last)candidates.push(i);
   }
   if(candidates.length&&Math.random()<.55){
     const i=candidates[Math.floor(Math.random()*candidates.length)];
     [bag[i],bag[bag.length-1]]=[bag[bag.length-1],bag[i]];
   }
 }
 function snapshot(){
   const v=practiceState(),by=Array.from({length:7},()=>({n:0,first:0,final:0}));
   let attempts=0;
   for(const q of v.questions){
     if(!q.attempts&&!q.reveal&&q.terminal!=='skipped')continue;
     const r=by[q.stage];r.n++;r.first+=Number(q.correct&&!q.wrong);r.final+=Number(q.correct);
     if(q.attempts)attempts++;
   }
   const n=v.problems,first=v.selfCorrect+v.hintCorrect,final=first+v.retryCorrect,ms=v.elapsedMs;
   const mode=[...scope].sort().join('|');
   return {v,by,n,first,final,attempts,ms,record:{scope:mode,by,rate:v.rate,speed:ms?60000*final/ms:0,ms}};
 }
 function commit(){
   const {v,n,ms,record}=snapshot();
   if(!v.closed||!n||committed||teacher||exclude.checked||failed)return;
   committed=true;
   const next={n:prior.n+n,ms:prior.ms+ms,best:Math.max(prior.best,v.bestCombo),needs:[...needs],history:[record,...prior.history].slice(0,60)};
   try{
     if(store.getItem(key)!==source)throw Error('progress changed in another tab');
     const raw=JSON.stringify(next);
     store.setItem(key,raw);committedRaw=raw;disk=next;
   }catch{failed=true;}
 }
 const terms=()=>({
  add:t('加法','Addition','加法'),subtract:t('減法','Subtraction','减法'),divide:t('除法','Division','除法'),
  multiply:t('乗法','Multiplication','乘法'),remove:t('文字項を引く','Subtract variable term','减去未知数项'),
  addVariable:t('文字項を足す','Add variable term','加上未知数项'),denominator:t('公倍数','Multiple','公倍数'),
  clear:t('分母払い','Clear fractions','去分母'),expand:t('分配法則','Distribution','分配律'),combine:t('同類項','Like terms','合并同类项'),
  calc:t('計算','Calculation','计算'),operation:t('操作選択','Operation','运算选择'),amount:t('数値選択','Operand','数值选择'),
  sign:t('符号','Sign','符号'),choice:t('式の選択','Equation choice','方程选择')
 });
 const skills=el('details'),skillHead=el('summary'),skillList=el('div');
 skills.className='bl-study';skills.append(skillHead,skillList);document.querySelector('.history-panel').before(skills);
 function study(){
   const names=terms();
   skillHead.textContent=t('手順別の振り返り','Review your steps','步骤回顾');
   skillList.replaceChildren(el('p',t('この回の誘導問題・展開などで、最初の判断を記録。','First decisions in guided steps this round.','本轮引导步骤的首次判断。')));
   for(const [k,s] of Object.entries(steps))skillList.append(el('p',names[k]+'　'+s.c+'/'+s.n+' · '+ratio(s.c,s.n)));
   if(Object.keys(causes).length)skillList.append(el('p',t('見直すところ　','Check again · ','复习　')+Object.keys(causes).map(k=>names[k]+' × '+causes[k]).join(' / ')));
 }

 document.addEventListener('balance-step',e=>{
   if(practiceState().closed&&!pendingStudy){steps={};causes={};pendingStudy=true;}
   const {skill,ok,cause}=e.detail;step(skill,ok,cause);study();
 });
 document.addEventListener('balance-language',study);study();
 function render(){
   const {v,n,first,final,attempts,ms,by,record}=snapshot(),l=labels(),names=terms();
   const past=record.scope.includes('|')?[]:prior.history.filter(a=>a.scope===record.scope);
   const prev=past[0],comparison=!exclude.checked&&!teacher&&n&&prev;
   const rows=[
    [t('初回正答率','First attempt','首次正确率'),ratio(first,n)],
    [t('最終正答率','Final accuracy','最终正确率'),ratio(final,n)],
    [t('自力正答率','Independent','独立正确率'),ratio(v.selfCorrect,n)],
    [t('正答数 / 演習問題数','Correct / Problems','正确 / 总题数'),final+' / '+n],
    [t('自力 / ヒント / 再挑戦','Solo / Help / Retry','独立 / 提示 / 重试'),[v.selfCorrect,v.hintCorrect,v.retryCorrect].join(' / ')],
    [t('ヒント回数 / 解答閲覧','Hints / Reveals','提示次数 / 查看答案'),v.views+' / '+v.answersViewed],
    [t('誤答経験 / 未完了','Errors / Unfinished','曾答错 / 未完成'),v.incorrect+' / '+v.unfinished],
    [l.best,String(v.bestCombo)],[t('演習時間（秒）','Active seconds','练习秒数'),(ms/1000).toFixed(1)],
    [t('1分あたり 解答 / 正解','Attempts / correct per min','每分钟答题 / 正确'),speed(attempts,ms)+' / '+speed(final,ms)]
   ];
   details.replaceChildren();
   for(const [a,b] of rows){const row=el('div');row.append(el('dt',a),el('dd',b));details.append(row);}
   const cols=[l.select,t('初回','First','首次'),t('最終','Final','最终')];
   const data=by.flatMap((r,i)=>r.n?[[l.topic[i],r.first+'/'+r.n+' '+ratio(r.first,r.n),r.final+'/'+r.n+' '+ratio(r.final,r.n)]]:[]);
   table.replaceChildren();
   for(const [i,line] of [cols,...data].entries()){
     const tr=table.insertRow();line.forEach((x,j)=>tr.append(el(!i||!j?'th':'td',x)));
   }
   const tips=[];
   if(n&&v.selfCorrect===n)tips.push(t('全問、自力で正解！','All solved independently!','全部独立答对！'));
   if(v.retryCorrect)tips.push(t('解き直して正解！ ','Correct on retry · ','重试答对　')+v.retryCorrect);
   if(v.bestCombo>prior.best&&!teacher&&!exclude.checked)tips.push(t('最高コンボ更新！','New best combo!','最高连击更新！'));
   if(comparison){
     const series=[...past.slice(0,2).reverse(),record];
     tips.push(t('同条件の最終正答率　','Final accuracy · ','相同条件最终正确率　')+series.map(a=>ratio(a.rate,1)).join(' → '));
     tips.push(t('正解数 / 分　','Correct / min · ','每分钟正确数　')+series.map(a=>a.ms?a.speed.toFixed(1):'—').join(' → '));
     for(const [i,r] of by.entries()){
       const old=prev.by[i];
       if(old.n&&r.n&&old.first*r.n<r.first*old.n)tips.push(l.topic[i]+' · '+t('初回','First','首次')+' '+old.first+'/'+old.n+' → '+r.first+'/'+r.n);
     }
   }else if(!teacher&&!exclude.checked)tips.push(t('同条件の前回記録なし','No comparable round','暂无相同条件的记录'));
   for(const i of improved)tips.push(l.topic[i]+t('で類題を自力で2問正解！',' · 2 independent successes','　独立答对两道同类题'));
   const target=by.map((r,i)=>({i,miss:r.n-r.first})).sort((a,b)=>b.miss-a.miss).find(r=>r.miss>0&&needs[r.i])?.i??needs.findIndex(Boolean);
   const rec=target>=0?target:!n?0:Math.min(6,Math.max(0,by.findLastIndex(r=>r.n)+1));
   const reason=target>=0?t('見直しが必要な分野　','Review after errors · ','错题复习　'):!n?t('まずは　','Start · ','先练习　'):t('次の挑戦　','Try next · ','下一步　');
   tips.push(reason+l.topic[rec]);
   if(Object.keys(steps).length){
     tips.push(t('手順別（学習を含む初回判断）','First decisions incl. study','步骤首次判断（含学习）'));
     for(const [k,r] of Object.entries(steps))tips.push(names[k]+'　'+r.c+'/'+r.n+' · '+ratio(r.c,r.n));
     if(Object.keys(causes).length)tips.push(t('見直し　','Check · ','复习　')+Object.keys(causes).map(k=>names[k]+' × '+causes[k]).join(' / '));
   }
   insight.replaceChildren(...tips.map(x=>el('p',x)));
   note.textContent=t('今回を個人の成長記録から外す','Exclude from personal progress','本次不计入个人记录');
   exclude.disabled=failed;tag.hidden=teacher;
   focus.hidden=!v.closed;focus.textContent=l.topic[rec]+t('を練習',' · Practise','　练习');focus.onclick=()=>retry(rec);
   totalInfo.textContent=teacher?t('授業中・一時記録','Class · temporary','课堂临时记录'):failed?t('端末に保存できません。画像を保存してください。','Storage unavailable. Save an image.','无法存储，请保存图片。'):
     exclude.checked?t('個人の成長記録から除外','Excluded','不计入个人记录'):
     t('この端末の終了済み演習　','Completed here · ','本机已完成　')+disk.n+t('問 / ',' items / ','题 / ')+Math.round(disk.ms/1000)+' s · '+l.best+' '+disk.best;
   if(legacyTotals&&!teacher&&!exclude.checked&&!failed)totalInfo.append(' · '+t('旧版初回','Legacy first','旧版首次')+' '+legacyTotals.join('/'));
   privacy.textContent=t('終了時に端末内で集計。提出は画像を保存して学校のフォームへ。','Local totals on Finish. Submit the saved image via your school form.','结束时在本机统计。请保存图片并提交至学校表单。');
   skip.textContent=t('初回はヒント利用を含みます。最終は再挑戦を含みます。解答閲覧は正答に含みません。','First includes hints. Final includes retries. Reveals never count as correct.','首次含提示，最终含重试。查看答案不计为正确。');
   lastRender={rows,cols,data,tips,caption:skip.textContent};
   study();
 }
 exclude.onchange=()=>{
   if(practiceState().closed){
     if(exclude.checked&&committedRaw!==null){
       try{
         if(store.getItem(key)!==committedRaw)throw Error('progress changed');
         if(source===null)store.removeItem(key);else store.setItem(key,source);
         disk=prior;committedRaw=null;committed=false;
       }catch{failed=true;exclude.checked=false;}
     }else if(!exclude.checked)commit();
   }
   render();
 };
 function image(){
   const {rows,cols,data,tips,caption}=lastRender;
   const canvas=el('canvas'),ctx=canvas.getContext('2d');
   if(!ctx)throw Error();
   canvas.width=1440;canvas.height=380+rows.length*68+(data.length+1)*64+tips.length*56;
   ctx.fillStyle='#f4f8f6';ctx.fillRect(0,0,canvas.width,canvas.height);
   function line(s,x,y,width,size=34,bold=false,color='#173f39'){
     ctx.fillStyle=color;ctx.font=(bold?'700 ':'500 ')+size+'px system-ui,sans-serif';ctx.fillText(s,x,y,width);
   }
   ctx.fillStyle='#103d38';ctx.fillRect(0,0,1440,175);
   line('MANATY LAB   /   BALANCE LAB',64,75,1250,46,true,'#ffffff');
   line(labels().result+'   '+new Date().toLocaleString(lang(),{timeZone:'Asia/Tokyo'})+' JST',64,136,1300,31,false,'#c4f6da');
   let y=235;
   rows.forEach(([a,b],i)=>{if(i%2===0){ctx.fillStyle='#e0efe9';ctx.fillRect(40,y-46,1360,64);}line(a,66,y,770);line(b,868,y,502,36,true);y+=68;});
   y+=28;
   for(const [a,b,c] of [cols,...data]){line(a,66,y,620,32,true);line(b,730,y,320,31);line(c,1070,y,315,31);y+=64;}
   y+=18;for(const tip of tips){line(tip,66,y,1300,32,true,'#006354');y+=56;}
   line(caption,66,y+28,1300,26);
   return canvas;
 }
 return {render,commit,reset,adjust,prefer,step,image,scope,exclude};
}

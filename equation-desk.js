/* UI only. The lesson owns the selected operation, rational arithmetic, history and grading. */
const BalanceDesk = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const board = document.querySelector('.board');
  const tr = (ja,en,zh) => document.documentElement.lang==='ja'?ja:document.documentElement.lang==='zh-CN'?zh:en;
  const span = (name,content) => {
    const node = document.createElement('span');
    node.className=name;
    if(content!==undefined) node.append(content);
    return node;
  };
  const symbols = {add:'+',subtract:'−',multiply:'×',divide:'÷'};
  let mode, steps=false, frame=0;

  // A shared column for "=". Fractions and x retain the lesson's MathML.
  function side(text,render){
    const out=span('desk-side');
    for(const token of text.split(/ ([-+−×÷]) /)){
      if(/^[+−×÷-]$/.test(token))out.append(span('desk-bin',token));
      else out.append(render(token));
    }
    return out;
  }
  function equation(target,text,render){
    const sides=text.split(' = ');
    if(sides.length!==2){target.replaceChildren(render(text));return;}
    target.replaceChildren(side(sides[0],render),span('desk-equals',' = '),side(sides[1],render));
  }
  function fit(){
    frame=0;
    const practice=document.querySelector('.br2-equation');
    if(practice?.clientWidth){
      const math=practice.querySelector('math');
      if(math){
        math.style.removeProperty('--practice-fit');
        if(math.scrollWidth>practice.clientWidth-6){
          const ratio=(practice.clientWidth-6)/math.scrollWidth;
          math.style.setProperty('--practice-fit',Math.max(15,Math.floor(parseFloat(getComputedStyle(math).fontSize)*ratio))+'px');
        }
      }
    }
    for(const row of [$('equation'),$('deskBoth')]){
      if(!row.offsetWidth)continue;
      const content=row.querySelector(':scope > math');
      const equals=content?.firstElementChild?.children[1]||row.querySelector('.desk-equals');
      if(!equals)continue;
      if(content)content.style.translate='';
      row.style.fontSize='';
      const base=parseFloat(getComputedStyle(row).fontSize);
      row.classList.remove('desk-long');
      const ink=el=>{
        const range=document.createRange();range.selectNodeContents(el);
        return range.getBoundingClientRect();
      };
      const size=()=>{
        const eq=equals.getBoundingClientRect();
        const mid=eq.left+eq.width/2;
        const first=content?content.getBoundingClientRect():ink(row.firstElementChild);
        const last=content?first:ink(row.lastElementChild);
        const widest=content?Math.max(mid-first.left,last.right-mid):
          Math.max(first.width,last.width)+eq.width/2+parseFloat(getComputedStyle(equals).marginLeft);
        return [widest*2,mid];
      };
      let [width]=size();
      if(width>row.clientWidth-3)row.style.fontSize=Math.max(14,Math.floor(base*(row.clientWidth-3)/width))+'px';
      if(content){
        const [w,mid]=size(),r=row.getBoundingClientRect();
        content.style.translate=(w<=r.width?r.left+r.width/2-mid:0)+'px';
      }
      row.classList.toggle('desk-long',size()[0]>row.clientWidth+1);
    }
    for(const pan of [$('left'),$('right')]){
      for(const line of pan.querySelectorAll('.pan-row')){
        line.style.removeProperty('--fit-tile');
        if(!line.clientWidth)continue;
        const tiles=[...line.children];
        const total=tiles.reduce((sum,t)=>sum+t.getBoundingClientRect().width,0)+
          Math.max(0,tiles.length-1)*(parseFloat(getComputedStyle(line).columnGap)||0);
        if(total>pan.clientWidth-6)line.style.setProperty('--fit-tile',Math.max(12,Math.floor(16*(pan.clientWidth-6)/total))+'px');
      }
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(fit);}
  function view(next){
    steps=next;
    board.classList.toggle('desk-steps',steps);
    $('showBalance').setAttribute('aria-pressed',String(!steps));
    $('showSteps').setAttribute('aria-pressed',String(steps));
    document.querySelector('.history-panel').hidden=!steps;
    if(steps)$('history').scrollTop=$('history').scrollHeight;
    schedule();
  }
  function mountSteps(){
    const flow=document.createElement('div');
    flow.id='deskFlow';
    flow.append(span('flow-step'),span('flow-step'));
    $('deskVisual').append(document.querySelector('.history-panel'),flow);
    view(steps);guide(board.dataset.guide||0);
    const resize=new ResizeObserver(schedule);
    resize.observe(board);
    const practice=document.querySelector('.br2-equation');
    new MutationObserver(schedule).observe(practice,{childList:true,subtree:true});
    window.addEventListener('resize',schedule);
    new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
    document.fonts.ready.then(schedule);
    document.addEventListener('br2modechange',schedule);
  }
  function init(){
    const tools=document.createElement('div');tools.id='deskTools';
    document.querySelector('.control-panel').prepend(tools);
    tools.append($('deskQuestion'),$('swapSides'),$('controls'));
    $('deskMessage').append($('practiceGuide'),$('feedback'),$('dropPreview'));
    $('deskStage').after($('moveCount'));
    $('showBalance').onclick=()=>view(false);
    $('showSteps').onclick=()=>view(true);
    document.addEventListener('keydown',event=>{
      if(event.ctrlKey||event.altKey||event.metaKey||event.isComposing||$('dropControls').hidden||
         document.body.classList.contains('br2-practice')||document.querySelector('dialog[open],#appSettings[open]')||
         event.target.closest('input,textarea,select,[contenteditable=true],#focusDock'))return;
      const key=event.key;
      const op={'+':'add','-':'subtract','*':'multiply'}[key];
      const mapped={Backspace:'⌫',Delete:'C',c:'C',C:'C',X:'x'}[key]||key;
      const button=op?$('cards').querySelector('[data-op="'+op+'"]'):
        [...$('freeKeys').children].find(b=>b.dataset.key===mapped);
      if(button&&!button.disabled){event.preventDefault();button.click();}
    });
  }
  function action(op,value){
    return {
      add:tr('両辺に '+value+' をたす','Add '+value+' to both sides','两边同时加上 '+value),
      subtract:tr('両辺から '+value+' をひく','Subtract '+value+' from both sides','两边同时减去 '+value),
      multiply:tr('両辺に '+value+' をかける','Multiply both sides by '+value,'两边同时乘以 '+value),
      divide:tr('両辺を '+value+' でわる','Divide both sides by '+value,'两边同时除以 '+value)
    }[op];
  }
  function markWeights(selected,state,render){
    // Rebuild bundled weights only in this preview. Never change the equation or the committed tiles.
    board.querySelectorAll('.desk-parts').forEach(row=>row.remove());
    board.querySelectorAll('.desk-original').forEach(row=>row.classList.remove('desk-original'));
    board.querySelectorAll('.desk-lift').forEach(t=>t.classList.remove('desk-lift'));
    if(!selected||(state[4]||1)!==1)return;
    const [op,pair]=selected;
    if(!['subtract','remove','add','addVariable'].includes(op)||pair[1]!==1)return;
    const variable=op==='remove'||op==='addVariable';
    const count=pair[0]*(op==='add'||op==='addVariable'?-1:1);
    if(!count)return;
    const [a,b,c,d]=state;
    for(const [i,id] of ['left','right'].entries()){
      const existing=variable?(i?c:a):(i?d:b);
      if(Math.sign(existing)!==Math.sign(count))continue;
      // Only the overlapping part cancels, even if the result changes sign.
      const removed=Math.sign(count)*Math.min(Math.abs(existing),Math.abs(count));
      const tiles=[...$(id).querySelectorAll('.token:not([data-bundle]):not(.group-token)')]
        .filter(t=>t.classList.contains('variable')===variable&&t.classList.contains('negative')===(removed<0));
      if(tiles.length>=Math.abs(removed)){
        for(const tile of tiles.slice(0,Math.abs(removed)))tile.classList.add('desk-lift');
        continue;
      }
      // Split a bundled weight into the remainder and the cancelled part.
      const row=document.createElement('div');row.className='pan-row desk-parts';
      function add(n,isX,lift=false){
        if(!n)return;
        const label=((isX&&Math.abs(n)===1?(n<0?'−':''):String(n).replace('-','−'))+(isX?'x':''));
        const tile=span('token'+(isX?' variable':'')+(n<0?' negative':'')+(lift?' desk-lift':''),span('token-value',render(label)));
        tile.dataset.bundle='true';row.append(tile);
      }
      add((i?c:a)-(variable?removed:0),true);
      add((i?d:b)-(variable?0:removed),false);
      add(removed,variable,true);
      for(const old of $(id).children)old.classList.add('desk-original');
      $(id).append(row);
    }
  }
  // The input clears at impact, before the intermediate equation finishes.
  let fallingSelection=null;
  function preview({state,operation:op,value,selected,issue,busy,expression,render,part}){
    board.classList.remove('desk-hint');
    const active=!!op||value!=='□';
    const box=$('deskPreview'), both=$('deskBoth');
    box.hidden=!active||busy;
    $('dropPreview').textContent=issue||'';
    $('dropPreview').hidden=!issue||busy;
    const prompt=!op?tr('操作を選ぼう','Choose an operation','请选择运算'):
      part!==null?part===0?tr('分子を入力しよう','Enter the numerator','请输入分子'):tr('分母を入力しよう','Enter the denominator','请输入分母'):
      ['divide','multiply'].includes(op)?tr('数を入力しよう','Enter a number','请输入数字'):
      tr('数や文字の項を入力しよう','Enter a number or term','请输入数字或含未知数的项');
    // A signed denominator is entered in its own cell. Normalize its sign for the preview.
    if(selected&&value.includes('/−')){
      const [n,d]=selected[1];
      const q=String(Math.abs(n))+(d===1?'':'/'+d);
      value=(n<0?'−':'')+(op&&['addVariable','remove'].includes(selected[0])?'('+q+')x':q);
    }
    const text=busy?tr('両辺を変形中…','Applying…','变形中…'):issue?tr('入力を確かめよう','Check your input','请检查输入'):
      selected?action(op,value):prompt;
    $('drop').replaceChildren(render(text));
    $('drop').setAttribute('aria-label',text);
    const partial=value.replace(/(^|\()\//,'$1□/').replace(/\/(?=$|\))/,'/□');
    $('deskCaption').textContent=op?tr('確定前の式','Before simplifying','确认前的等式'):tr('入力した項','Your term','输入的项');
    both.replaceChildren();
    if(!box.hidden&&op&&!issue){
      const parts=expression.split(' = ');
      const sides=state.stage7?[...BalanceStage7View.equation(state.stage7).firstElementChild.children].filter(e=>e.localName==='mrow'):null;
      for(const [i,t] of parts.entries()){
        if(i)both.append(span('desk-equals',' = '));
        const item=span('desk-side');
        const grouped=['multiply','divide'].includes(op)&&(state.stage7||t.startsWith('−')||/ [−+] /.test(t));
        if(grouped)item.append('(');
        if(sides){
          const m=document.createElementNS('http://www.w3.org/1998/Math/MathML','math');
          m.append(sides[i]);item.append(m);
        }else item.append(...side(t,render).childNodes);
        if(grouped)item.append(')');
        const change=span('desk-change',span('desk-bin',symbols[op]));
        change.append(render(partial.startsWith('−')?'('+partial+')':partial));
        item.append(change);both.append(item);
      }
    }else if(!box.hidden&&issue){
      $('deskCaption').textContent=tr('入力した操作','Your operation','输入的运算');
      both.append(span('desk-change',render((symbols[op]||'')+' '+partial)));
    }else if(!box.hidden)both.append(span('desk-change',render(partial)));
    if(!busy||issue||fallingSelection?.state!==state)fallingSelection=null;
    if(busy&&selected&&!issue)fallingSelection={state,selected};
    const weights=selected??fallingSelection?.selected;
    markWeights(!issue&&!state.stage7&&state[5]===undefined?weights:null,state,render);
    schedule();
  }
  function guide(step){
    board.dataset.guide=String(step);
    if(!$('deskFlow'))return;
    const [first,second]=$('deskFlow').children;
    first.textContent=tr('① 両辺にする操作を選ぶ','① Choose an operation for both sides','① 选择等式两边的运算');
    second.textContent=tr('② 計算後の式を選ぶ','② Choose the resulting equation','② 选择运算后的等式');
  }
  function revealHint(){board.classList.add('desk-hint');}
  function refresh({stage,mode:next,feedback,busy}){
    if(mode!==next){mode=next;view(mode==='quiz');}
    $('deskViews').setAttribute('aria-label',tr('式の見方','Equation view','等式视图'));
    $('showBalance').textContent=tr('てんびん','Balance','天平');
    $('showSteps').textContent=tr('途中式','Steps','步骤');
    $('deskStage').textContent=stage===6?tr('ミックス','Mix','综合'):'STAGE '+(stage===7?7:stage+1);
    $('deskQuestion').hidden=$('dropControls').hidden;
    $('deskStage').textContent=mode==='quiz'?tr('クイズ','Quiz','练习')+' · '+$('deskStage').textContent:$('deskStage').textContent;
    const swap=$('swapSides');
    const label=tr('左辺と右辺を入れ替える','Swap left and right sides','交换左右两边');
    swap.textContent='⇄';swap.setAttribute('aria-label',label);swap.title=label;
    if($('dropControls').hidden){$('deskPreview').hidden=true;$('dropPreview').hidden=true;}
    board.classList.toggle('desk-guide',!$('guidedQuiz').hidden&&$('history').children.length===1);
    board.classList.toggle('desk-hint',feedback==='hint');
    board.classList.toggle('desk-busy',busy);
    $('showBalance').disabled=$('showSteps').disabled=busy;
    schedule();
  }
  return {init,preview,equation,refresh,guide,mountSteps,revealHint,showingSteps:()=>steps};
})();

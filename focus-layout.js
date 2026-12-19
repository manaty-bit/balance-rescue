/* BALANCE LAB — independent, reversible learning navigation and header. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const main = document.querySelector('main');
  const header = document.querySelector('body > header');
  const nav = document.querySelector('.top-navigation');
  const desktop = matchMedia('(min-width: 1100px)');
  const storage = balanceSession.storage;
  const key = type => 'balance-focus-v1-' + type;
  const read = (type, fallback = false) => {
    try { const value = storage.getItem(key(type)); return value === null ? fallback : value === '1'; }
    catch { return fallback; }
  };
  const save = (type, value) => { try { storage.setItem(key(type), value ? '1' : '0'); } catch {} };
  const style = document.createElement('style');
  style.textContent = `
    body.focus-compact > header[hidden], #focusDock[hidden], #focusClock[hidden] { display:none!important }
    #focusBar{display:flex;align-items:center;gap:6px;margin:0 0 8px;min-width:0;grid-area:bar}
    #focusBar button,#focusClose{min-height:44px;min-width:44px;border:1px solid var(--line);border-radius:9px;box-shadow:none}
    #focusMenu {display:flex;align-items:center;gap:8px;text-align:left;flex:1;min-width:0;padding:6px 10px}
    #focusMenu svg,#focusHeader svg,#focusClose svg{width:20px;height:20px;flex:none;display:block}
    #focusSelection{flex:1;min-width:0;font-size:.82rem;line-height:1.25;overflow-wrap:anywhere}
    #focusHeader,#focusClose{display:grid;place-items:center;padding:8px}
    #focusClock{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin-bottom:6px;grid-area:clock}
    #focusClock button{min-height:44px}
    #focusWork{min-width:0;grid-area:work}
    #focusDock{min-width:0;grid-area:dock}
    #focusDrawer{position:fixed;inset:0 auto 0 0;margin:0;width:min(350px,90vw);max-width:none;height:100%;max-height:none;height:100dvh;max-height:100dvh;padding:12px;border:0;border-right:1px solid var(--line);border-radius:0;background:var(--paper);color:var(--ink);overflow:auto;overscroll-behavior:contain}
    #focusDrawer::backdrop{background:rgba(5,15,27,.55)}
    #focusPanelHead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 10px}
    #focusPanelHead strong{font-size:1rem}
    body.focus-compact .top-navigation{display:flex;flex-direction:column;align-items:stretch;gap:10px;margin:0;padding:0;background:transparent}
    body.focus-compact .top-navigation .intro{display:block;margin:0}
    html[data-appearance=dark] #focusDock,html[data-appearance=dark] #focusDrawer{background:#243142;color:#eef4fb;border-color:#62758a}
    body.focus-compact .top-navigation :is(.br2-nav,.toolbar,.stage-nav){display:flex;flex-direction:column;align-items:stretch;gap:6px;width:100%;padding:0;border:0;background:transparent}
    body.focus-compact .top-navigation .mode-tabs,body.focus-compact .top-navigation .session-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;padding:0;background:transparent}
    body.focus-compact .top-navigation .mode-tabs button{border:1px solid var(--line)}
    body.focus-compact .top-navigation button{min-height:44px;white-space:normal;overflow-wrap:anywhere}
    body.focus-compact .top-navigation .stage-buttons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
    body.focus-compact .top-navigation .stage-buttons button{min-height:54px}
    body.focus-compact .top-navigation .stage-buttons .stage-no{font-size:.72rem}
    body.focus-compact .top-navigation .stage-buttons .stage-short{font-size:.8rem}
    body.focus-compact #stageName{font-size:.82rem}
    html[data-appearance=dark] body.focus-compact .top-navigation{background:transparent}
    html[data-appearance=dark] body.focus-compact .top-navigation :is(.br2-nav,.toolbar,.stage-nav){background:transparent}
    html[data-appearance=dark] body.focus-compact .top-navigation .mode-tabs button:not([aria-pressed=true]){color:#eef4fb}
    html[data-appearance=dark] #focusClock{color:#eef4fb}
    html[data-appearance=dark] #challengeClock{color:#c3e6ff}
    /* Let the pans grow with their contents. Keep full-size touch targets. */
    @media(max-width:580px) and (orientation:portrait){
      body[data-mode=drop]:has(#dropControls:not([hidden])) {
        & #focusBar{margin-bottom:4px}
        & .play-layout,& .workbench{gap:6px}
        & .board{padding-block:4px}
        & .board-top{margin-bottom:1px}
        & #equation{margin-bottom:3px;padding-block:2px}
        & .board .pans{margin-top:clamp(4px,calc(20svh - 128px),28px)}
        & .pan-label{margin-bottom:0}
        & .board .pan{min-height:clamp(43px,calc(25svh - 122px),83px);padding-block:2px}
        & .scale{height:23px}
        & .hangers{height:6px}
        & .scale::before,& .scale::after{top:5px}
        & .scale::after{border-width:0 12px 17px}
        & .control-panel{padding:5px 9px 10px}
        & #dropControls{gap:4px}
        & #dropControls>div:first-child{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:4px}
        & [data-label=chooseCard]{font-size:.8rem;line-height:1.3}
        & #swapSides{grid-area:1/2;margin:0;padding:3px;line-height:1.25}
        & #cards{grid-column:1/-1;margin:0;row-gap:4px}
        & #cards button[data-op]{min-height:44px;padding-block:2px}
        & #freeKeys{row-gap:4px}
        & #drop{min-height:44px}
        /* Leave space for two full rows of weights with browser bars open. */
        @media(max-height:715px){
          & #dropControls{grid-template-columns:minmax(0, 2fr) minmax(0, 3fr);column-gap:8px}
          & #dropControls>div:first-child{display:contents}
          & [data-label=chooseCard]{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
          & #freeKeys,& #dropPreview{grid-column:1/-1}
          & #swapSides{grid-area:3/1;font-size:.74rem}
          & .drop-action{grid-area:3/2}
          & #drop{padding:4px;line-height:1.2}
        }
      }
    }
    @media(min-width:1100px){
      body.focus-compact main{display:grid;grid-template-columns:minmax(0,1fr);grid-template-areas:"bar" "clock" "work";align-items:start;column-gap:10px}
      body.focus-compact main[data-dock-open]{grid-template-columns:232px minmax(0,1fr);grid-template-areas:"bar bar" "clock clock" "dock work"}
      #focusDock{padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--paper)}
      #focusBar{max-width:100%}
      #focusMenu{flex:0 1 auto;min-width:240px;max-width:70%}
      #focusHeader{margin-left:auto}
    }
    @media(max-width:1099px){#focusDock{display:none!important}}
    @media(prefers-reduced-motion:no-preference){#focusDrawer[open]{animation:focus-slide .15s ease-out}@keyframes focus-slide{from{transform:translateX(-12px);opacity:.8}to{transform:none;opacity:1}}}
  `;
  document.head.append(style);
  const icon = (path) => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
  const bar = document.createElement('div');
  bar.id = 'focusBar';
  bar.innerHTML = '<button type="button" id="focusMenu" aria-expanded="false">'+icon('M3 5h18M3 12h18M3 19h18')+'<span id="focusSelection"></span><span aria-hidden="true">▾</span></button><button type="button" id="focusHeader" aria-expanded="true"></button>';
  main.prepend(bar);
  const clock = document.createElement('div');
  clock.id = 'focusClock'; clock.hidden = true;
  const challengeClock = $('challengeClock');
  const stop = document.createElement('button');stop.type='button';stop.id='focusStop';
  stop.onclick = () => $('challenge').click();
  clock.append(challengeClock, stop);bar.after(clock);
  const dock = document.createElement('aside');dock.id='focusDock';dock.hidden=true;
  const drawer = document.createElement('dialog');drawer.id='focusDrawer';drawer.setAttribute('aria-labelledby','focusPanelTitle');
  const head = document.createElement('div');head.id='focusPanelHead';
  head.innerHTML='<strong id="focusPanelTitle"></strong><button type="button" id="focusClose">'+icon('M6 6l12 12M18 6L6 18')+'</button>';
  const work = document.createElement('div');work.id='focusWork';
  for(const child of [...main.children]) if(child!==bar&&child!==clock&&child!==nav) work.append(child);
  dock.append(head);main.append(dock,work);document.body.append(drawer);
  header.id='focusAppHeader';
  const toggle = $('focusMenu'), headerToggle=$('focusHeader');
  let open = false, headerHidden = read('header');
  const words = () => {
    const lang=document.documentElement.lang;
    return lang==='ja'?['学習メニュー','閉じる','ヘッダーを表示','ヘッダーを隠す','終了','学習','授業中']:
      lang==='zh-CN'?['学习菜单','关闭','显示标题栏','隐藏标题栏','结束','学习','授课中']:
      ['Learning menu','Close','Show header','Hide header','End','Learn','Class'];
  };
  function paint(){
    const w=words(), random=document.body.classList.contains('br2-practice');
    const mode=document.querySelector('.mode-tabs [aria-pressed=true]');
    const active=$('stage').querySelector('[aria-current=step]');
    const name=active?[active.querySelector('.stage-no')?.textContent,active.querySelector('.stage-short')?.textContent].filter(Boolean).join(' '):'';
    const practice=document.querySelector('.br2-nav [aria-pressed=true]');
    const topic=$('br2-topic')?.selectedOptions[0]?.textContent;
    const text=!challengeClock.hidden?$('challenge').textContent:random?[practice?.textContent,topic].filter(Boolean).join(' / '):[mode?.textContent||w[5],name].filter(Boolean).join(' / ');
    $('focusSelection').textContent=text+(balanceSession.teacher?' · '+w[6]:'');
    toggle.setAttribute('aria-label',w[0]+': '+text);
    toggle.setAttribute('aria-expanded',String(open));
    $('focusPanelTitle').textContent=w[0];$('focusClose').setAttribute('aria-label',w[1]);
    headerToggle.setAttribute('aria-expanded',String(!headerHidden));
    headerToggle.setAttribute('aria-controls',header.id);
    headerToggle.setAttribute('aria-label',headerHidden?w[2]:w[3]);
    headerToggle.title=headerHidden?w[2]:w[3];
    headerToggle.innerHTML=icon(headerHidden?'M6 9l6 6 6-6':'M6 15l6-6 6 6');
    stop.textContent=w[4];clock.hidden=challengeClock.hidden;
  }
  function renderHeader(){
    if(headerHidden) $('appSettings').open=false;
    header.hidden=headerHidden;paint();
  }
  function renderPanel(){
    if(drawer.open)drawer.close();
    const target=desktop.matches?dock:drawer;
    target.append(head,nav);
    toggle.setAttribute('aria-controls',target.id);
    dock.hidden=!(desktop.matches&&open);
    main.toggleAttribute('data-dock-open',desktop.matches&&open);
    if(!desktop.matches&&open){drawer.showModal();$('focusClose').focus();}
    paint();
  }
  function change(value, persist=true, focus=true){
    open=value;
    if(persist)save(desktop.matches?'desktop':'mobile',open);
    renderPanel();
    if(!open&&focus&&!document.querySelector('dialog[open]'))toggle.focus({preventScroll:true});
  }
  toggle.onclick=()=>change(!open);
  $('focusClose').onclick=()=>change(false);
  headerToggle.onclick=()=>{headerHidden=!headerHidden;save('header',headerHidden);renderHeader();};
  drawer.addEventListener('cancel',event=>{event.preventDefault();change(false);});
  drawer.addEventListener('click',event=>{if(event.target!==drawer)return;const r=drawer.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)change(false);});
  nav.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button||button.disabled)return;
    if(button.matches('[data-stage],#dropMode,#quizMode,#challenge,#records,.br2-nav button')&&!desktop.matches)change(false);
    paint();
  });
  desktop.addEventListener('change',()=>{change(read(desktop.matches?'desktop':'mobile'),false,false);});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&desktop.matches&&open&&dock.contains(document.activeElement)){event.preventDefault();change(false);}});
  document.addEventListener('br2modechange',paint);
  $('br2-topic')?.addEventListener('change',paint);
  new MutationObserver(paint).observe(nav,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-current','aria-pressed']});
  new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  new MutationObserver(paint).observe(challengeClock,{attributes:true,attributeFilter:['hidden']});
  document.body.classList.add('focus-compact');
  renderHeader();change(read(desktop.matches?'desktop':'mobile'),false,false);
})();

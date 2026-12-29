/* Deterministic, seekable teaching animations. The caller owns the equation,
   history and final render. Each frame is a function of the same two pans. */
window.BalanceMotion=(()=>{
  'use strict';
  const abs=Math.abs, sign=Math.sign, min=Math.min, max=Math.max;
  const unit=t=>max(0,min(1,t));
  const linear=(t,a,b)=>unit((t-a)/(b-a));
  const ease=(t,a,b)=>{const u=linear(t,a,b);return u*u*(3-2*u)};
  const mix=(a,b,t)=>a+(b-a)*t;
  const point=(x,y,s)=>({x,y,s});
  const move=(a,b,t)=>point(mix(a.x,b.x,t),mix(a.y,b.y,t),mix(a.s,b.s,t));
  const shift=(p,dy,f=1)=>point(p.x,p.y+dy,p.s*f);
  const block=(n,x=false)=>({n,x});
  function split(n,x,limit){
    if(!n)return [];
    return abs(n)>limit?[block(n,x)]:Array.from({length:abs(n)},()=>block(sign(n),x));
  }
  function weights([x,n]){
    const xs=split(x,true,4);
    return [...xs,...split(n,false,8-xs.length)];
  }
  const total=side=>abs(side[0])+abs(side[1]);
  function plan(before,operation,amount){
    const [n,d]=amount;
    if(d!==1||!Number.isSafeInteger(n)||n===0||before.stage7||before[5]!==undefined||
       (before[4]??1)!==1||before.slice(0,4).some(v=>!Number.isSafeInteger(v)||abs(v)>99))return null;
    const sides=[before.slice(0,2),before.slice(2,4)];
    if(['multiply','divide'].includes(operation)){
      if(abs(n)<2||abs(n)>4||n<0&&operation!=="divide")return null;
      const divide=operation==='divide';
      const shares=sides.map(s=>divide?s.map(v=>v/abs(n)):s);
      if(shares.some(s=>!s.every(Number.isInteger)||total(s)>99))return null;
      return {sides,shares,divide,n:abs(n),flip:n<0,kind:'groups'};
    }
    if(!['add','subtract','addVariable','remove'].includes(operation)||abs(n)>99)return null;
    const variable=operation==='addVariable'||operation==='remove',k=variable?0:1;
    const subtract=operation==='subtract'||operation==='remove';
    const signIn=sign(n),count=abs(n);
    if(sides.some(s=>abs(s[k]+(subtract?-n:n))>99))return null;
    const paired=sides.map(s=>sign(s[k])===(subtract?signIn:-signIn)?min(count,abs(s[k])):0);
    const shortage=subtract&&paired.some(c=>c<count);
    const cancel=!subtract&&paired.some(Boolean);
    return {kind:'change',sides,paired,variable,k,subtract,count,signIn,shortage,cancel,
      duration:shortage?1910:cancel?1860:1250};
  }
  function layer(parent,cls){
    const el=document.createElement('span');el.className=cls;parent.append(el);return el;
  }
  function draw(el,p,alpha=1){
    el.style.opacity=String(unit(alpha));
    if(alpha>0)el.style.transform='translate3d('+(p.x-22)+'px,'+(p.y-22)+'px,0) scale('+(p.s/44)+')';
  }
  function tile(root,item){
    const {x,n}=item;
    const el=layer(root,'bm-tile'+(x?' bm-variable':'')+(n<0?' bm-negative':'')+(abs(n)>=10&&(x||n<0)?' bm-wide':''));
    const v=document.createElement('span');
    v.textContent=(n<0?'−':'')+(x&&abs(n)===1?'':abs(n));
    if(x){const letter=document.createElement('i');letter.textContent='x';v.append(letter)}
    el.append(v);return el;
  }
  function zero(root){
    const el=layer(root,'bm-zero');el.textContent='0';return el;
  }
  function row(w,h,count,i,size,columns=4){
    const line=Math.floor((count-1-i)/columns);
    const items=line===Math.ceil(count/columns)-1?(count-1)%columns+1:columns;
    const col=items-1-(count-1-i)%columns;
    return point(w/2+(col-(items-1)/2)*(size+3),h-3-size/2-line*(size+3),size);
  }
  function stack(w,h,count){
    const size=min(49,(w-10)/4,(h-7)/max(1,Math.ceil(count/4))-2);
    return Array.from({length:count},(_,i)=>row(w,h,count,i,size));
  }
  // Match equal tiles in order; when a large unit pile becomes a bundle,
  // all its members converge on the same destination before its label changes.
  function morph(root,w,h,source,items,spots){
    const src=source.length?source:[block(0)],positions=stack(w,h,src.length);
    const used=new Set(),faces=[];
    const links=items.map((obj,i)=>{
      let at=src.findIndex((v,j)=>!used.has(j)&&v.n===obj.n&&v.x===obj.x);
      const exact=at>=0;
      if(!exact)at=src.findIndex(v=>v.x===obj.x&&sign(v.n)===sign(obj.n));
      if(at>=0)used.add(at);
      if(!exact)return {el:tile(root,obj),p:positions[at]||spots[i],same:false};
      return {el:tile(root,obj),p:positions[at],same:true};
    });
    src.forEach((obj,i)=>{
      if(!links.some(l=>l.same&&l.p===positions[i]))faces.push({el:tile(root,obj),p:positions[i]});
    });
    return t=>{
      faces.forEach(f=>draw(f.el,shift(f.p,0,1-t*.3),1-t));
      links.forEach((l,i)=>draw(l.el,move(l.p,spots[i],t),l.same?1:t));
    };
  }
  // Reserve a separate stack for the weights that will leave. Up to ten
  // units fit in two rows of five even when the resting pan shows a bundle.
  function removalLayout(p,idx){
    const {variable,k,signIn,count}=p,s=p.sides[idx],take=p.paired[idx];
    const remainder=s.slice();remainder[k]-=take*signIn;
    const keep=weights(remainder);
    const missing=(count-take)*signIn;
    const debt=missing?[block(-missing,variable)]:[];
    const limit=count<=10?10:0;
    const existing=split(take*signIn,variable,limit),supply=split(missing,variable,limit);
    const staying=keep.length+debt.length,leaving=existing.length+supply.length;
    const cols=n=>n>4?Math.ceil(n/2):n;
    return {keep,debt,existing,supply,staying,leaving,colsStay:cols(staying),colsLift:cols(leaving),
      columns:cols(staying)+cols(leaving),rows:max(staying,leaving)>4?2:1};
  }
  function takeAway(root,w,h,p,idx){
    const side=p.sides[idx],end=side.slice();
    end[p.k]-=p.count*p.signIn;
    const layout=removalLayout(p,idx),opposite=removalLayout(p,1-idx);
    const {keep,debt,existing,supply,staying,leaving,colsStay,colsLift,columns}=layout;
    const rows=max(layout.rows,opposite.rows),gap=min(22,h*.19);
    const size=min(49,(w-6)/max(3,columns,opposite.columns)-3,(h-3-gap)/rows-3);
    const pitch=size+3;
    const fixed=Array.from({length:staying},(_,i)=>row(w-colsLift*pitch,h,staying,i,size,colsStay));
    const base=Array.from({length:leaving},(_,i)=>row(w+colsStay*pitch,h,leaving,i,size,colsLift));
    const first=layer(root,'bm-initial'),last=layer(root,'bm-end');
    const start=morph(first,w,h,weights(side),[...keep,...existing],fixed.slice(0,keep.length).concat(base));
    const finish=morph(last,w,h,weights(end),[...keep,...debt],fixed);
    const stay=[...keep,...debt].map(obj=>tile(root,obj));
    const lift=[...existing,...supply].map(obj=>tile(root,obj));
    // If there aren't enough weights, split a zero into the missing units
    // and their opposite. Only the former join the stack being lifted.
    const z=debt.length?zero(root):null;
    const origin=z?shift(fixed[keep.length],-gap):null;
    const ready=p.shortage ? .19 : .29;
    return t=>{
      first.hidden=t>=ready;last.hidden=t<.84;
      if(!first.hidden)start(ease(t,0,ready));
      if(!last.hidden)finish(1-ease(t,.84,1));
      const open=ease(t,.21,.41),raise=ease(t,p.shortage ? .34 : ready,.55);
      const leave=ease(t,.55,.84);
      if(z)draw(z,origin,ease(t,.09,.17)*(1-ease(t,.21,.27)));
      stay.forEach((el,i)=>{
        if(i<keep.length)draw(el,fixed[i],+(first.hidden&&last.hidden));
        else draw(el,move(origin,fixed[i],open),last.hidden?ease(t,.21,.27):0);
      });
      lift.forEach((el,i)=>{
        const supplied=i>=existing.length;
        const from=supplied?move(origin,base[i],open):base[i];
        const pos=shift(from,-gap*raise);
        const alpha=supplied?ease(t,.21,.27):+first.hidden;
        draw(el,shift(pos,-leave*(h-gap),1-leave*.15),alpha*(1-ease(t,.61,.84)));
      });
    };
  }
  function changeLayout(w,p,idx){
    const {k,variable,count,signIn}=p,s=p.sides[idx];
    const take=p.paired[idx],left=count-take;
    const other=split(s[1-k],!variable,2);
    const remaining=split(s[k]+take*signIn,variable,3);
    const fixed=variable?[...remaining,...other]:[...other,...remaining];
    const cap=max(3,Math.floor((w-5)/23));
    let pairs=split(-take*signIn,variable,cap-fixed.length);
    let extra=split(left*signIn,variable,cap-fixed.length-pairs.length);
    // A single row on each side of the collision keeps the matching one-to-one.
    if(fixed.length+pairs.length+extra.length>cap){
      if(pairs.length>1)pairs=split(-take*signIn,variable,0);
      if(fixed.length+pairs.length+extra.length>cap)extra=split(left*signIn,variable,0);
    }
    const slots=fixed.length+pairs.length+extra.length;
    return {fixed,pairs,extra,slots};
  }
  function change(root,w,h,p,idx){
    if(p.subtract)return takeAway(root,w,h,p,idx);
    const {k,count,signIn,cancel}=p,s=p.sides[idx];
    const {fixed,pairs,extra,slots}=changeLayout(w,p,idx);
    const widest=max(slots,changeLayout(w,p,1-idx).slots,4);
    const size=min(49,(w-6)/widest-3,(h-13)/2);
    const base=Array.from({length:slots},(_,i)=>row(w,h,slots,i,size,slots));
    const upper=base.map(pos=>shift(pos,-size-5));
    const mid=base.map((pos,i)=>move(pos,upper[i],.5));
    const old=weights(s),end=s.slice();end[k]+=signIn*count;
    const next=weights(end);
    const initialFrame=layer(root,'bm-initial'),endFrame=layer(root,'bm-end');
    const start=morph(initialFrame,w,h,old,[...fixed,...pairs],base);
    const final=morph(endFrame,w,h,next,[...fixed,...extra],base.slice(0,fixed.length).concat(base.slice(fixed.length+pairs.length)));
    const stay=fixed.map(obj=>tile(root,obj));
    const matched=pairs.map(obj=>({a:tile(root,obj),b:tile(root,block(-obj.n,obj.x)),z:zero(root)}));
    const added=extra.map(obj=>tile(root,obj));
    const settle=cancel ? .77 : .68;
    // Two independent pose lists for the beginning and end are cross-faded
    // only at identical coordinates. This also handles a zero on an empty pan.
    return t=>{
      const first=t<.16, last=t>=settle;
      initialFrame.hidden=!first;endFrame.hidden=!last;
      if(first)start(ease(t,0,.16));
      if(last)final(1-ease(t,settle,.97));
      const visible=!first&&!last;
      const inbound=linear(t,.16,cancel ? .33 : .42);
      const approach=ease(t,.43,.56),vanish=ease(t,.525,.595);
      stay.forEach((el,i)=>draw(el,base[i],+visible));
      function fall(el,i,to){
        const u=unit((inbound-min(.11,.018*i))/.89);
        const y=(to.y+size)*(1-u*u);
        draw(el,shift(to,-y,0.9+u*.1),visible?ease(u,0,.24):0);
      }
      matched.forEach(({a,b,z},j)=>{
        const i=fixed.length+j;
        draw(a,move(base[i],mid[i],approach),visible?1-vanish:0);
        if(t<.42)fall(b,j,upper[i]);
        else draw(b,move(upper[i],mid[i],approach),visible?1-vanish:0);
        draw(z,shift(mid[i],-ease(t,.68,.77)*7,.83+.12*Math.sin(ease(t,.53,.68)*Math.PI)),
          visible?ease(t,.53,.59)*(1-ease(t,.69,.77)):0);
      });
      added.forEach((el,j)=>fall(el,j,base[fixed.length+pairs.length+j]));
    };
  }
  function groups(root,w,h,p,idx){
    const {n,divide}=p,share=p.shares[idx];
    const single=total(share)>3?share.flatMap((v,i)=>v?[block(v,i===0)]:[]):weights(share);
    if(!single.length){
      const z=tile(root,block(0));return ()=>draw(z,stack(w,h,1)[0]);
    }
    // The same group order on both pans makes one share unambiguous.
    const many=Array.from({length:n},()=>single).flat();
    const full=weights(share.map(v=>v*n));
    const source=stack(w,h,many.length);
    const layout=stack(w,h,single.length);
    const sorted=many.map((v,i)=>({v,i})).sort((a,b)=>Number(b.v.x)-Number(a.v.x));
    const flat=Array(many.length);
    sorted.forEach(({i},index)=>flat[i]=source[index]);
    const columns=n===2?1:2,rows=Math.ceil(n/columns);
    const maxItems=max(...p.shares.map(s=>total(s)>3?s.filter(Boolean).length:total(s)));
    const size=min(44,(w/columns-12)/maxItems-2,(h-4)/rows-10);
    const gw=(size+2)*single.length+7,gh=size+8;
    const frames=Array.from({length:n},(_,i)=>{
      const line=Math.floor(i/columns),items=min(n-line*columns,columns);
      const x=w/2+(i%columns-(items-1)/2)*(gw+4),y=h-3-gh/2-(rows-1-line)*(gh+3);
      const box=layer(root,'bm-group');
      Object.assign(box.style,{left:(x-gw/2)+'px',top:(y-gh/2)+'px',width:gw+'px',height:gh+'px'});
      return {box,x,y};
    });
    const arranged=many.map((v,i)=>{
      const {x,y}=frames[Math.floor(i/single.length)];
      return point(x+(i%single.length-(single.length-1)/2)*(size+2),y,size);
    });
    const el=many.map(v=>tile(root,v));
    const joint=layer(root,'bm-joint');
    const bundled=full.length!==many.length||many.some(v=>abs(v.n)>1);
    const transition=bundled?morph(joint,w,h,full,many,flat):null;
    return fraction=>{
      // Multiplication runs the same geometry in reverse, growing extra copies.
      const t=divide?fraction:1-fraction;
      if(p.flip){
        single.forEach((v,i)=>{
          const neg=t<.9?v.n<0:v.n>0;
          el[i].classList.toggle('bm-negative',neg);
          el[i].firstChild.firstChild.nodeValue=(neg?'−':'')+(v.x&&abs(v.n)===1?'':abs(v.n));
        });
      }
      const forming=ease(t,bundled ? 0.12 : .055,.34),focus=ease(t,.56,.78),finish=ease(t,.72,.96);
      const atBundle=bundled&&t<.12;
      joint.hidden=!atBundle;
      if(atBundle)transition(ease(t,0,.12));
      frames.forEach(({box},i)=>{
        box.style.opacity=String(ease(t,.2,.34)*(1-(i?focus:ease(t,.67,.84))));
      });
      el.forEach((node,i)=>{
        const primary=i<single.length,final=layout[i%single.length];
        let pose=move(flat[i],arranged[i],forming);
        if(primary)pose=move(pose,final,finish);
        else pose=divide?shift(pose,focus*4,1-focus*.25):move(pose,final,focus);
        draw(node,pose,atBundle?0:primary?1:1-focus);
      });
    };
  }
  function caption(p,t,language){
    const tr=(ja,en,zh)=>language==='ja'?ja:language==='zh'?zh:en;
    const {kind,n,divide,variable,subtract,shortage,cancel}=p;
    const pair=variable?'x と −x':'＋1 と −1';
    if(p.flip&&t>=.56)return tr('1組分を残し、両辺の符号を変える','Keep one group and reverse both signs','各取一组，两边同时变号');
    if(t>=.96)return tr('両辺を整理しました','Both sides simplified','两边已化简');
    if(kind==='groups'){
      if(divide)return t<.56?tr('両辺を同じ大きさの '+n+' 組に分ける','Make '+n+' equal groups on each side','两边各平均分成 '+n+' 组'):tr('それぞれの1組分を残す','Keep one group on each side','两边各保留一组');
      return t<.69?tr('両辺に同じ組を '+n+' 組ずつ作る','Make '+n+' copies on each side','两边各复制成 '+n+' 组'):tr('それぞれの組をまとめる','Bring the groups together','合并各组');
    }
    if(subtract){
      if(shortage&&t<.45)return tr('足りない分は、合計が 0 のペアを置く','Add zero pairs where needed','在不足的一边补上和为 0 的配对');
      return tr('左右から同じ量を取り除く','Remove the same amount from both sides','从两边减去相同的量');
    }
    if(cancel&&t>=.4&&t<.77)return tr(p.paired.some(v=>v>3)?'正負のペアの合計は 0':pair+' がペアになって 0','Opposite pairs make zero','相反数配对后等于 0');
    if(t>=.75)return tr('残ったおもりをまとめる','Collect the remaining weights','整理剩下的砝码');
    return tr('左右に同じ量をたす','Add the same amount to both sides','两边加上相同的量');
  }
  function create({pans,before,operation,amount,language='ja'}){
    const p=plan(before,operation,amount);
    if(!p||pans.some(el=>el.clientWidth<100||el.clientHeight<1))return null;

    const roots=pans.map(pan=>{
      pan.classList.add('bm-on');
      const root=layer(pan,'bm-scene');root.setAttribute('aria-hidden','true');return root;
    });
    let stages=[],t=0,dead=false;
    function resize(){
      if(dead)return;
      stages=roots.map((root,i)=>{
        root.replaceChildren();
        return (p.kind==='groups'?groups:change)(root,root.clientWidth,root.clientHeight,p,i);
      });
      seek(t);
    }
    function seek(progress){
      t=unit(progress);
      const phase=p.kind==='groups'?(t<.35?'split':t<.72?'groups':'collect'):
        t<.16?'prepare':t<.42?'move':t<.77?'pair':'settle';
      if(!dead)stages.forEach((paint,i)=>{roots[i].dataset.phase=phase;paint(t)});
      return caption(p,t,language);
    }
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
    function destroy(){
      dead=true;observer?.disconnect();
      roots.forEach((root,i)=>{root.remove();pans[i].classList.remove('bm-on')});
    }
    try{resize();roots.forEach(r=>observer?.observe(r))}
    catch(e){destroy();throw e}
    // Hold the teaching pose with lifted stacks or visible zeros, before they fade.
    const pause=p.kind==='groups' ? .47 : p.subtract ? .55 : p.cancel ? .615 : .46;
    return {pause,seek,destroy};
  }
  return {create,canPlay:(...args)=>!!plan(...args)};
})();

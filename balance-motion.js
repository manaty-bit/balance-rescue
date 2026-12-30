/* One operation card per pan. The lesson owns the clock and commits the
   equation only once. No part of the animation depends on the arithmetic. */
window.BalanceMotion=(()=>{
  'use strict';
  // Durations in the slow lesson. Other speeds scale this timeline as a unit.
  const duration=2700;
  function create({pans,operation,label,render,playbackMs}){
    const board=pans[0].closest('.board'),equation=board.querySelector('#equation');
    const cards=pans.map(pan=>{
      const chip=document.createElement('span');
      chip.className='falling';
      chip.dataset.card=operation;
      chip.setAttribute('aria-hidden','true');
      chip.append(render(label));
      board.append(chip);
      return {pan,chip};
    });
    board.classList.add('bm-dropping');
    let dead=false;
    function position(card,scale){
      const {chip,x,y,space}=card;
      const distance=Math.max(0,space-scale*chip.offsetHeight);
      const pose=top=>'translate3d('+x+'px,'+top+'px,0) translateX(-50%) scale('+scale+')';
      const from=pose(y),to=pose(y+distance);
      if(card.from===from&&card.to===to)return;
      card.from=from;card.to=to;
      // The browser interpolates only transform and opacity. Start and finish
      // at rest, with a gentle acceleration and no bounce past the weights.
      const frames=[
        {offset:0,transform:from,opacity:0,easing:'ease-out'},
        {offset:150/duration,transform:from,opacity:1},
        {offset:600/duration,transform:from,opacity:1,easing:'cubic-bezier(.48,0,.6,1)'},
        {offset:1400/duration,transform:to,opacity:1},
        {offset:2200/duration,transform:to,opacity:1,easing:'ease-in-out'},
        {offset:1,transform:to,opacity:0}
      ];
      // Resizing changes the path without restarting either card's clock.
      if(card.motion)card.motion.effect.setKeyframes(frames);
      else card.motion=chip.animate(frames,{duration:playbackMs,fill:'both'});
    }
    function measure(){
      if(dead)return;
      const bounds=board.getBoundingClientRect();
      const top=equation.getBoundingClientRect().bottom+5;
      let scale=1;
      for(const card of cards){
        const {pan,chip}=card,rect=pan.getBoundingClientRect();
        const first=pan.querySelector('.pan-row,.token');
        const bottom=first?.getBoundingClientRect().top??rect.bottom-6;
        card.x=rect.left+rect.width/2-bounds.left-board.clientLeft;
        card.y=top-bounds.top-board.clientTop;
        card.space=Math.max(0,bottom-top-3);
        // Fit fractions and long inputs without pushing the beam down.
        scale=Math.min(scale,(rect.width-6)/chip.offsetWidth,Math.max(.55,card.space*.66/chip.offsetHeight));
      }
      cards.forEach(card=>position(card,scale));
    }
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
    for(const el of [board,equation,...pans,...cards.map(c=>c.chip)])observer?.observe(el);
    measure();
    function destroy(){
      dead=true;observer?.disconnect();
      cards.forEach(({chip,motion})=>{motion.cancel();chip.remove()});
      board.classList.remove('bm-dropping');
    }
    return {destroy};
  }
  return {create,duration};
})();

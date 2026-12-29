/* One operation card per pan. The lesson owns the clock and commits the
   equation only once. No part of the animation depends on the arithmetic. */
window.BalanceMotion=(()=>{
  'use strict';
  // Durations in the slow lesson. Other speeds scale this timeline as a unit.
  const duration=2700;
  function create({pans,operation,label,render}){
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
    let progress=0,dead=false;
    function seek(t){
      progress=Math.min(1,Math.max(0,t));
      // Read for 600 ms, fall for 800, hold for 800, clear for 500.
      const ms=progress*duration;
      const u=Math.min(1,Math.max(0,(ms-600)/800));
      const travel=u*(.4+.6*u);
      for(const {chip,x,y,distance,scale} of cards){
        chip.style.opacity=String(Math.min(1,(duration-ms)/500));
        chip.style.transform='translate3d('+x+'px,'+(y+distance*travel)+'px,0) translateX(-50%) scale('+scale+')';
      }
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
      for(const card of cards){
        card.scale=scale;
        card.distance=Math.max(0,card.space-scale*card.chip.offsetHeight);
      }
      seek(progress);
    }
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
    for(const el of [board,equation,...pans,...cards.map(c=>c.chip)])observer?.observe(el);
    measure();
    function destroy(){
      dead=true;observer?.disconnect();
      cards.forEach(({chip})=>chip.remove());
      board.classList.remove('bm-dropping');
    }
    return {seek,destroy};
  }
  return {create,duration};
})();

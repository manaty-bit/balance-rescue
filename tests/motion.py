"""Run python tests/motion.py with Playwright Chromium (or set CHROME_BIN)."""
from pathlib import Path
from urllib.parse import urlsplit
import argparse, os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CASES = [
    # name, stage, start, operation, keys, expected state, required animated effect
    ('cancel', 1, [1,-3,0,-2], 'add', '3', [1,0,0,1], 'pairs'),
    ('large', 1, [1,-3,0,-2], 'add', '12', [1,9,0,10], None),
    ('zero', 1, [1,2,0,0], 'subtract', '2', [1,0,0,-2], None),
    ('cross', 1, [1,6,0,1], 'subtract', '6', [1,0,0,-5], None),
    ('remove', 1, [1,2,0,6], 'subtract', '2', [1,0,0,4], 'scene'),
    ('nine-short', 1, [1,9,0,4], 'subtract', '9', [1,0,0,-5], 'lift-nine'),
    ('nine-spare', 1, [1,9,0,10], 'subtract', '9', [1,0,0,1], 'lift-nine'),
    ('nine-cancel', 1, [1,9,0,4], 'add', '−9', [1,0,0,-5], 'zero-hold'),
    ('variable', 3, [3,2,1,10], 'subtract', '2x', [1,2,-1,10], None),
    ('divide', 2, [2,0,0,6], 'divide', '2', [1,0,0,3], 'groups'),
    ('multiply', 2, [1,1,0,3], 'multiply', '2', [2,2,0,6], 'scene'),
    ('fraction', 5, [1,2,0,8,4], 'subtract', '1/2', [1,0,0,6,4], None),
    ('uneven', 2, [2,0,0,5], 'divide', '2', [2,0,0,5,2], None),
    ('reduced', 1, [1,-3,0,-2], 'add', '3', [1,0,0,1], 'none'),
]
INJECT = """
    window.motionCase=([stageNo,initial])=>{
      mode='drop';selectStage(stageNo-1);
      history=[{state:initial.slice()}];render();
      if(BalanceDesk.showingSteps())$('showBalance').click();
    };
    window.motionRead=()=>({state:current(),count:history.length,busy:dropping});
"""
# Capture dynamic effects on animation frames, without assuming particular timings.
TRACK = """
([effect,remainder]) => {
 const stats=window.motionStats={phases:[],scenes:0,groups:[0,0],zeros:[0,0],overflow:0,falling:0,holdMs:0};
 const start=performance.now();
 let since=null;
 function visible(scene,selector){
   const box=scene.getBoundingClientRect();
   return [...scene.querySelectorAll(selector)].filter(el=>{
     const r=el.getBoundingClientRect(),style=getComputedStyle(el);
     return r.width>0 && r.height>0 && style.visibility==='visible' && +style.opacity===1 &&
       r.left>=box.left-.5 && r.top>=box.top-.5 && r.right<=box.right+.5 && r.bottom<=box.bottom+.5;
   });
 }
 function lifted(scene,label){
   const tiles=visible(scene,'.bm-tile').map(el=>({label:el.textContent,r:el.getBoundingClientRect()}));
   const [stay,...units]=tiles.sort((a,b)=>b.r.bottom-a.r.bottom);
   return units.length===9 && stay.label===label && units.every(({label,r},i)=>
     label==='1' && r.bottom<stay.r.bottom-1 && tiles.slice(0,i+1).every(({r:b})=>
       r.right<=b.left || b.right<=r.left || r.bottom<=b.top || b.bottom<=r.top));
 }
 function frame(){
   stats.ms=Math.round(performance.now()-start);
   const scenes=[...document.querySelectorAll('.bm-scene')];
   if(effect==='lift-nine' || effect==='zero-hold'){
     const ready=scenes.length===2 && (effect==='lift-nine'
       ? lifted(scenes[0],'x') && lifted(scenes[1],remainder)
       : visible(scenes[0],'.bm-zero').some(el=>el.textContent==='0'));
     if(ready){
       since??=stats.ms;
       stats.holdMs=Math.max(stats.holdMs,stats.ms-since);
     }else since=null;
   }
   stats.scenes=Math.max(stats.scenes,scenes.length);
   stats.falling=Math.max(stats.falling,document.querySelectorAll('.falling').length);
   for(const scene of scenes)if(scene.dataset.phase&&!stats.phases.includes(scene.dataset.phase))stats.phases.push(scene.dataset.phase);
   for(const [i,sel] of ['#left','#right'].entries()){
     const pan=document.querySelector(sel);
     stats.zeros[i]=Math.max(stats.zeros[i],pan.querySelectorAll('.bm-zero').length);
     stats.groups[i]=Math.max(stats.groups[i],pan.querySelectorAll('.bm-group').length);
   }
   stats.overflow=Math.max(stats.overflow,document.documentElement.scrollWidth-innerWidth);
   if(motionRead().busy && stats.ms<6500)requestAnimationFrame(frame);
 }
 const button=document.querySelector('#drop');
 button.click();
 if(motionRead().busy)button.click(); // no second operation while locked
 frame();
}
"""

def local(route):
    target = (ROOT / urlsplit(route.request.url).path.lstrip('/')).resolve()
    if not target.is_relative_to(ROOT) or not target.is_file(): return route.abort()
    if target.name == 'index.html':
        anchor = 'const current = () => history.at(-1).state;'
        html = target.read_text()
        assert html.count(anchor) == 1
        return route.fulfill(content_type='text/html',body=html.replace(anchor,anchor+INJECT))
    return route.fulfill(path=target)

def run(p, case, baseline):
    name,stage,start,op,keys,expected,effect=case
    p.emulate_media(reduced_motion='reduce' if effect=='none' else 'no-preference')
    p.evaluate('args=>motionCase(args)',[stage,start])
    pans=lambda: p.locator('#left,#right').evaluate_all("ns=>ns.map(n=>n.textContent)")
    original=pans()
    p.locator('#cards [data-op="'+op+'"]').tap()
    for k in keys:p.locator('#freeKeys [data-key="'+k+'"]').tap()
    assert p.locator('#drop').is_enabled() and p.locator('#drop').is_visible(), 'operation unavailable'
    assert original==pans() and p.locator('.desk-lift,.bm-scene').count()==0, 'premature change to weights'
    assert p.locator('#deskBoth .desk-change').count()==2, 'missing preview on a side'
    p.evaluate(TRACK,[effect,str(expected[3]).replace('-','−')])
    p.wait_for_function("!motionRead().busy && motionRead().count>1",timeout=7000)
    p.wait_for_timeout(100)
    result=p.evaluate('motionRead()')
    stats=p.evaluate('motionStats')
    print(name,stats,flush=True)
    assert result==dict(state=expected,count=2,busy=False), result
    assert not p.locator('.falling,.bm-scene,.bm-zero,.bm-group,.desk-lift,.desk-busy').count(), 'animation residue'
    assert stats['overflow']<=1, 'horizontal overflow'
    for sel in ['#left','#right']:
        rect=p.locator(sel).bounding_box()
        assert rect and rect['x']>=-1 and rect['x']+rect['width']<=p.viewport_size['width']+1, rect
        assert p.locator(sel+' .token:visible').count(), 'missing final weights'
    p.evaluate("document.querySelector('#showSteps').click()")
    p.wait_for_timeout(60)
    assert p.locator('#history li').count()==2 and '→' not in p.locator('#history').text_content(), 'history'
    eq=p.locator('#history li:last-child .work-equals').evaluate_all("els=>els.map(el=>el.getBoundingClientRect().toJSON())")
    assert len(eq)==2 and eq[1]['y']>eq[0]['y'] and abs(eq[0]['x']-eq[1]['x'])<1, eq
    p.evaluate("document.querySelector('#undo').click();document.querySelector('#showBalance').click()")
    assert p.evaluate('motionRead()')==dict(state=start,count=1,busy=False) and pans()==original, 'undo failed'
    if effect=='none':assert stats['scenes']==stats['falling']==0, 'motion not reduced'
    if not baseline:
        if effect in ('pairs','groups','scene'):assert stats['scenes']>=2, 'missing paired scenes'
        if effect=='pairs':assert min(stats['zeros'])>=1, 'no visible zero stage'
        if effect=='groups':assert min(stats['groups'])>=2, 'missing split groups'
        if effect in ('lift-nine','zero-hold'):
            assert stats['holdMs']>=350, f"{effect} fully visible for only {stats['holdMs']} ms"

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--width',type=int,default=390)
    ap.add_argument('--height',type=int,default=844)
    ap.add_argument('--baseline',action='store_true',help='Only test existing functionality')
    ap.add_argument('--only',nargs='+',choices=[c[0] for c in CASES])
    opt=ap.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN'),)
        page=browser.new_page(viewport={'width':opt.width,'height':opt.height},has_touch=True,locale='ja-JP')
        page.set_default_timeout(4000)
        errors=[]
        page.on('pageerror',lambda e: errors.append('JS: '+str(e)))
        page.route('**/*',local)
        page.goto('http://localhost/index.html?stage=1')
        for case in CASES:
            if opt.only and case[0] not in opt.only:continue
            try:run(page,case,opt.baseline)
            except Exception as err:
                errors.append(f'{case[0]}: {err}')
                print('FAIL',errors[-1],flush=True)
                page.reload()
        browser.close()
        if errors:raise SystemExit('\n'.join(errors))
        print('PASS',opt.width,opt.height)

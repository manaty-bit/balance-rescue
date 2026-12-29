"""Run python tests/motion.py with Playwright Chromium (or set CHROME_BIN)."""
from pathlib import Path
from urllib.parse import urlsplit
import argparse, os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CASES = [
    # name, stage, start, operation, keys, expected state, falling label on each side
    ('cancel', 1, [1,-3,0,-2], 'add', '3', [1,0,0,1], '+3'),
    ('large', 1, [1,-3,0,-2], 'add', '12', [1,9,0,10], '+12'),
    ('hundreds', 1, [1,123,0,127], 'subtract', '123', [1,0,0,4], '−123'),
    ('zero', 1, [1,2,0,0], 'subtract', '2', [1,0,0,-2], '−2'),
    ('cross', 1, [1,6,0,1], 'subtract', '6', [1,0,0,-5], '−6'),
    ('remove', 1, [1,2,0,6], 'subtract', '2', [1,0,0,4], '−2'),
    ('nine-short', 1, [1,9,0,4], 'subtract', '9', [1,0,0,-5], '−9'),
    ('nine-spare', 1, [1,9,0,10], 'subtract', '9', [1,0,0,1], '−9'),
    ('nine-cancel', 1, [1,9,0,4], 'add', '−9', [1,0,0,-5], '+(−9)'),
    ('variable', 3, [3,2,1,10], 'subtract', '2x', [1,2,-1,10], '−2x'),
    ('add-variable', 3, [2,1,-1,7], 'add', 'x', [3,1,0,7], '+x'),
    ('divide', 2, [2,0,0,6], 'divide', '2', [1,0,0,3], '÷2'),
    ('multiply', 2, [1,1,0,3], 'multiply', '2', [2,2,0,6], '×2'),
    ('decimal', 4, [2,1,0,7,2], 'subtract', '0.5', [1,0,0,3], '−0.5'),
    ('fraction', 5, [1,2,0,8,4], 'subtract', '1/2', [1,0,0,6,4], '−1/2'),
    ('grouped', 6, [2,6,0,14,1,0], 'divide', '2', [1,3,0,7], '÷2'),
    ('uneven', 2, [2,0,0,5], 'divide', '2', [2,0,0,5,2], '÷2'),
    ('reduced', 1, [1,-3,0,-2], 'add', '3', [1,0,0,1], None),
    ('off', 1, [1,9,0,4], 'subtract', '9', [1,0,0,-5], None),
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
TRACK = r"""
() => {
 const stats=window.motionStats={overflow:0,falling:0,labels:[],frames:0,descent:0};
 const start=performance.now(), pans=['#left','#right'].map(s=>document.querySelector(s));
 let first;
 function label(el){
   const copy=el.cloneNode(true);
   for(const f of copy.querySelectorAll('mfrac'))
     f.replaceWith([...f.children].map(n=>n.textContent).join('/'));
   return copy.textContent.replace(/\s/g,'');
 }
 function frame(){
   stats.ms=Math.round(performance.now()-start);
   const cards=[...document.querySelectorAll('.falling')];
   stats.falling=Math.max(stats.falling,cards.length);
   if(cards.length===2){
     const rects=cards.map(el=>el.getBoundingClientRect());
     const trays=pans.map(el=>el.getBoundingClientRect());
     const visible=rects.every((r,i)=>{
       const t=trays[i],style=getComputedStyle(cards[i]);
       return r.width>0 && r.height>0 && style.visibility==='visible' && +style.opacity>.75 &&
         r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
         Math.abs((r.left+r.right-t.left-t.right)/2)<3;
     });
     if(visible){
       if(!stats.frames)stats.labels=cards.map(label);
       stats.frames++;
       const y=rects.map((r,i)=>r.top-trays[i].top);
       first??=y;
       stats.descent=Math.max(stats.descent,Math.min(...y.map((v,i)=>v-first[i])));
     }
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
    name,stage,start,op,keys,expected,label=case
    p.emulate_media(reduced_motion='reduce' if name=='reduced' else 'no-preference')
    p.evaluate('args=>motionCase(args)',[stage,start])
    if name=='off':p.locator('[data-speed=off]').evaluate('el=>el.click()')
    pans=lambda: p.locator('#left,#right').evaluate_all("ns=>ns.map(n=>n.textContent)")
    original=pans()
    p.locator('#cards [data-op="'+op+'"]').tap()
    for k in keys:p.locator('#freeKeys [data-key="'+k+'"]').tap()
    assert p.locator('#drop').is_enabled() and p.locator('#drop').is_visible(), 'operation unavailable'
    assert original==pans() and p.locator('.falling,.desk-lift,.bm-scene').count()==0, 'premature change to weights'
    assert p.locator('#deskBoth .desk-change').count()==2, 'missing preview on a side'
    p.evaluate(TRACK)
    if label is None:assert not p.evaluate('motionRead().busy'), 'disabled animation delayed the operation'
    p.wait_for_function("!motionRead().busy && motionRead().count>1",timeout=7000)
    p.wait_for_timeout(100)
    result=p.evaluate('motionRead()')
    stats=p.evaluate('motionStats')
    print(name,stats,flush=True)
    assert result==dict(state=expected,count=2,busy=False), result
    assert not p.locator('.falling,.bm-scene,.desk-lift,.desk-busy').count(), 'animation residue'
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
    if label is None:
        assert stats['falling']==0, 'animation not disabled'
    elif not baseline:
        assert stats['falling']==2 and stats['frames']>=3, 'missing paired cards'
        assert stats['labels']==[label,label], stats['labels']
        assert stats['descent']>=12, 'cards did not descend together'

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

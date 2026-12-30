"""Run CHROME_BIN=/path/to/chromium python tests/pace.py"""
from motion import local, sync_playwright, os

def geometry(page):
    return page.evaluate("""()=>['.board','#equation','.scale','.control-panel'].map(s=>{
      const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)
    })""")

def check(browser,w,h,speed):
    page=browser.new_page(viewport=dict(width=w,height=h),has_touch=True,locale='ja-JP')
    page.set_default_timeout(7000)
    page.route('**/*',local)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://localhost/index.html?stage=0&demo=motion')
    page.wait_for_timeout(300)
    page.locator('#appSettingsLabel').tap()
    page.locator('[data-speed="'+speed+'"]').tap()
    page.locator('#appSettingsLabel').tap()
    page.reload()
    page.wait_for_timeout(300)
    assert page.locator('[data-speed="'+speed+'"]').get_attribute('aria-pressed')=='true'
    initial=geometry(page)
    log=[initial]
    for op,keys in [('add','2'),('divide','−3')]:
        page.locator('#cards [data-op="'+op+'"]').tap()
        for k in keys:page.locator('#freeKeys [data-key="'+k+'"]').tap()
        log.append(geometry(page))
        page.locator('#drop').tap()
        page.wait_for_timeout(600)
        log.append(geometry(page))
        page.wait_for_function('!motionRead().busy')
        page.wait_for_timeout(120)
        log.append(geometry(page))
    assert '−3 × 7 − 2 = −23' in page.locator('#checkWork').text_content()
    solved=page.evaluate('motionRead()')
    assert solved==dict(count=3,busy=False,state=[1,0,0,7])
    page.locator('#againStep').tap()
    expected_cards=[] if speed=='off' else ['÷(−3)']*2
    assert page.locator('.falling').all_text_contents()==expected_cards
    page.wait_for_function('!motionRead().busy')
    assert not page.locator('.falling,.bm-dropping').count()
    assert page.evaluate('motionRead()')==solved
    log.append(geometry(page))
    print(w,h,speed,initial,[r for r in log if r!=initial],errors,flush=True)
    assert not errors and all(r==initial for r in log)
    assert page.locator('#next').bounding_box()['y']+46<=h
    page.locator('#next').tap()
    assert page.locator('#solution').is_hidden()
    page.close()

def check_landing(browser,w,h):
    page=browser.new_page(viewport=dict(width=w,height=h),has_touch=True,locale='ja-JP',is_mobile=True)
    page.route('**/*',local)
    page.goto('http://localhost/index.html?stage=1')
    page.evaluate('document.fonts.ready')
    page.evaluate('motionCase([5,[1,2,0,8,4]])')
    page.locator('#cards [data-op=subtract]').tap()
    for key in '1/2': page.locator(f'#freeKeys [data-key="{key}"]').tap()
    # Seek the actual effects at equal intervals, independent of machine speed.
    frames=page.evaluate("""()=>{
      document.querySelector('#drop').click();
      const cards=[...document.querySelectorAll('.falling')];
      const moves=cards.map(el=>el.getAnimations()[0]);
      moves.forEach(a=>a.pause());
      const samples=Array.from({length:49},(_,i)=>{
        for(const a of moves)a.currentTime=a.effect.getTiming().duration*(600+800*i/48)/2700;
        return cards.map(el=>el.getBoundingClientRect().top);
      });
      for(const a of moves){a.currentTime=0;a.play()}
      return samples;
    }""")
    assert len(frames[0])==2
    for path in zip(*frames):
        steps=[b-a for a,b in zip(path,path[1:])]
        assert min(steps)>=-0.01 and max(steps)>0, steps
        assert max(steps[0],steps[-1])<max(steps)*.1, steps
    beam=page.locator('.scale').bounding_box()['y']
    page.wait_for_function('!motionRead().busy',timeout=7000)
    assert abs(page.locator('.scale').bounding_box()['y']-beam)<1
    page.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN'))
    failures=[]
    for args in [(320,568,'off'),(375,667,'fast'),(1366,768,'normal'),(390,844,'slow')]:
        try: check(b,*args)
        except Exception as err: failures.append((args,str(err)))
    assert not failures,failures
    for w,h in [(320,568),(390,844)]: check_landing(b,w,h)

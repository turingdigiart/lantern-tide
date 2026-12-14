"""Offline real-input exploration, legacy export/import and touch regression."""
import argparse
import json
from pathlib import Path
from datetime import datetime, timedelta
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('game',type=Path)
parser.add_argument('--legacy',type=Path)
parser.add_argument('--shots',type=Path)
a=parser.parse_args()
url=a.game.resolve(strict=True).as_uri()
if a.shots:
    assert Path(__file__).resolve().parents[1] not in a.shots.resolve().parents
    a.shots.mkdir(exist_ok=False)
v1='cn.ttl.tidelight.v1'
v2='cn.ttl.tidelight.v2'
errors=[]

def tick(n=1):
    for _ in range(n):p.clock.fast_forward(95)
    assert not errors,errors

def btn(cmd):
    return p.locator(f'button[data-cmd="{cmd}"]:visible').last

def press(cmd):
    b=btn(cmd)
    b.evaluate("b=>b.scrollIntoView({block:'center'})")
    box=b.bounding_box()
    p.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
    tick(2)

def key(k):
    p.keyboard.press(k)
    tick(2)

def skip():
    while btn('skip').count():key('Escape')

def ledger():
    return json.loads(p.evaluate('k=>localStorage.getItem(k)',v2))['data']

def shot(name):
    if a.shots:p.screenshot(path=a.shots/(name+'.png'),animations='disabled')

def go(cmd):
    for _ in range(20):
        if not p.locator('#speech:visible').count():break
        key('Enter')
    key('m')
    press(cmd)
    for _ in range(170):
        if p.locator('#panelTitle').count() or p.locator('#speech:visible').count() and cmd.startswith('walk/'):break
        tick()
    assert p.locator('#panelTitle').count() or p.locator('#speech:visible').count(),cmd
    tick(3)

def start(target=url):
    global p
    p=browser.new_context(viewport={'width':1366,'height':768},offline=True,accept_downloads=True).new_page()
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.set_default_timeout(2500)
    at=datetime(2026,12,15)
    p.clock.install(time=at)
    p.clock.pause_at(at+timedelta(seconds=3))
    p.goto(target)
    tick(5)

def sail(i):
    key('m');press(f'chart/{i}');press(f'travel/{i}');skip();tick(10)
    assert ledger()['stage']==i

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    start()
    shot('intro')
    key('Enter');shot('ticket')
    tick(100)
    shot('bay')
    go('petGo/6');skip()
    assert ledger()['log']['cottage']
    key('Escape')
    for i in range(6):
        if i and i%2==0:sail(i//2)
        go('petGo/'+str(i))
        if i==0:
            p.keyboard.down('k');tick(7);p.keyboard.up('k');tick(2)
            press('petRetry')
        if i==3:shot('invite')
        for _ in range(3):key('k')
        p.keyboard.down('k');tick(7);p.keyboard.up('k');tick(22)
        assert ledger()['pets']['xp'][i]==0
        if not i:press('petWalk/0')
        if i==3:
            press('petWalk/3');assert ledger()['pets']['active']==3
            press('petWalk/3');assert ledger()['pets']['active']==-1
            key('Escape');key('p');press('petPick/0');press('petWalk/0')
        key('Escape')
    assert ledger()['pets']['xp']==[0]*6
    sail(0)
    go('petGo/6');press('petPick/1');press('petFeed/1');press('petTrain/1');tick(3)
    shot('home')
    key('Escape');tick(92)
    sail(1);sail(0)
    assert ledger()['pets']['active']==0 and ledger()['pets']['xp'][1]>=3
    for i in [0,1,2]:
        if i:sail(i)
        if i==1:
            go('walk/4');skip()
            assert ledger()['log']['news']
        go('walk/1');skip()
        go('walk/2');skip()
        go('walk/0');skip();press('resolve/'+str(i%2));skip()
        go('walk/0');skip()
        if i==1:shot('isle')
        go('walk/3');skip()
        q=ledger()['log']['shores'][i]
        assert q['way']==i%2 and q['after'] and q['finds']==3 and q['secret']
        assert ledger()['unlocked']==0
    key('n');press('journal');press('replay/2secret');skip()
    assert ledger()['log']['shores'][2]['secret']
    key('Escape');key('Escape')
    p.reload();tick(3)
    assert ledger()['stage']==2 and ledger()['pets']['active']==0
    assert p.locator('#stage').inner_text()=='望月礁'
    sail(0);press('objective')
    assert '今晨' in p.locator('#speech').inner_text()
    skip()
    # A fresh trainee and a different companion in the field, no hero attacks.
    go('petGo/6');press('petPick/4');press('petTrain/4')
    press('petPick/5');press('petWalk/5');key('Escape')
    key('m')
    box=p.locator('#chart').bounding_box()
    p.mouse.click(box['x']+box['width']*321/1088,box['y']+box['height']*360/672)
    tick(15);shot('combat')
    tick(116)
    key('p');key('Escape')
    combat=ledger()
    print('Companion only',combat['pets'],combat['isles'][0]['kills'])
    assert combat['pets']['training']==4 and combat['pets']['xp'][4]>=1
    assert combat['pets']['xp'][5]>=1 and combat['isles'][0]['kills']
    p.reload();tick(4)
    assert ledger()['pets']['active']==5 and ledger()['pets']['training']==4
    key('Escape');press('savePanel')
    with p.expect_download() as download:press('export')
    current=download.value.path().read_bytes()
    assert json.loads(current)['data']['version']==2
    p.locator('#loadFile').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':current[:-4]})
    tick(4)
    assert btn('importFile').count() and ledger()['pets']['active']==5
    if a.legacy:
        modern=p
        start(a.legacy.resolve(strict=True).as_uri())
        press('objective');tick(30);key('Escape');press('savePanel')
        with p.expect_download() as d:press('export')
        old=d.value.path().read_bytes()
        assert json.loads(old)['data']['isles'][0]['lights']
        p.close();p=modern
        p.locator('#loadFile').set_input_files({'name':'legacy.json','mimeType':'application/json','buffer':old})
        tick(4);press('confirmImport')
        assert btn('reply/0').count()
        p.reload();tick(4);press('reply/1');skip()
        assert ledger()['log']['decision']==1 and ledger()['version']==2
        assert ledger()['isles']==json.loads(old)['data']['isles']
        p.evaluate('([key,val])=>localStorage.setItem(key,val)',[v1,old.decode()])
        p.evaluate('k=>localStorage.removeItem(k)',v2)
        p.reload();tick(5)
        assert btn('reply/0').count()
        assert p.evaluate('k=>localStorage.getItem(k)',v1)==old.decode()
        press('reply/0');skip()
        assert ledger()['log']['decision']==0
        key('Escape');press('savePanel');press('reset');press('confirmReset')
        assert ledger()['log']['decision']==-1 and ledger()['isles'][0]['lights']==0
        skip()
    else:
        key('Escape')
    other=p.context.new_page()
    other.goto(url)
    other.keyboard.press('d')
    other.reload()
    tick(5)
    assert p.locator('#saveWarn').is_visible()
    other.close();p.close()
    for width,height in [(320,640),(375,812),(568,320)]:
        p=browser.new_page(viewport={'width':width,'height':height},has_touch=True,offline=True)
        p.on('pageerror',lambda e:errors.append(e.stack))
        p.set_default_timeout(3000)
        p.goto(url)
        p.wait_for_timeout(100)
        p.wait_for_timeout(230)
        shot(str(width))
        def unobstructed():
            return p.evaluate("""()=>Array.from(document.querySelectorAll('#lowerLeft button,#guide button:not([hidden])')).every(b=>{
            const r=b.getBoundingClientRect();if(!r.width)return true;
            return [[.1,.3],[.9,.3],[.5,.5]].every(([u,v])=>b.contains(document.elementFromPoint(r.x+r.width*u,r.y+r.height*v)))})""")
        assert unobstructed(),width
        btn('pause').tap()
        p.set_viewport_size({'width':height,'height':width})
        p.wait_for_timeout(250)
        assert p.locator('#world').evaluate("c=>c.getContext('2d').getImageData(5,5,1,1).data.slice(0,3).some(Boolean)")
        btn('resume').tap();btn('pets').tap();btn('cancel').tap()
        p.close()
    browser.close()
    assert not errors,errors
print('PASS exploration, backtracking, companion growth, replay, save conflicts and touch rotation. Legacy import:',bool(a.legacy))

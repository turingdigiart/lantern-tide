"""Offline Chromium acceptance using only input events and normal HUD/save outputs.

Pass a standalone HTML path, optionally --shot <outside-project.png>.
Requires the already provisioned Python Playwright browser runtime.
"""
import argparse, hashlib, json
from datetime import datetime, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('game',type=Path)
parser.add_argument('--shot',type=Path)
args=parser.parse_args()
source=args.game.resolve(strict=True)
assert source.suffix.lower()=='.html'
doc=source.read_text(encoding='utf8')
assert all(x not in doc for x in ('window.testing','TEST_INSERT','<script src=','http://','https://'))
if args.shot:
    assert not args.shot.exists() and args.shot.suffix.lower()=='.png'
    assert Path(__file__).resolve().parents[1] not in args.shot.resolve().parents
errors=[]
network=[]

# Ground positions correspond to the three hand-authored charts (1088 by 672).
relics=[[(134,396),(589,304),(790,508)],[(141,508),(351,150),(947,420)],[(109,335),(676,331),(865,578)]]
chests=[[(301,397),(686,165),(509,566)],[(319,490),(86,175),(640,426)],[(270,326),(551,484),(948,118)]]

def status():
    return page.evaluate("""()=>{
      const txt=id=>document.getElementById(id)?.textContent||'';
      return [txt('panelTitle'),txt('objective'),txt('progress'),txt('near'),txt('hpTxt'),txt('potCount'),
      document.getElementById('bossRail').hidden,txt('lampCool'),txt('stage')];
    }""")
def tick(n=1):
    for _ in range(n):page.clock.fast_forward(95)
    assert not errors,errors
def key(name):
    page.keyboard.press(name)
    tick()
def click(cmd):
    b=page.locator('[data-cmd="'+cmd+'"]:visible').last.bounding_box()
    assert b,(cmd,status())
    page.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2)
    tick()
def chart(point):
    key('m')
    b=page.locator('#chart').bounding_box()
    assert b,status()
    page.mouse.click(b['x']+point[0]/1088*b['width'],b['y']+point[1]/672*b['height'])
    tick()
def heal(hp,pots):
    a,b=map(int,hp.split('/'))
    if a*2<b and int(pots)>0:key('q')
def dispatch():
    key('v')
    key('v')
    page.keyboard.down('d');tick(2);page.keyboard.up('d')
    key('Space')
    key('b')
    click('bagItems')
    click('honey')
    key('Escape')
    assert '35' in page.locator('#shield').text_content()
    page.reload();tick(2)
    assert '35' in page.locator('#shield').text_content()
def trip(goal,where=None):
    # A manual destination, regular mouse chart and held J. No internal API.
    active=False
    for i in range(440):
        title,target,progress,near,hp,pots,safe,cool,stage=status()
        if title:
            page.keyboard.up('j')
            if title=='选择天赋':
                key('1');active=False;continue
            if title=='被浪卷回码头':
                click('retry');active=False;continue
            if title=='归航':
                assert goal=='gate';return
            if title=='找回失物':key('Escape')
            else:key('Enter')
            if title=='阿栗的杂货铺':key('Escape')
            assert title=={'relic':'找回失物','gift':'阿栗的回礼','boss':'航门亮了','chest':'宝箱开了','gate':'离岛'}[goal], (title,goal)
            if status()[0]=='选择天赋':key('1')
            return
        if goal=='lamp' and not target.startswith('点亮'):
            page.keyboard.up('j');return
        heal(hp,pots)
        if goal=='relic' and '失物' in near:
            if '拾取' in near:key('e')
            elif not cool:key('k')
            else:tick()
            continue
        if goal=='lamp' and '点亮' in near and not cool:key('k');continue
        if goal=='boss' and not safe and not cool:key('k');continue
        if not active or i%65==0:
            page.keyboard.up('j');page.keyboard.down('j')
            active=True
            if goal in ('chest','relic'):chart(where)
            elif goal=='gift':click('shopPath')
            else:click('objective')
        tick()
    raise AssertionError((goal,where,status()))
def export():
    key('Escape');click('savePanel')
    with page.expect_download() as download:click('export')
    data=json.loads(download.value.path().read_text(encoding='utf8'))['data']
    click('pause');click('resume')
    return data
def run(all_items):
    dispatch()
    for i in range(3):
        assert status()[-1]==['青螺湾','枫渡','望月礁'][i]
        trip('chest',chests[i][0])
        if all_items:
            for pt in chests[i][1:]:trip('chest',pt)
            for pt in relics[i]:trip('relic',pt)
            trip('gift')
        trip('lamp');trip('boss');trip('gate')
    expected='九件失物，一封家书' if all_items else '迟到的邮船'
    assert expected in page.locator('#panel').inner_text()
    click('resume')
    data=export()
    assert data['cleared'] and data['stage']==2
    for z in data['isles']:
        assert z['boss'] and z['lights']==7
        if all_items:assert z['found']==z['chests']==7 and z['gift']
    if all_items:assert data['skins']&8
    assert not errors and not network
    print(json.dumps({'ending':expected,'level':data['lv'],'islands':data['isles'],'coins':data['coins'],'falls':data['falls']},ensure_ascii=False),flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    try:
        for full in [False,True]:
            page=browser.new_page(viewport={'width':1440,'height':900},offline=True,accept_downloads=True)
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:','ws:','wss:')) else None)
            at=datetime(2026,12,14,1,0)
            page.clock.install(time=at)
            page.clock.pause_at(at+timedelta(seconds=4))
            page.goto(source.as_uri())
            page.set_default_timeout(3000)
            tick(5)
            assert status()[4]=='100 / 100'
            if args.shot and not full:page.screenshot(path=str(args.shot),animations='disabled')
            run(full)
            page.close()
    finally:browser.close()
print(json.dumps({'pass':True,'browser':browser.version,'errors':errors,'network':network,'sha256':hashlib.sha256(source.read_bytes()).hexdigest()}))

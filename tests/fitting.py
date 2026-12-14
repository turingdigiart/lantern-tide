"""Offline wardrobe regression. Optional real v002 export with the late-game kit."""
from pathlib import Path
import argparse
import json
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('game',type=Path)
parser.add_argument('--kit',type=Path,help='v002 JSON with all armor, compass, bell, both initial scarves and full HP')
parser.add_argument('--shots',type=Path)
args=parser.parse_args()
if args.shots:
    assert Path(__file__).resolve().parents[1] not in args.shots.resolve().parents
    args.shots.mkdir(exist_ok=False)
errors=[]

def btn(cmd):
    return page.locator(f'button[data-cmd="{cmd}"]:visible').last

def tap(cmd):
    btn(cmd).tap()

def ledger():
    return page.evaluate("localStorage.getItem('cn.ttl.tidelight.v2')")

def state():
    return json.loads(ledger())['data']

def preview():
    return page.locator('#fitting').evaluate('c=>c.toDataURL()')

def snap(name):
    if args.shots:page.screenshot(path=args.shots/(name+'.png'),animations='disabled')

def start(w,h):
    global page
    page=browser.new_page(viewport={'width':w,'height':h},has_touch=True,offline=True)
    page.on('pageerror',lambda e:errors.append(e.stack))
    page.set_default_timeout(3000)
    page.goto(args.game.resolve(strict=True).as_uri())
    page.wait_for_timeout(350)

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for w,h in [(320,640),(568,320),(390,844)]:
        start(w,h)
        tap('bag')
        initial=ledger()
        for slot in range(3):
            tap('slot/'+str(slot))
            images=set()
            for i in list(range(slot,12,3))+([12] if slot==2 else []):
                tap('item/'+str(i))
                images.add(preview())
                assert not btn('wear/'+str(i)).count() or btn('wear/'+str(i)).is_disabled()
                assert page.locator('.section').evaluate('e=>e.scrollWidth<=e.clientWidth'),(w,i)
            assert len(images)==4+(slot==2),(slot,len(images))
        poses=set()
        for i in range(4):
            tap('pose/'+str(i))
            poses.add(preview())
        assert len(poses)==4 and ledger()==initial
        tap('bagSkin')
        original=ledger()
        tap('try/2')
        assert ledger()==original
        if w==390:snap('03_围巾试穿')
        tap('shopPath')
        assert state()['log']['started']
        page.close()
    print('PASS 13 gear previews, 4 poses, no mutation, no purchase, touch widths 320/568/390')
    if args.kit:
        start(1440,900)
        page.keyboard.press('Escape')
        tap('savePanel')
        page.locator('#loadFile').set_input_files(args.kit)
        tap('confirmImport')
        old=json.loads(args.kit.read_text(encoding='utf8'))['data']
        for k in ('equip','skin','skins','gear','log','isles','coins','hp'):
            assert state()[k]==old[k],k
        tap('bag');tap('slot/1')
        previous=ledger()
        tap('item/7')
        assert ledger()==previous
        summary=page.locator('.fitting').inner_text()
        assert '失去' in summary and '生命将降到' in summary and '25%' in summary and '20' in summary,summary
        snap('01_试穿赤枫甲')
        tap('wear/7')
        assert state()['equip'][1]==7 and state()['hp']==old['hp']-12
        tap('slot/2');tap('item/5')
        summary=page.locator('.fitting').inner_text()
        assert '15%' in summary and '恢复 8' in summary and '-3' in summary,summary
        tap('wear/5')
        page.reload()
        page.wait_for_timeout(1000)
        assert state()['equip']==[old['equip'][0],7,5]
        page.keyboard.down('d');page.wait_for_timeout(720);page.keyboard.up('d')
        page.keyboard.down('s');page.wait_for_timeout(220);page.keyboard.up('s')
        page.wait_for_timeout(250)
        snap('02_装备入场')
        page.keyboard.press('n');tap('next');tap('confirmReset')
        page.keyboard.press('m');tap('chart/1');tap('travel/1')
        page.wait_for_timeout(900)
        tap('bag');tap('bagSkin');tap('try/0');tap('buy/10')
        assert state()['skin']==0 and state()['stage']==1 and not state()['log']['started']
        tap('try/2');tap('shopPath')
        assert btn('travel/0').count()
        print('PASS v002 real import, HP cap, compass to bell, reload, early landing scarf change and chart')
    browser.close()
assert not errors,errors

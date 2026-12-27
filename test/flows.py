"""End-to-end checks against a local build or the same public deployment."""
from pathlib import Path
import argparse, json, csv, threading, sys, time, traceback
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT/'dist'),**kwargs)
    def log_message(self,*args):pass
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.mjs':'text/javascript','.vtt':'text/vtt'}

def run_flow(p,slug,narrow,out,film):
    def element(q):
        return p.locator(q)
    def click(q):
        element(q).click()
    def snap(name,focus=None):
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), (slug,name,'overflow')
        p.evaluate('document.fonts.ready')
        shots=out/('mobile' if narrow else 'desktop')
        shots.mkdir(exist_ok=True,parents=True)
        p.screenshot(path=shots/(name+'.png'),animations='disabled',full_page=True)
        if not narrow and film:
            folder=ROOT/'motion'/slug/'assets'
            folder.mkdir(exist_ok=True,parents=True)
            p.screenshot(path=folder/(name+'.png'),animations='disabled')
            measures[name]={'width':p.viewport_size['width'],'height':p.viewport_size['height']}
            if focus:
                for key,selector in focus.items():
                    measures[name][key]=element(selector).first.bounding_box()
            (folder/'shots.json').write_text(json.dumps(measures,indent=2))
    measures={}
    expect(element('.ticket')).to_have_count(5)
    expect(element('.case h2')).to_have_text('Transport')
    expect(element('mark')).to_have_count(3)
    snap('inbox',{'quote':'blockquote','title':'.case h2','action':'#confirm','clue':'summary','ticket':'.ticket'})
    click('.case summary')
    expect(element('.more')).to_contain_text('example')
    snap('proof',{'proof':'.more','clue':'summary'})
    click('.case summary')
    click('#confirm')
    expect(element('.ticket')).to_have_count(4)
    expect(element('.case h2')).to_have_text('Food')
    snap('assigned',{'alert':'#notice','unknown':'[data-id="5"]'})
    click('[data-id="5"]')
    expect(element('#confirm')).to_be_disabled()
    expect(element('.case h2')).to_have_text('Needs review')
    p.wait_for_function("!document.getElementById('notice').textContent")
    snap('hold',{'quote':'blockquote','choice':'#team','title':'.case h2'})
    element('#team').select_option(label='Companionship')
    expect(element('#confirm')).to_be_enabled()
    snap('choice',{'choice':'#team','confirm':'#confirm'})
    click('#confirm')
    click('[data-tab="reviewed"]')
    expect(element('.ticket')).to_have_count(2)
    click('[data-id="5"]')
    expect(element('.case h2')).to_have_text('Companionship')
    p.wait_for_function("!document.getElementById('notice').textContent")
    snap('handoff',{'export':'#export','assigned':'.case h2','reopen':'#reopen'})
    with p.expect_download() as info:click('#export')
    rows=list(csv.reader(info.value.path().read_text(encoding='utf-8-sig').splitlines()))
    assert len(rows)==6 and rows[1][-1]=='Transport' and rows[-1][-1]=='Companionship'
    snap('export',{'toast':'#notice'})
    click('#reopen')
    expect(element('#confirm')).to_be_disabled()
    click('[data-tab="model"]')
    expect(element('.text-page')).to_contain_text('1 review')
    snap('model',{'training':'.text-page h3'})
    click('#new')
    element('[name="title"]').fill('New request')
    element('[name="message"]').fill('Can you fix a broken window?')
    click('#save')
    expect(element('.case h2')).to_have_text('Repairs')
    expect(element('.ticket')).to_have_count(5)
    click('#edit')
    element('[name="message"]').fill('We need bread and rice')
    click('#save')
    expect(element('.case h2')).to_have_text('Food')
    element('#team').select_option(label='Repairs')
    click('#confirm')
    click('[data-tab="reviewed"]')
    expect(element('.case h2')).to_have_text('Repairs')
    click('#reset')
    click('#samples')
    expect(element('.ticket')).to_have_count(5)
    expect(element('.case h2')).to_have_text('Transport')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('projects',nargs='*')
    parser.add_argument('--url')
    parser.add_argument('--film',action='store_true')
    parser.add_argument('--video',action='store_true')
    parser.add_argument('--desktop',action='store_true')
    parser.add_argument('--engine',default='chromium',choices=['chromium','firefox','webkit'])
    args=parser.parse_args()
    root=args.url
    if not root:
        server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
        threading.Thread(target=server.serve_forever,daemon=True).start()
        root='http://127.0.0.1:'+str(server.server_port)
    root=root.rstrip('/')
    projects=args.projects or [x['slug'] for x in json.loads((ROOT/'dist/catalog.json').read_text(encoding='utf-8'))]
    failures=[]
    with sync_playwright() as playwright:
        browser=getattr(playwright,args.engine).launch()
        for slug in projects:
            for narrow in ([False] if args.desktop else [False,True]):
                device='mobile' if narrow else 'desktop'
                output=ROOT/'private/qa'/('deployed' if args.url else 'local')/slug
                output.mkdir(parents=True,exist_ok=True)
                errors=[]
                context=browser.new_context(viewport={'width':390,'height':844} if narrow else {'width':1584,'height':992}, device_scale_factor=1.5 if args.film and not narrow else 1,has_touch=narrow,reduced_motion='reduce',accept_downloads=True)
                p=context.new_page()
                p.set_default_timeout(6000)
                p.on('pageerror',lambda e:errors.append(str(e)))
                p.on('console',lambda c:errors.append(c.text[:220]) if c.type=='error' else None)
                url=root+'/'+slug+'/'
                try:
                    assert p.goto(url,timeout=25000).ok
                    run_flow(p,slug,narrow,output,args.film)
                    if args.video and not narrow:
                        assert p.goto(url+'watch.html',timeout=25000).ok
                        p.evaluate("document.querySelector('video').muted=true")
                        p.evaluate("document.querySelector('video').play()")
                        p.wait_for_function("document.querySelector('video').currentTime>0.3",timeout=12000)
                        v=p.locator('video')
                        assert v.evaluate('(v)=>v.videoWidth')==1920
                        v.evaluate('(v)=>v.currentTime=v.duration-1.5')
                        p.wait_for_function("document.querySelector('video').ended",timeout=15000)
                        print('Playback OK',slug,round(v.evaluate('(v)=>v.duration'),2))
                    assert not errors,errors
                    print('PASS',slug,args.engine,device,flush=True)
                except Exception as exc:
                    traceback.print_exc(limit=4)
                    if errors:print('Console',errors[:5])
                    p.screenshot(path=output/(device+'-error.png'),full_page=True)
                    failures.append((slug,device))
                finally:context.close()
        browser.close()
    if not args.url:server.shutdown()
    if failures:sys.exit('Failures '+repr(failures))

if __name__=='__main__':main()

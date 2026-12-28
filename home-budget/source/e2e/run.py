"""Browser checks of the built app, served from a sub-folder like GitHub Pages. Usage: python3 e2e/run.py [shots-dir]"""
import functools, http.server, json, os, re, shutil, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/hb-shots'
SITE, SUB = '/tmp/hb-site', 'payroll-app/home-budget'
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
shutil.rmtree(SITE, ignore_errors=True); HOST = os.environ.get('HOST_SITE')  # another site in the parent folder, with its own service worker
if HOST: shutil.copytree(HOST, SITE + '/payroll-app', ignore=shutil.ignore_patterns('.git', 'home-budget'))
shutil.copytree(ROOT + '/dist', f'{SITE}/{SUB}')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()
def serve():
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 4180), functools.partial(Q, directory=SITE)); threading.Thread(target=s.serve_forever, daemon=True).start(); return s
srv = serve(); URL = f'http://localhost:4180/{SUB}/'
done, bad, errors = [], [], []
def check(name, ok, info=''):
    (done if ok else bad).append(name); print('ok  ' if ok else 'FAIL', name, '' if ok else info, flush=True)
with sync_playwright() as pw:
    br = pw.chromium.launch()
    cx = br.new_context(viewport={'width': 390, 'height': 844}, locale='ar', timezone_id='America/New_York', accept_downloads=True, device_scale_factor=2)
    def page():
        p = cx.new_page(); p.on('pageerror', lambda e: errors.append(str(e))); p.on('console', lambda m: m.type == 'error' and errors.append(m.text)); return p
    p = page()
    if HOST:
        p.goto(URL.replace('home-budget/', '')); p.evaluate('navigator.serviceWorker.ready.then(()=>1)'); p.wait_for_timeout(1500); p.evaluate("localStorage.setItem('hb-check-parent','kept')"); errors.clear()
        host_before = p.evaluate("JSON.stringify(Object.entries(localStorage).sort())")
    p.goto(URL); W = lambda t=250: p.wait_for_timeout(t)
    btn = lambda name, **k: p.get_by_role('button', name=name, **k)
    p.set_default_timeout(8000)
    nav = lambda name: (p.locator('.nav').get_by_role('button', name=name).click(), W())
    def go(name): nav('المزيد'); p.locator('.li', has_text=name).first.click(); W()
    bal = lambda: re.sub(r'[^\d.\-−]', '', (nav('الرئيسية'), p.locator('.hero .sum .rw').first.locator('b').inner_text())[1])
    def shot(n, q=None): (q or p).screenshot(path=f'{OUT}/{n}.png')
    def overflow(n, q=None):
        r = (q or p).evaluate("""()=>{const w=innerWidth,o=[...document.querySelectorAll('.app *')].filter(e=>{const b=e.getBoundingClientRect();if(!b.width||e.closest('.seg,.chips,svg,.file'))return false;return b.right>w+1||b.left<-1;}).map(e=>e.className+':'+e.textContent.slice(0,30));
          const cut=[...document.querySelectorAll('.app b,.app span,.app button,.app h1,.app h2,.app p')].filter(e=>getComputedStyle(e).overflow!=='visible'&&!e.closest('.cl,.track,.seg')&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.slice(0,30));
          return [document.documentElement.scrollWidth>w,o.slice(0,4),cut.slice(0,4)]}""")
        check('no overflow: ' + n, not r[0] and not r[1] and not r[2], r)
    # ---------- first run
    p.get_by_text('كم معك الآن؟').wait_for(); check('first run asks for the opening balance', p.get_by_text('كم معك الآن؟').is_visible()); shot('01-first'); overflow('first')
    check('number keyboard for amounts', p.locator('.amtin').get_attribute('inputmode') == 'decimal')
    p.locator('.amtin').fill('٥٠٠'); btn('البدء بهذا الرصيد').click(); W(400)
    check('opening balance', bal() == '500.000', bal()); shot('02-home-empty'); overflow('home empty')
    check('the Arabic font is loaded', p.evaluate("document.fonts.check('600 16px \"IBM Plex Sans Arabic\"','مصروف')&&[...document.fonts].some(f=>f.status==='loaded')"))
    # ---------- the example in the requirements: 18.500 for groceries
    btn('إضافة عملية').click(); p.locator('.amtin').fill('18.500'); p.locator('.cat', has_text='التموين').click(); shot('03-expense'); overflow('expense form')
    btn('حفظ المصروف').click(); W(400); check('expense in 4 taps', bal() == '481.500', bal())
    p.reload(); W(600); check('still there after reopening', bal() == '481.500', bal())
    # ---------- income, debts, bill, items
    btn('إضافة إيراد').click(); p.locator('.amtin').fill('100'); p.locator('.cat', has_text='الحوافز').click(); btn('حفظ الإيراد').click(); W(); check('income', bal() == '581.500', bal())
    btn('إضافة عملية').click(); p.locator('.sheet .seg').get_by_role('button', name='دين جديد').click(); p.locator('.amtin').fill('70'); p.get_by_label('اسم الشخص أو الجهة').fill('أحمد'); btn('شراء بالدين').click(); shot('04-debt'); overflow('debt form'); btn('حفظ الدين').click(); W(); check('credit purchase does not touch the balance', bal() == '581.500', bal())
    nav('الذمم'); btn('تسجيل دفعة').click(); p.locator('.amtin').fill('20'); btn('حفظ السداد').click(); W(); check('repayment', bal() == '561.500', bal())
    nav('الذمم'); shot('05-debts'); overflow('debts'); p.locator('.lst .card button').first.click(); W(); shot('06-debt-sheet'); overflow('debt sheet')
    btn('تعديل').click(); W(); p.get_by_label('اسم الشخص أو الجهة').fill('أحمد علي'); btn('حفظ التعديل').click(); W(); check('debt edited', p.locator('.sheet h2').first.inner_text() == 'أحمد علي'); btn('إغلاق').click()
    go('الفواتير'); btn('إضافة فاتورة').click(); p.get_by_label('اسم الفاتورة').fill('كهرباء'); p.get_by_label('القيمة المتوقعة JOD').fill('35'); shot('07-bill-form'); btn('حفظ الفاتورة').click(); W(); shot('08-bills'); overflow('bills')
    nav('الرئيسية'); check('bill held from the available money', '526.500' in p.locator('.hero .sum').inner_text(), p.locator('.hero .sum').inner_text())
    go('الفواتير'); btn('دفع وتسجيل').click(); p.locator('.amtin').fill('36'); btn('حفظ المصروف').click(); W(); check('bill paid with its real amount', bal() == '525.500', bal())
    btn('إضافة عملية').click(); p.locator('.cat.add').click(); W(); s2 = p.locator('.sheet').nth(1); s2.get_by_label('اسم البند').fill('مدرسة الأولاد'); s2.locator('.icb').nth(5).click(); s2.locator('.swt').nth(4).click(); btn('حفظ البند').click(); W(300)
    check('new item is selected at once', p.locator('.cat[aria-pressed=true]').inner_text().strip() == 'مدرسة الأولاد'); p.locator('.amtin').fill('5.5'); btn('حفظ المصروف').click(); W(); check('new item used', bal() == '520.000', bal())
    btn('إعادة حساب الميزانية').click(); W(300); check('refresh shows its tip', p.locator('.tip').is_visible()); shot('09-home'); overflow('home'); check('refresh changes no record', bal() == '520.000')
    p.locator('.dial').click(); W(); shot('10-why'); overflow('explanation'); btn('تم', exact=True).click(); check('the ring shows the available balance', '520.000' in p.locator('.dial').inner_text(), p.locator('.dial').inner_text())
    nav('العمليات'); shot('11-ops'); overflow('operations'); check('five operations listed', '5' in p.get_by_text('عدد العمليات').inner_text(), p.get_by_text('عدد العمليات').inner_text())
    p.locator('.li', has_text='التموين').click(); W(); shot('12-tx'); overflow('operation'); btn('تعديل').click(); W(); p.locator('.amtin').fill('20'); btn('حفظ التعديل').click(); W(); check('edit an operation', bal() == '518.500', bal())
    nav('العمليات'); p.locator('.li', has_text='التموين').click(); W(); btn('حذف').click(); W(); btn('تأكيد الحذف').click(); W(); check('delete after confirmation', bal() == '538.500', bal())
    btn('تراجع').click(); W(); check('undo', bal() == '518.500', bal())
    nav('الميزانية'); p.get_by_label('المبلغ الشهري').nth(1).fill('80'); W(300); shot('13-budget'); overflow('budget')
    for n, t in (('14-reports', 'التقارير'), ('15-items', 'البنود والتصنيفات'), ('16-settings', 'الإعدادات'), ('17-backup', 'النسخ الاحتياطي')): go(t); shot(n); overflow(t)
    p.reload(); W(600); check('everything reopens', bal() == '518.500', bal()); nav('الميزانية'); check('budget plan reopens', p.get_by_label('المبلغ الشهري').nth(1).input_value() == '80.000')
    # ---------- files
    go('النسخ الاحتياطي')
    with p.expect_download() as d: btn('إنشاء نسخة احتياطية كاملة').click()
    backup = OUT + '/backup.json'; d.value.save_as(backup); W(400); j = json.load(open(backup)); check('backup file', j['counts']['transactions'] == 5 and j['counts']['debts'] == 1, j['counts'])
    go('التقارير')
    for b, f in (('Excel', 'report.xlsx'), ('PDF', 'report.pdf')):
        with p.expect_download(timeout=30000) as d: btn(b, exact=True).click()
        d.value.save_as(f'{OUT}/{f}'); W(500); check(b + ' file', os.path.getsize(f'{OUT}/{f}') > 4000)
    p.locator('.seg').get_by_role('button', name='الذمم').click(); W()
    with p.expect_download(timeout=30000) as d: btn('PDF', exact=True).click()
    d.value.save_as(f'{OUT}/debts.pdf'); W(500)
    go('الفواتير')
    with p.expect_download() as d: btn('إضافة المواعيد للتقويم').click()
    d.value.save_as(f'{OUT}/bills.ics'); check('calendar file', 'BEGIN:VEVENT' in open(f'{OUT}/bills.ics').read())
    # ---------- wipe and restore
    go('الإعدادات'); btn('مسح كل البيانات والبدء من جديد').click(); btn('تأكيد المسح النهائي').click(); W(500); check('wiped', p.get_by_text('كم معك الآن؟').is_visible())
    p.reload(); W(500); check('still empty after reopening', p.get_by_text('كم معك الآن؟').is_visible())
    open(OUT + '/bad.json', 'w').write(open(backup).read().replace('"amount":100000', '"amount":100001'))
    p.locator('input[type=file]').set_input_files(OUT + '/bad.json'); W(400); check('a changed file is refused', p.locator('.err').is_visible()); shot('18-restore-refused')
    p.locator('input[type=file]').set_input_files(backup); W(400); shot('19-restore'); btn('استعادة', exact=True).click(); W(600); check('restored', bal() == '518.500', bal())
    go('النسخ الاحتياطي'); check('safety copy listed after wiping', p.get_by_text('قبل مسح البيانات').is_visible())
    # ---------- second window
    p2 = page(); p2.goto(URL); p2.wait_for_timeout(600); btn('إضافة عملية').click(); p.locator('.amtin').fill('10'); p.locator('.cat', has_text='الوقود').click(); btn('حفظ المصروف').click(); W(600)
    check('another window follows', '508.500' in p2.locator('.hero .sum').inner_text(), p2.locator('.hero .sum').inner_text()); p2.close()
    # ---------- offline
    p.evaluate('navigator.serviceWorker.ready'); W(1500); srv.shutdown(); srv.server_close(); cx.set_offline(True); p.goto(URL); W(900); check('opens with no server and no connection', bal() == '508.500')
    btn('إضافة عملية').click(); p.locator('.amtin').fill('8.5'); p.locator('.cat', has_text='الوقود').click(); btn('حفظ المصروف').click(); W(400); check('saves offline', bal() == '500.000', bal())
    go('التقارير')
    for b in ('PDF', 'Excel'):
        with p.expect_download(timeout=30000) as d: btn(b, exact=True).click()
        W(500); check(b + ' offline', d.value.path().stat().st_size > 4000)
    # ---------- update
    cx.set_offline(False); f = f'{SITE}/{SUB}/index.html'; t = open(f).read(); open(f, 'w').write(t.replace('<title>Home Budget</title>', '<title>Home Budget 2</title>'))
    sw = f'{SITE}/{SUB}/sw.js'; t = open(sw).read(); m = re.search(r'\{url:"index\.html",revision:"([^"]+)"', t) or re.search(r'revision:"([^"]+)",url:"index\.html"', t); open(sw, 'w').write(t.replace(m[1], 'f' * 32)); srv = serve()
    p.goto(URL); p.get_by_text('يتوفر تحديث للتطبيق').wait_for(timeout=15000); shot('20-update'); btn('تحديث', exact=True).click(); p.wait_for_function("document.title==='Home Budget 2'", timeout=15000); W(800)
    check('update keeps the data', bal() == '500.000', bal())
    if HOST:
        p.wait_for_timeout(500); r = p.evaluate("navigator.serviceWorker.getRegistrations().then(l=>l.map(x=>new URL(x.scope).pathname).sort())"); check('each app has its own service worker', r == ['/payroll-app/', '/payroll-app/home-budget/'], r)
        check('this page uses its own', p.evaluate("navigator.serviceWorker.controller?.scriptURL||''").endswith('/home-budget/sw.js'))
        check('the other app storage is untouched', p.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k])=>k!=='hb-reminded').sort())") == host_before)
        check('the other app cache is untouched', p.evaluate("caches.keys().then(k=>k.some(x=>x.startsWith('payroll-')))"))
    # ---------- iPad, computer, dark
    for n, w, h, dark in (('ipad', 834, 1194, False), ('desktop', 1440, 900, False), ('dark', 390, 844, True)):
        p.set_viewport_size({'width': w, 'height': h}); p.emulate_media(color_scheme='dark' if dark else 'light'); nav('الرئيسية'); shot(f'30-{n}-home'); overflow(n + ' home')
        nav('الميزانية'); overflow(n + ' budget'); go('التقارير'); shot(f'31-{n}-reports'); overflow(n + ' reports'); go('الإعدادات'); overflow(n + ' settings')
        btn('إضافة عملية').click(); W(); shot(f'32-{n}-form'); overflow(n + ' form'); btn('إغلاق').click()
    p.set_viewport_size({'width': 320, 'height': 640}); nav('الرئيسية'); overflow('small phone home'); shot('40-small')
    man = p.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json())"); check('manifest', man['display'] == 'standalone' and man['dir'] == 'rtl' and len(man['icons']) == 3)
    cdp = cx.new_cdp_session(p); e = cdp.send('Page.getInstallabilityErrors')['installabilityErrors']; check('installable', not [x for x in e if x['errorId'] != 'in-incognito'], e)
    br.close()
check('no errors in the console', not [e for e in errors if 'ERR_' not in e], errors[:5])
print(f'\n{len(done)} passed, {len(bad)} failed'); sys.exit(bool(bad))

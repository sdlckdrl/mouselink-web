import json
import re
import unittest
from pathlib import Path
from urllib.parse import urlparse
from xml.etree import ElementTree
from collections import Counter
from html.parser import HTMLParser
from unittest.mock import patch

from test_web_locales import LANGS as EXPECTED_LANGS, Page, resolve
from scripts import generate_full_web_locales as generator
from scripts.generate_full_web_locales import (
    HOST, LANGS, NEW, INDEXABLE, STATIC_INDEXABLE, REFERENCE, ROUTES, ROOT, PICK,
    addr, collect, ids, localized_sitemap, render,
)

class Neat(HTMLParser):
    def __init__(self,text):
        super().__init__()
        self.sig=[]
        self.feed(PICK.sub("",text))
    def handle_starttag(self,tag,attrs):
        if tag not in ('link','meta'):
            self.sig.append((tag,dict(attrs).get('id'),dict(attrs).get('class')))
    def handle_startendtag(self,tag,attrs): self.handle_starttag(tag,attrs)

class FullLocaleTests(unittest.TestCase):
    def test_pairing_and_home_actions_match_the_apps(self):
        # The feature page and the interactive tablet should teach the same gesture.
        # First two labels come from Windows, the last one from Android.
        labels = {
            'ko': ('기기 관리', '페어링', '홈 화면으로 이동'),
            'en': ('Device management', 'Pair', 'Go to Home'),
            'ja': ('デバイス管理', 'ペアリング', 'ホーム画面に戻る'),
            'zh': ('设备管理', '配对', '返回主屏幕'),
            'es': ('Gestión de dispositivos', 'Vincular', 'Ir a la pantalla de inicio'),
            'pt-BR': ('Gerenciamento de dispositivos', 'Emparelhar', 'Ir para a tela inicial'),
            'de': ('Geräteverwaltung', 'Koppeln', 'Zum Startbildschirm'),
            'zh-TW': ('裝置管理', '配對', '返回主畫面'),
            'fr': ('Gestion des appareils', 'Associer', 'Afficher l’écran d’accueil'),
            'id': ('Manajemen perangkat', 'Sandingkan', 'Buka layar utama'),
            'ru': ('Управление устройствами', 'Создать пару', 'На главный экран'),
            'it': ('Gestione dispositivi', 'Abbina', 'Torna alla schermata Home'),
            'tr': ('Cihaz yönetimi', 'Eşleştir', 'Ana ekrana dön'),
            'vi': ('Quản lý thiết bị', 'Ghép nối', 'Về màn hình chính'),
        }
        self.assertEqual(set(LANGS), set(labels))
        for lang, (devices, pair, home) in labels.items():
            with self.subTest(lang=lang):
                guide = generator.source(lang, 'guide')
                self.assertIn(f'<span class="path">{devices} → ', guide)
                self.assertIn(f'<strong>{pair}</strong>', guide)
                features = generator.source(lang, 'features')
                card = re.search(r'data-gesture="minimize"[^>]*>(.*?)</article>', features, re.S)
                self.assertIsNotNone(card)
                self.assertIn(f'<h4>{home}</h4>', card[1])
                slug = LANGS[lang][0]
                demo = f'onemouse-demos-{slug}.js' if slug else 'preview-tablet-gesture-demo.js'
                script = (ROOT / 'js' / demo).read_text(encoding='utf8')
                self.assertIn(f'data-action="home">↓→ {home}</button>', script)

    def test_product_names_and_title_separators(self):
        for lang in LANGS:
            with self.subTest(lang=lang):
                self.assertIn('Windows 10, Windows 11', generator.source(lang, 'index'))
                for page in ROUTES + STATIC_INDEXABLE:
                    text = generator.source(lang, page)
                    title = re.search(r'<title>(.*?)</title>', text, re.S)[1]
                    self.assertIn('OneMouse', title, page)
                    self.assertNotRegex(title, r'\bQQ\b|(?:124|126);|□|\ufffd', page)
                    self.assertNotIn('One Mouse', text, page)
                    self.assertNotRegex(text, r'&(?:amp;)?\s+#160;', page)

    def test_windows_downloads_and_hid_guide_match_all_locales(self):
        version = json.loads((ROOT / "latest.json").read_bytes())["pc"]["version"]
        setup = (f"https://github.com/sdlckdrl/mouselink-web/releases/download/v{version}/"
                 f"OneMouse-Setup-{version}-x64.exe")
        self.assertIn(setup, (ROOT / "js/downloads.js").read_text(encoding="utf8"))
        for lang in LANGS:
            with self.subTest(lang=lang):
                pages = {route: Page(generator.source(lang, route)) for route in ("index", "download")}
                for page in pages.values():
                    self.assertEqual([setup], [a["href"] for a in page.tags["a"]
                                               if "data-latest-windows-download" in a])
                    self.assertIn(f"/js/downloads.js?v={version}",
                                  [s.get("src") for s in page.tags["script"]])
                self.assertIn(addr(lang, "guide") + "#bluetooth-hid",
                              [a.get("href") for a in pages["download"].tags["a"]])
                self.assertIn("bluetooth-hid", ids(generator.source(lang, "guide")))

    def test_all_pages_keep_english_structure_and_local_links(self):
        for page in ROUTES:
            english=resolve(addr('en',page)).read_text(encoding='utf8')
            structure=Neat(english).sig
            for lang in NEW:
                with self.subTest(page=page,lang=lang):
                    route=addr(lang,page)
                    html=resolve(route).read_text(encoding='utf8')
                    self.assertEqual(structure,Neat(html).sig)
                    self.assertEqual(ids(english),ids(html))
                    self.assertNotIn('\u2581',html)
                    self.assertNotIn('\ufffd',html)
                    p=Page(html)
                    self.assertEqual(p.tags['html'][0]['lang'],lang)
                    self.assertNotEqual(re.search(r'<title>(.*?)</title>',html)[1],
                                        re.search(r'<title>(.*?)</title>',english)[1])
                    for a in Page(PICK.sub('',html)).tags.get('a',[]):
                        h=a.get('href','')
                        if not h.startswith('/') or h.startswith('//'): continue
                        path=urlparse(h).path or "/"
                        if path.startswith('/en/') and (resolve(path).exists()):
                            self.fail(f'English navigation fallback: {h}')
                        if path.startswith('/'+NEW[lang][0]+'/'):
                            self.assertTrue(resolve(path).exists(),h)
                    for a in p.tags.get('script',[]):
                        asset=urlparse(a.get('src','')).path
                        if asset.startswith('/js/'):
                            self.assertTrue((ROOT/asset[1:]).is_file(),asset)

    def test_reciprocal_languages_and_indexability(self):
        self.assertEqual(EXPECTED_LANGS, {lang: addr(lang, 'index').removeprefix('/') for lang in LANGS})
        loc=[e.text for e in ElementTree.parse(ROOT/'sitemap.xml').iter() if e.tag.endswith('}loc')]
        self.assertEqual(len(loc),len(set(loc)))
        headers=(ROOT/'_headers').read_text(encoding='utf8')
        for page in ROUTES+STATIC_INDEXABLE:
            expected={l:HOST+addr(l,page) for l in LANGS}|{'x-default':HOST+addr('ko',page)}
            for lang in LANGS:
                with self.subTest(page=page,lang=lang):
                    p=Page(resolve(addr(lang,page)).read_text(encoding='utf8'))
                    links={a["hreflang"]:a["href"] for a in p.tags["link"] if a.get("rel")=="alternate" and "hreflang" in a}
                    self.assertEqual(links,expected)
                    canonical=[a['href'] for a in p.tags['link'] if a.get('rel')=='canonical']
                    self.assertEqual(canonical,[HOST+addr(lang,page.removesuffix('-reference'))])
                    if page=='help-reference':
                        self.assertIn(f"location.replace('{addr(lang,'help')}' + location.search + location.hash);",
                                      generator.source(lang,page))
                    opts=[x for x in p.tags['option'] if 'data-language-route' in x]
                    self.assertEqual({a['value']:a['data-language-route'] for a in opts},
                                     {l:addr(l,page) for l in LANGS})
                    self.assertEqual([lang],[o['value'] for o in opts if 'selected' in o])
                    if page in REFERENCE:
                        self.assertNotIn(HOST+addr(lang,page),loc)
                        self.assertIn(addr(lang,page)+'\n  X-Robots-Tag: noindex, follow',headers)
                    if page == 'remote':
                        robots = [a.get('content', '') for a in p.tags['meta'] if a.get('name') == 'robots']
                        self.assertTrue(any('noindex' in content.lower() for content in robots))
                        self.assertNotIn(HOST+addr(lang,page),loc)
                    if page in INDEXABLE+STATIC_INDEXABLE:
                        self.assertIn(HOST+addr(lang,page),loc)
        self.assertEqual(set(loc), {HOST+addr(lang,page) for lang in LANGS for page in INDEXABLE+STATIC_INDEXABLE})

    def test_regional_open_graph_locale_for_added_languages(self):
        source = '<html lang="en"><head><meta property="og:locale" content="en_US"></head></html>'
        expected = {'ru': 'ru_RU', 'it': 'it_IT', 'tr': 'tr_TR', 'vi': 'vi_VN'}
        with patch.object(generator, 'raw_base', return_value=source):
            for language, regional in expected.items():
                with self.subTest(language=language):
                    page = Page(render(language, 'index', {}))
                    self.assertEqual(page.tags['html'][0]['lang'], language)
                    self.assertEqual([regional], [meta['content'] for meta in page.tags['meta']
                                                  if meta.get('property') == 'og:locale'])

    def test_accessibility_labels_distinguish_mac_and_android_in_russian(self):
        guide = generator.source('ru', 'guide')
        for section in ('mac-access', 'account-mac'):
            self.assertIn('Универсальный доступ', guide.split(f'id="{section}"', 1)[1].split('</p>', 1)[0])
        self.assertIn('Специальные возможности', guide.split('id="android-access"', 1)[1].split('</p>', 1)[0])

    def test_localized_contact_draft(self):
        english = Page(generator.source('en', 'contact')).tags['form'][0]
        for lang in LANGS:
            with self.subTest(lang=lang):
                html = generator.source(lang, 'contact')
                form = Page(html).tags['form'][0]
                for name in ('data-subject', 'data-empty', 'data-long', 'data-manual', 'data-copied'):
                    self.assertTrue(form[name].strip())
                    if lang != 'en':
                        self.assertNotEqual(form[name], english[name])
                template = re.search(r'<textarea id="contact-message"[^>]*>(.*?)</textarea>', html, re.S)[1]
                self.assertRegex(template.strip(), r'^[^\n]+\n[^\n]+\n\n[^\n]+$')

    def test_generated_pages_link_to_local_contact(self):
        catalog={k:{lang:k for lang in NEW} for k in collect('privacy')}
        for lang in NEW:
            links=[a.get('href') for a in Page(render(lang,'privacy',catalog)).tags['a']]
            self.assertIn(addr(lang,'contact'),links)
            self.assertNotIn('/en/contact',links)

    def test_sitemap_refresh_preserves_dates_and_standalone_pages(self):
        original=(ROOT/'sitemap.xml').read_text(encoding='utf8')
        self.assertEqual(localized_sitemap(original),original)
        partial=re.sub(r'<url>\s*<loc>'+re.escape(HOST+'/de/features')+r'</loc>.*?</url>','',original,flags=re.S)
        self.assertNotEqual(partial,original)
        refreshed=localized_sitemap(partial)
        self.assertIn(f'<loc>{HOST}/de/features</loc>',refreshed)
        self.assertEqual(localized_sitemap(refreshed),refreshed)

    def test_website_advertising_and_privacy_links(self):
        home=Page(generator.source('ko','index'))
        accounts=[m['content'] for m in home.tags['meta'] if m.get('name')=='google-adsense-account']
        self.assertEqual(len(accounts),1)
        self.assertRegex(accounts[0],r'^ca-pub-\d{16}$')
        rows=[tuple(field.strip() for field in line.split(',')) for line in
              (ROOT/'ads.txt').read_text(encoding='utf8').splitlines() if line.strip()]
        self.assertIn(('google.com',accounts[0].removeprefix('ca-'),'DIRECT','f08c47fec0942fa0'),rows)
        for lang in LANGS:
            with self.subTest(lang=lang):
                html=generator.source(lang,'privacy')
                self.assertEqual(html.count('id="website-advertising"'),1)
                self.assertIn('href="#website-advertising"',html)
                self.assertTrue(all('website-advertising' in opt['data-fragments'].split()
                                    for opt in Page(html).tags['option'] if 'data-language-route' in opt))
                notice=html.split('id="website-advertising">',1)[1].split('</article>',1)[0]
                self.assertIn('AdSense',notice)
                links={link.get('href') for link in Page(notice).tags['a']}
                self.assertLessEqual({'https://adssettings.google.com/partnerads',
                                      'https://optout.aboutads.info/',
                                      'https://policies.google.com/technologies/partner-sites'},links)
                self.assertNotIn('Firebase Authentication',html)
                self.assertIn('Cloudflare Workers',html)

    def test_catalog_rebuild_preserves_privacy_and_interactive_labels(self):
        # Exercise the actual catalog and generator, keeping the checkout read-only.
        outputs={}
        with patch.object(generator,'write',side_effect=outputs.__setitem__), \
             patch.object(generator,'MISSING',Counter()),patch('sys.argv',['generate_full_web_locales.py']):
            generator.main()
        for lang in LANGS:
            with self.subTest(lang=lang):
                path=generator.pagefile(lang,'privacy')
                self.assertEqual(outputs[path],path.read_text(encoding='utf8'))
                path=generator.pagefile(lang,'features')
                def labels(html):
                    return next(tag for tag in Page(html).tags['div'] if 'data-extend-demo' in tag)
                self.assertEqual(labels(outputs[path]),labels(path.read_text(encoding='utf8')))

'use strict';
// Offline test: no Google resources are requested, no real conversions are sent.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'js/ads-conversion.js'), 'utf8');
const CLICK = 'AW-18624044019/u_xECIOwj9QdEPO30bBF';
const VISIT = 'AW-18624044019/_paBCJvzi9QdEPO30bBF';

function mockPage(local = new Map(), session = new Map()) {
  function storage(map) { return { getItem:k=>map.get(k)||null, setItem:(k,v)=>map.set(k,v) }; }
  function el(tag) {
    return {
      tag, children:[], listeners:{}, hidden:false,
      setAttribute(k,v){this[k]=v;}, append(...items){this.children.push(...items);},
      appendChild(item){this.children.push(item);return item;},
      addEventListener(type,fn){this.listeners[type]=fn;},
      focus(){}, click(){this.listeners.click?.({});}
    };
  }
  const footer=el('footer'),head=el('head'),body=el('body'),listeners={};
  const location={hostname:'onemouse.pages.dev', path:[], assign(href){this.path.push(href);}, reload(){this.reloaded=true;}};
  const document={body,head,documentElement:{lang:'ko'},cookie:'',createElement:el,
    querySelector:()=>footer,addEventListener:(type,fn)=>listeners[type]=fn};
  const ctx={console,document,location,localStorage:storage(local),sessionStorage:storage(session), URL,
    setTimeout:()=>1, clearTimeout:()=>{}, addEventListener:()=>{}, window:{}};
  vm.runInNewContext(code,ctx);
  const banner=body.children.find(e=>e.className==='om-ads-consent');
  const buttons=banner.children.at(-1).children;
  const settings=footer.children.find(e=>e.className==='om-ads-settings');
  function calls(){return Array.from(ctx.window.dataLayer||[],args=>Array.from(args));}
  function sends(){return calls().filter(a=>a[0]==='event'&&a[1]==='conversion').map(a=>a[2].send_to);}
  function tags(){return head.children.filter(e=>e.tag==='script');}
  function click(href, options={}) {
    const link={href,target:options.target||'',getAttribute:k=>k==='aria-disabled'&&options.disabled?'true':null,hasAttribute:k=>k==='download' && !!options.download};
    const event={type:'click',button:0,isTrusted:true,target:{closest:()=>link},defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},...options};
    listeners[event.type](event);
    return event;
  }
  return {banner,buttons,settings,click,tags,calls,sends,location,local,session};
}

let p=mockPage();
assert.equal(p.banner.hidden,false);
assert.equal(p.tags().length,0);
p.click('https://play.google.com/store/apps/details?id=com.mouselink.app');
assert.deepEqual(p.sends(),[]);
p.buttons[1].click();
assert.equal(p.banner.hidden,true);
assert.equal(p.tags().length,0);
p.click('https://apps.microsoft.com/detail/9MZHT0262V7Q');
assert.deepEqual(p.sends(),[]);
assert.equal(mockPage(p.local,p.session).tags().length,0);
p.settings.click();
assert.equal(p.banner.hidden,false);
p.buttons[0].click();
assert.equal(p.tags().length,1);
assert.equal(new URL(p.tags()[0].src).hostname,'www.googletagmanager.com');
assert.equal(new URL(p.tags()[0].src).searchParams.get('id'),'AW-18624044019');
assert.equal(p.calls().find(x=>x[0]==='config')[1],'AW-18624044019');
assert.equal(p.banner.hidden,true);
assert.deepEqual(p.sends(),[VISIT]);
assert.equal(p.calls().find(x=>x[0]==='consent'&&x[1]==='default')[2].ad_storage,'denied');
assert.equal(p.calls().find(x=>x[0]==='consent'&&x[1]==='update')[2].ad_personalization,'denied');
assert.equal(p.calls().find(x=>x[0]==='config')[2].send_page_view,false);
const valid=[
  'https://github.com/sdlckdrl/mouselink-web/releases/download/v1.8.3/OneMouse-Setup-1.8.3-x64.exe',
  'https://github.com/sdlckdrl/mouselink-web/releases/download/mac-v1.6.11/OneMouse-macOS-1.6.11-Apple-Silicon.dmg',
  'https://apps.microsoft.com/detail/9MZHT0262V7Q?cid=onemouse_homepage',
  'https://play.google.com/store/apps/details?id=com.mouselink.app',
  'https://apps.samsung.com/appquery/appDetail.as?appId=com.mouselink.app.galaxy'
];
for(const href of valid) {
  const prior=p.sends().length;
  const e=p.click(href);
  assert.equal(p.sends().length,prior+1);
  assert.equal(p.sends().at(-1),CLICK);
  assert.equal(e.defaultPrevented,true);
  p.calls().at(-1)[2].event_callback();
  assert.equal(p.location.path.at(-1),href);
}
for(const href of ['https://onemouse.pages.dev/download','https://play.google.com/store/apps/details?id=other','https://github.com/sdlckdrl/mouselink-web/releases','https://example.com/OneMouse.exe','https://github.com/other/mouselink-web/releases/download/v1/OneMouse-Test.exe']) {
  const prior=p.sends().length;
  assert.equal(p.click(href).defaultPrevented,false);
  assert.equal(p.sends().length,prior);
}
let prior=p.sends().length;
assert.equal(p.click(valid[0],{disabled:true}).defaultPrevented,false);
assert.equal(p.click(valid[0],{isTrusted:false}).defaultPrevented,false);
assert.equal(p.sends().length,prior);
assert.equal(p.click(valid[0],{download:true}).defaultPrevented,false);
assert.equal(p.sends().length,++prior);
assert.equal(p.click(valid[0],{ctrlKey:true}).defaultPrevented,false);
assert.equal(p.sends().length,++prior);
assert.equal(p.click(valid[0],{defaultPrevented:true}).defaultPrevented,true);
assert.equal(p.sends().length,++prior);
assert.equal(p.click(valid[0],{type:'auxclick',button:1}).defaultPrevented,false);
assert.equal(p.sends().length,++prior);
assert.equal(p.click(valid[0],{type:'auxclick',button:2}).defaultPrevented,false);
assert.equal(p.sends().length,prior);
let next=mockPage(p.local,p.session);
assert.equal(next.tags().length,1);
assert.deepEqual(next.sends(),[]);
next.settings.click();next.buttons[1].click();
assert.equal(next.location.reloaded,true);
assert.equal(next.calls().at(-1)[2].ad_storage,'denied');
assert.equal(mockPage(p.local,p.session).tags().length,0);
for(const lang of ['','en','ja','zh','es','pt-br','de','zh-tw','fr','id','ru','it','tr','vi']) {
  for(const page of ['index','features','guide','help','download','compatibility','compare','technical','privacy','terms','licenses','pricing','remote','guide-reference','help-reference','contact']){
    const html=fs.readFileSync(path.join(root,lang,page+'.html'),'utf8');
    assert.equal((html.match(/src="\/js\/ads-conversion\.js\?v=1"/g)||[]).length,1,lang+'/'+page);
    assert.ok(!html.includes('googletagmanager.com/gtag/js'));
  }
  assert.match(fs.readFileSync(path.join(root,lang,'privacy.html'),'utf8'),/Google Ads/);
}
console.log('Consent denied/accepted/revoked, 5 valid links, unrelated links, modifiers, one visit/session, and all 224 pages passed; offline stubs only.');

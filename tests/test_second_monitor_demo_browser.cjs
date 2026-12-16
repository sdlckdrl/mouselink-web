'use strict';
// Run with Node 22+ and Chrome; covers the actual localized feature pages.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'om-extend-qa-')),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{
 try{
  let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  let file=path.resolve(root,'.'+pathname);if(!file.startsWith(root+path.sep))throw Error('invalid path');
  const b=fs.readFileSync(file);res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'}).end(b);
 }catch{res.writeHead(404).end();}
});
let chrome,ws;
function pipe(ws){
 let serial=0;const outstanding=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&outstanding.has(m.id)){const [resolve,reject]=outstanding.get(m.id);outstanding.delete(m.id);m.error?reject(Error(m.error.message)):resolve(m.result);}};
 return (method,params={})=>new Promise((resolve,reject)=>{const id=++serial;outstanding.set(id,[resolve,reject]);ws.send(JSON.stringify({id,method,params}));});
}
async function run(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const executable=process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'google-chrome');
 chrome=spawn(executable,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});chrome.on('error',e=>console.error(e.message));
 let port;for(let i=0;i<100&&!port;i++){await sleep(90);try{port=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\s/)[0]}catch{}}
 assert.ok(port,'Chrome failed to start');const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 const c=pipe(ws);await c('Page.enable');await c('Network.enable');await c('Network.setBlockedURLs',{urls:['https://*']});
 const ev=async expression=>{const o=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(o.exceptionDetails)throw Error(o.exceptionDetails.exception?.description||o.exceptionDetails.text);return o.result.value};
 const until=async(s)=>{for(let i=0;i<95;i++){if(await ev(s))return;await sleep(65)}throw Error('Timed out waiting for '+s+' at '+await ev('location.href'))};

 const locales=['','en','ja','zh','zh-tw','es','pt-br','de','fr','id','ru','it','tr','vi'];
 for(const lang of locales)for (const width of [320,1280]) {
  const mobile=width===320;
  const p=(lang?'/'+lang:'')+'/features.html';
  const q=s=>'document.querySelector('+JSON.stringify('#tablet-display '+s)+')';
  const rect=async(s)=>await ev('(()=>{const r='+q(s)+'.getBoundingClientRect();return {x:Math.round(r.x+r.width*.5),y:Math.round(r.y+r.height*.55),left:r.left,right:r.right,top:r.top,bottom:r.bottom}})()');
  const mode=q('[data-extend-demo]');
  const tablet='[data-extend-screen=tablet]', pc='[data-extend-screen=pc]', doc='.om-extend-doc', title='.om-extend-titlebar', toggle='.om-extend-toggle', move='.om-extend-move', cursor='.om-extend-cursor';
  const cursorVisible=()=>ev(`(()=>{
   const el=${q(cursor)}, svg=el.querySelector('svg'), r=svg.getBoundingClientRect();
   return !el.hasAttribute('hidden') && getComputedStyle(el).display!=='none' && r.width>=20 && r.height>=24;
  })()`);
  await c('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile});
  await c('Emulation.setTouchEmulationEnabled',{enabled:mobile});
  await c('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+p+'#tablet-display'});
  await until("location.pathname==="+JSON.stringify(p)+" && document.readyState==='complete' && !!"+mode);
  await ev(q('.om-extend-stage')+'.scrollIntoView({block:"center",behavior:"instant"})');
  await until(q(doc)+'.hasAttribute("data-positioned")');
  const capture=async state=>{
   if(lang||!process.env.OM_EXTEND_QA_DIR)return;
   const clip=await ev(`(()=>{const r=${q('.om-extend-stage')}.getBoundingClientRect();
     return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()`);
   const {data}=await c('Page.captureScreenshot',{format:'png',clip,captureBeyondViewport:false});
   fs.writeFileSync(path.join(process.env.OM_EXTEND_QA_DIR,`om-plane-${width}-${state}.png`),Buffer.from(data,'base64'));
  };
  await capture('initial');
  assert.equal(await cursorVisible(),true,'cursor is visible before the first interaction');
  assert.equal(await ev(q(cursor)+'.dataset.side'),'pc');
  let T=await rect(tablet), P=await rect(pc);
  assert.ok(T.left>=P.right&&T.right<=width,lang+' both screens visible');
  assert.equal(await ev(q('.om-extend-android')+'.hidden'),false);
  assert.equal(await ev(q('[data-extend-windows]')+'.hidden'),true);
  assert.equal(await ev(mode+'.dataset.windowSide'),'pc');
  let touchId=0;
  const stageBounds=async()=>await ev(`(()=>{const r=${q('.om-extend-stage')}.getBoundingClientRect();return {left:r.left,top:r.top,width:r.width,height:r.height};})()`);
  const cursorPoint=async()=>await ev(`(()=>{
   const el=${q(cursor)},r=el.parentElement.getBoundingClientRect();
   return {x:r.left+parseFloat(el.style.left)*r.width/100,y:r.top+parseFloat(el.style.top)*r.height/100};
  })()`);
  const touchSwipe=async(a,b,hold=false,expectTouchCursor=false)=>{
   const r=await stageBounds();
   const dx=(b.x-a.x)/1.25,dy=(b.y-a.y)/1.25;
   const x=r.left+r.width*.5-dx*.5,y=r.top+r.height*.5-dy*.5,id=++touchId;
   await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id}]});
   if(hold)await sleep(310);
   for(let i=1;i<=8;i++)await c('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/8,y:y+dy*i/8,id}]});
   if(expectTouchCursor)assert.equal(await cursorVisible(),true,'cursor visible during touch drag');
   await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const steer=async target=>{
   const from=await cursorPoint();
   if(Math.hypot(target.x-from.x,target.y-from.y)>6.5)await touchSwipe(from,target);
  };
  const tap=async({x,y})=>{if(mobile){
   await steer({x,y});
   const r=await stageBounds();
   // Tap away from the button: the virtual pointer, not the contact, clicks it.
   await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.left+r.width*.9,y:r.top+r.height*.83,id:++touchId}]});
   await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   await c('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
   await c('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1});
  }};
  const drag=async(a,b,expectTouchCursor)=>{
   if(mobile){
    await steer(a);
    await touchSwipe(await cursorPoint(),b,true,expectTouchCursor);
   }else{
    const steps=[a,...Array.from({length:7},(_,i)=>({x:Math.round(a.x+(b.x-a.x)*(i+1)/8),y:Math.round(a.y+(b.y-a.y)*(i+1)/8)})),b];
    await c('Input.dispatchMouseEvent',{type:'mousePressed',x:a.x,y:a.y,button:'left',buttons:1,clickCount:1});
    for(const {x,y} of steps.slice(1)) await c('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,button:'left',buttons:1});
    await c('Input.dispatchMouseEvent',{type:'mouseReleased',x:b.x,y:b.y,button:'left',buttons:0,clickCount:1});
   }
  };
  if(mobile){
   assert.equal(await ev(q('.om-extend-stage')+'.hasAttribute("data-om-trackpad")'),true);
   const before=await rect(pc+' '+title);
   await steer({x:before.x,y:before.y});
   await touchSwipe(await cursorPoint(),{x:before.x+15,y:before.y-10});
   assert.deepEqual(await rect(pc+' '+title),before,'short gesture over a title moves only the cursor');
  }
  await tap(await rect(toggle));
  await until(mode+'.dataset.enabled==="true"');
  assert.equal(await ev(q('.om-extend-android')+'.hidden'),true);
  assert.equal(await ev(q('[data-extend-windows]')+'.hidden'),false);
  assert.equal(await cursorVisible(),true,'cursor is visible after enabling extension');
  if(!mobile){
   const crossingY=Math.round(T.top+(P.bottom-T.top)*.48);
   await c('Input.dispatchMouseEvent',{type:'mouseMoved',x:P.x,y:crossingY});
   assert.equal(await ev(q(cursor)+'.dataset.side'),'pc');
   await c('Input.dispatchMouseEvent',{type:'mouseMoved',x:Math.floor(P.right+(T.right-T.left)*.06),y:crossingY});
   assert.equal(await cursorVisible(),false);
   await c('Input.dispatchMouseEvent',{type:'mouseMoved',x:T.x,y:T.y});
   assert.equal(await ev(q(cursor)+'.dataset.side'),'tablet');
  }
  const splitAt={x:Math.round(T.left+(T.right-T.left)*.04),y:Math.round(T.top+(P.bottom-T.top)*.53)};
  await drag(await rect(pc+' '+title),splitAt);
  assert.equal(await ev(mode+'.dataset.windowSide'),'split',lang+' '+width+' drop across both screens');
  await capture('split');
  T=await rect(tablet); P=await rect(pc);
  const tabHalf=await rect(tablet+' '+title);
  for(const side of [pc,tablet]){
   const aligned=await ev(`(()=>{
    const screen=${q(side)}, scene=screen.querySelector('.om-extend-scene');
    const m=new DOMMatrix(getComputedStyle(scene).transform);
    const corners=getComputedStyle(screen).clipPath.match(/[-.0-9]+%/g).map(parseFloat);
    const w=screen.getBoundingClientRect().width,h=screen.getBoundingClientRect().height;
    const projected=[[0,0],[w,0],[w,h],[0,h]].every(([x,y],i)=>{
     const p=m.transformPoint({x,y});
     return Math.hypot(p.x/p.w-w*corners[2*i]/100,p.y/p.w-h*corners[2*i+1]/100)<.2;
    });
    return projected && !!scene.querySelector('.om-extend-doc .om-extend-titlebar')
     && !!scene.querySelector('.om-extend-taskbar i')
     && !!scene.querySelector(screen.dataset.extendScreen==='pc'?'.om-extend-app button':'.om-extend-android .om-extend-dock i')
     && ['.om-extend-doc','.om-extend-taskbar'].every(s=>getComputedStyle(scene.querySelector(s)).transform==='none');
   })()`);
   assert.ok(aligned,'document, app and icons share the projection of all four glass corners');
  }
  const grabVisibleX=Math.round(splitAt.x +(tabHalf.right-splitAt.x)*.54);
  assert.equal(await ev('document.elementFromPoint('+grabVisibleX+','+tabHalf.y+')?.closest("[data-extend-screen]")?.dataset.extendScreen'),'tablet');
  const target={x:Math.round(T.left+(T.right-T.left)*.14+grabVisibleX-tabHalf.left),y:T.y};
  await sleep(110);
  await drag({x:grabVisibleX,y:tabHalf.y},target,true);
  assert.equal(await ev(mode+'.dataset.windowSide'),'tablet',lang+' '+width+' drag remaining part to tablet');
  assert.equal(await cursorVisible(),true,'cursor stays visible after releasing within the tablet');
  assert.equal(await ev(q(cursor)+'.dataset.side'),'tablet');
  const rest=await rect(tablet+' '+title);
  await drag({x:Math.round(Math.min(rest.right-8,T.right-12)),y:rest.y},{x:P.x,y:Math.round(P.bottom-(P.bottom-P.top)*.35)});
  assert.equal(await ev(mode+'.dataset.windowSide'),'pc',lang+' '+width+' drag back');
  await ev(q(move)+'.click()'); assert.equal(await ev(mode+'.dataset.windowSide'),'tablet');
  const off = await rect(toggle);
  const offHit = await ev('document.elementFromPoint('+off.x+','+off.y+')?.outerHTML.slice(0,260)');
  assert.match(offHit || '', /om-extend-toggle/);
  await sleep(350);
  await tap(off);
  await until(mode+'.dataset.enabled==="false"');
  assert.equal(await ev(mode+'.dataset.windowSide'),'pc');
  assert.equal(await ev(q('.om-extend-android')+'.hidden'),false);
  assert.equal(await ev(q(move)+'.disabled'),true);
  await ev(q('.example-actions a')+'.click()');
  await until('location.hash==="#second-monitor-setup" && document.querySelector("#second-monitor-setup").open');
  assert.equal(await ev('document.querySelectorAll("#second-monitor-setup>.panel>ol>li").length'),3);
  console.log((lang||'ko')+' '+width+'px: turn on, transfer and return window, split & reset PASS');
 }

}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{ws?.close();chrome?.kill();server.closeAllConnections();server.close();await sleep(300);if(profile.startsWith(path.join(os.tmpdir(),'om-extend-qa-')))try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:2})}catch{}});

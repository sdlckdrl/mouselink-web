(() => {
  'use strict';
  for (const root of document.querySelectorAll('[data-extend-demo]')) {
    const q = (s) => root.querySelector(s);
    const stage = q('.om-extend-stage'), pc = q('[data-extend-screen=pc]'), tablet = q('[data-extend-screen=tablet]');
    const android = q('.om-extend-android'), win = q('[data-extend-windows]'), toggle = q('.om-extend-toggle');
    const pcDoc = pc.querySelector('.om-extend-doc'), tabDoc = pcDoc.cloneNode(true);
    const move = q('.om-extend-move'), status = q('.om-extend-status'), cursor = q('.om-extend-cursor'), copy = root.dataset;
    tablet.append(tabDoc);
    const screens = {pc,tablet}, docs = {pc:pcDoc,tablet:tabDoc};
    // Four corners of the active glass, as fractions of the desk photo.
    const glass = {
      pc:[[.0897,.1429],[.5527,.0968],[.5490,.5820],[.0876,.5519]],
      tablet:[[.5922,.3630],[.9635,.3614],[.9342,.7706],[.5572,.7222]]
    };
    const scenes = {};
    for(const [side,screen] of Object.entries(screens)){
      const corners=glass[side];
      const xs=corners.map(p=>p[0]), ys=corners.map(p=>p[1]);
      const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
      const local=corners.map(([a,b])=>[(a-x)/w,(b-y)/h]);
      Object.assign(screen.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%',
        clipPath:'polygon('+local.map(([a,b])=>a*100+'% '+b*100+'%').join(',')+')'});
      const scene=document.createElement('div');
      scene.className='om-extend-scene';
      scene.append(...screen.children);
      screen.append(scene);
      scenes[side]={scene,local};
    }
    const titles = Object.fromEntries(Object.entries(docs).map(([side,doc])=>[side,doc.querySelector('.om-extend-titlebar')]));
    let enabled=false, cursorSide='pc', docSide='pc', owner='pc', drag=null, position=null, width=0;
    const activeSides=()=>enabled?['pc','tablet']:['pc'];
    const rect=(el)=>el.getBoundingClientRect();
    const note=(s)=>{if(status.textContent!==s)status.textContent=s;};
    function sideAt(x,y) {
      const side=document.elementFromPoint(x,y)?.closest('[data-extend-screen]')?.dataset.extendScreen;
      return side && (side==='pc' || enabled) ? side : null;
    }
    function point(x,y,touch=false) {
      const r=rect(stage), side=sideAt(x,y);
      // Keep the simulated pointer on the same display, but above the finger
      // when there is room. Use the true contact point for hit-testing.
      const offset=touch&&side&&sideAt(x-13,y-22)===side;
      cursor.hidden=!side;
      if(!side)return;
      cursor.style.left=x-r.left-(offset?13:0)+'px';
      cursor.style.top=y-r.top-(offset?22:0)+'px';
      cursor.dataset.side=side;
      if(cursorSide!==side){
        cursorSide=side;
        if(!drag)note(side==='pc'?copy.pcCursor:copy.tabletCursor);
      }
    }
    const projection={};
    const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
    function calibrate(side){
      const s=rect(screens[side]), {scene,local}=scenes[side], {width:w,height:h}=s;
      const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=local;
      const dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,
        dx3=x0-x1+x2-x3,dy3=y0-y1+y2-y3,det=dx1*dy2-dx2*dy1;
      const g=(dx3*dy2-dx2*dy3)/det,k=(dx1*dy3-dx3*dy1)/det;
      const a=x1-x0+g*x1,b=x3-x0+k*x3,c=y1-y0+g*y1,d=y3-y0+k*y3;
      const m=new DOMMatrix([a,c*h/w,0,g/w,b*w/h,d,0,k/h,0,0,1,0,x0*w,y0*h,0,1]);
      const inv=m.inverse();
      const map=(matrix,x,y)=>{
        const p=matrix.transformPoint({x,y});
        return [p.x/p.w,p.y/p.w];
      };
      scene.style.transform=m.toString();
      return {
        toScreen:(x,y)=>{const [u,v]=map(m,x,y);return [u+s.left,v+s.top];},
        fromScreen:(x,y)=>map(inv,x-s.left,y-s.top)
      };
    }
    const docWidth=()=>Math.round(Math.min(rect(pc).width*.65,rect(tablet).width*.77));
    function draw() {
      const r=rect(stage);
      if(!r.width||!r.height||!position)return;
      width=docWidth();
      const left=r.left+position.x*r.width, top=r.top+position.y*r.height;
      const seam=(rect(pc).right+rect(tablet).left)/2;
      // Anchor both copies at the same point along the titlebar. Only the
      // photographed glass on each side can show its portion of the window.
      const pivot=clamp(seam-left,0,width);
      for(const [side,doc] of Object.entries(docs)){
        const p=calibrate(side);
        const [x,y]=p.fromScreen(left+pivot,top);
        projection[side]={...p,x:x-pivot,y};
        doc.style.width=width+'px';
        doc.style.left=(x-pivot)+'px';
        doc.style.top=y+'px';
        doc.dataset.positioned='';
      }
    }
    function park(side){
      const s=rect(screens[side]), r=rect(stage);
      if(!r.width||!r.height)return;
      calibrate('pc');
      const a=rect(q('.om-extend-app'));
      const top=side==='pc'?Math.max(a.bottom+3,s.top+s.height*.46):s.top+s.height*.25;
      position={x:(s.left+s.width*.49-docWidth()*.5-r.left)/r.width,y:(top-r.top)/r.height};
      draw();
    }
    function visibleTitle() {
      const n={pc:0,tablet:0};
      for(const side of activeSides()){
        const p=projection[side];
        if(!p)continue;
        for(let i=0;i<32;i++){
          const [x,y]=p.toScreen(p.x+width*(i+.5)/32,p.y+titles[side].offsetHeight*.55);
          if(sideAt(x,y)===side)n[side]++;
        }
      }
      return n;
    }
    function announce() {note(docSide==='split'?copy.split:docSide==='pc'?copy.pcWindow:copy.tabletWindow);}
    function settle(side,announceChange=true) {
      const prevFocus=document.activeElement, focused=Object.values(titles).includes(prevFocus);
      docSide=side;
      const n=side==='split'?visibleTitle():null;
      owner=side==='split'?(n.pc>=n.tablet?'pc':'tablet'):side;
      root.dataset.windowSide=side;
      titles.pc.tabIndex=owner==='pc'?0:-1;
      titles.tablet.tabIndex=owner==='tablet'?0:-1;
      if(focused&&prevFocus!==titles[owner])titles[owner].focus({preventScroll:true});
      move.textContent=side==='tablet'?copy.toPc:copy.toTablet;
      if(announceChange)announce();
    }
    function parkCursor(side) {
      const r=rect(screens[side]), bounds=rect(stage);
      if(!r.width||!r.height)return;
      // Idle pointers should appear even when the demo initializes offscreen.
      cursorSide=side;
      cursor.dataset.side=side;
      cursor.style.left=(r.left-bounds.left+r.width*.77)+'px';
      cursor.style.top=(r.top-bounds.top+r.height*.67)+'px';
      cursor.hidden=false;
    }
    function setMode(on) {
      enabled=on;
      root.dataset.enabled=String(on);
      toggle.setAttribute('aria-pressed',String(on));
      toggle.textContent=on?copy.stop:copy.start;
      android.hidden=on;
      win.hidden=!on;
      tabDoc.hidden=!on;
      move.disabled=!on;
      if(!on){drag=null;park('pc');settle('pc',false);}
      parkCursor('pc');
      note(on?copy.connected:copy.initial);
    }
    toggle.addEventListener('click',()=>setMode(!enabled));
    move.addEventListener('click',()=>{
      if(!enabled)return;
      const side=docSide==='tablet'?'pc':'tablet';
      park(side);settle(side);
      parkCursor(side);
    });
    function follow(e) {
      const r=rect(stage);
      position={x:drag.previous.x+(e.clientX-drag.startX)/r.width,y:drag.previous.y+(e.clientY-drag.startY)/r.height};
      draw();
    }
    stage.addEventListener('pointermove',(e)=>{
      if(drag&&e.pointerId!==drag.id)return;
      if(!drag&&e.pointerType==='touch'&&!enabled)return;
      root.dataset.tracking=String(e.pointerType==='mouse');
      if(drag)follow(e);
      point(e.clientX,e.clientY,e.pointerType==='touch');
    });
    stage.addEventListener('pointerdown',(e)=>{
      if(!enabled||e.target.closest('button'))return;
      point(e.clientX,e.clientY,e.pointerType==='touch');
      if(e.pointerType!=='mouse')stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointerleave',(e)=>{
      if(!drag&&e.pointerType==='mouse'){cursor.hidden=true;root.dataset.tracking='false';}
    });
    for(const [side,title] of Object.entries(titles)){
      title.addEventListener('pointerdown',(e)=>{
        if(!e.isPrimary||e.button!==0||drag||(!enabled&&side==='tablet'))return;
        drag={id:e.pointerId,previous:{...position},startX:e.clientX,startY:e.clientY};
        title.setPointerCapture(e.pointerId);
        point(e.clientX,e.clientY,e.pointerType==='touch');
      });
      const end=(e)=>{
        if(!drag||e.pointerId!==drag.id)return;
        const previous=drag.previous;
        if(e.type==='pointerup'){
          follow(e);
          point(e.clientX,e.clientY,e.pointerType==='touch');
        }
        drag=null;
        const n=visibleTitle();
        if(e.type!=='pointerup'||Math.max(n.pc,n.tablet)<5){position=previous;draw();}
        else settle(n.pc>0&&n.tablet>0?'split':n.tablet?'tablet':'pc',enabled);
        if(e.type!=='pointerup'||(e.pointerType==='touch'&&cursor.hidden))parkCursor(owner);
      };
      for(const type of ['pointerup','pointercancel','lostpointercapture'])title.addEventListener(type,end);
      title.addEventListener('keydown',(e)=>{
        if(!enabled||!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();
        const to=e.key==='ArrowLeft'?'pc':'tablet';
        park(to);settle(to);parkCursor(to);
      });
    }
    new ResizeObserver(()=>{
      if(drag)return;
      if(docSide==='split')draw();
      else park(docSide);
      if(!cursor.hidden&&root.dataset.tracking!=='true')parkCursor(owner);
    }).observe(stage);
    setMode(false);
  }
})();

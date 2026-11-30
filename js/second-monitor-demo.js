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
    const titles = Object.fromEntries(Object.entries(docs).map(([side,doc])=>[side,doc.querySelector('.om-extend-titlebar')]));
    let enabled=false, cursorSide='pc', docSide='pc', owner='pc', drag=null, position=null, width=0;
    const activeSides=()=>enabled?['pc','tablet']:['pc'];
    const rect=(el)=>el.getBoundingClientRect();
    const note=(s)=>{if(status.textContent!==s)status.textContent=s;};
    function sideAt(x,y) {
      const side=document.elementFromPoint(x,y)?.closest('[data-extend-screen]')?.dataset.extendScreen;
      return side && (side==='pc' || enabled) ? side : null;
    }
    function point(x,y) {
      const r=rect(stage), side=sideAt(x,y);
      cursor.hidden=!side;
      if(!side)return;
      cursor.style.left=x-r.left+'px';
      cursor.style.top=y-r.top+'px';
      cursor.dataset.side=side;
      if(cursorSide!==side){
        cursorSide=side;
        if(!drag)note(side==='pc'?copy.pcCursor:copy.tabletCursor);
      }
    }
    const planes={pc:.037,tablet:.069};
    const projection={};
    const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
    function draw() {
      const r=rect(stage);
      if(!r.width||!r.height||!position)return;
      width=Math.round(Math.min(rect(pc).width*.65,rect(tablet).width*.77));
      const left=r.left+position.x*r.width, top=r.top+position.y*r.height;
      const seam=(rect(pc).right+rect(tablet).left)/2;
      // Align each fragment with its photographed screen, sharing a reference
      // point at the bezel so the two copies are still recognizably one window.
      const pivot=clamp(seam-left,0,width);
      for(const [side,doc] of Object.entries(docs)) {
        const s=rect(screens[side]);
        const slope=planes[side];
        projection[side]={pivot,slope};
        doc.style.width=width+'px';
        doc.style.left=(left-s.left)+'px';
        doc.style.top=(top-s.top)+'px';
        doc.style.transformOrigin=pivot+'px 0';
        doc.style.transform='matrix(1,'+slope+',0,1,0,0)';
        doc.dataset.positioned='';
      }
    }
    function park(side){
      const s=rect(screens[side]), r=rect(stage);
      if(!r.width||!r.height)return;
      const a=rect(q('.om-extend-app'));
      const w=Math.round(Math.min(rect(pc).width*.65,rect(tablet).width*.77));
      const top=side==='pc'?Math.max(a.bottom+3,s.top+s.height*.46):s.top+s.height*.25;
      position={x:(s.left+s.width*.49-w*.5-r.left)/r.width,y:(top-r.top)/r.height};
      draw();
    }
    function visibleTitle() {
      const r=rect(stage);
      const x=r.left+position.x*r.width, y=r.top+position.y*r.height+titles.pc.offsetHeight*.55;
      const n={pc:0,tablet:0};
      // Sample across the shared titlebar against the true polygon-shaped screens.
      for(let i=0;i<32;i++){
        const local=width*(i+.5)/32;
        for(const s of activeSides()){
          const p=projection[s];
          if(p&&sideAt(x+local,y+(local-p.pivot)*p.slope)===s)n[s]++;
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
    function setMode(on) {
      enabled=on;
      root.dataset.enabled=String(on);
      toggle.setAttribute('aria-pressed',String(on));
      toggle.textContent=on?copy.stop:copy.start;
      android.hidden=on;
      win.hidden=!on;
      tabDoc.hidden=!on;
      move.disabled=!on;
      if(!on){drag=null;cursorSide='pc';cursor.hidden=true;park('pc');settle('pc',false);}
      note(on?copy.connected:copy.initial);
    }
    toggle.addEventListener('click',()=>setMode(!enabled));
    move.addEventListener('click',()=>{
      if(!enabled)return;
      const side=docSide==='tablet'?'pc':'tablet';
      park(side);settle(side);
      const r=rect(screens[side]);cursorSide=side;point(r.left+r.width*.73,r.top+r.height*.62);
    });
    function follow(e) {
      const r=rect(stage);
      position={x:(e.clientX-r.left-drag.fx*width)/r.width,y:(e.clientY-r.top-drag.dy)/r.height};
      draw();
    }
    stage.addEventListener('pointermove',(e)=>{
      if(drag&&e.pointerId!==drag.id)return;
      if(!drag&&e.pointerType==='touch'&&!enabled)return;
      root.dataset.tracking=String(e.pointerType==='mouse');
      if(drag)follow(e);
      point(e.clientX,e.clientY);
    });
    stage.addEventListener('pointerdown',(e)=>{
      if(!enabled||e.target.closest('button'))return;
      point(e.clientX,e.clientY);
      if(e.pointerType!=='mouse')stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointerleave',()=>{
      if(!drag){cursor.hidden=true;root.dataset.tracking='false';}
    });
    for(const [side,title] of Object.entries(titles)){
      title.addEventListener('pointerdown',(e)=>{
        if(!e.isPrimary||e.button!==0||drag||(!enabled&&side==='tablet'))return;
        const d=rect(docs[side]);
        drag={id:e.pointerId,previous:{...position},fx:(e.clientX-d.left)/d.width,dy:e.clientY-rect(stage).top-position.y*rect(stage).height};
        title.setPointerCapture(e.pointerId);
      });
      const end=(e)=>{
        if(!drag||e.pointerId!==drag.id)return;
        const previous=drag.previous;
        if(e.type==='pointerup')follow(e);
        drag=null;
        const n=visibleTitle();
        if(e.type!=='pointerup'||Math.max(n.pc,n.tablet)<5){position=previous;draw();}
        else settle(n.pc>0&&n.tablet>0?'split':n.tablet?'tablet':'pc',enabled);
        if(e.pointerType!=='mouse')cursor.hidden=true;
      };
      for(const type of ['pointerup','pointercancel','lostpointercapture'])title.addEventListener(type,end);
      title.addEventListener('keydown',(e)=>{
        if(!enabled||!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();
        const to=e.key==='ArrowLeft'?'pc':'tablet';
        park(to);settle(to);
      });
    }
    new ResizeObserver(()=>{
      if(drag)return;
      if(docSide==='split')draw();
      else park(docSide);
    }).observe(stage);
    setMode(false);
  }
})();

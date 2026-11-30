(() => {
  'use strict';
  for (const root of document.querySelectorAll('[data-extend-demo]')) {
    const q = (s) => root.querySelector(s);
    const stage = q('.om-extend-stage'), pc = q('[data-extend-screen=pc]'), tablet = q('[data-extend-screen=tablet]');
    const android = q('.om-extend-android'), win = q('[data-extend-windows]'), toggle = q('.om-extend-toggle');
    const doc = q('.om-extend-doc'), title = q('.om-extend-titlebar'), move = q('.om-extend-move');
    const status = q('.om-extend-status'), cursor = q('.om-extend-cursor'), copy = root.dataset;
    if (!stage || !pc || !tablet || !android || !win || !toggle || !doc || !title || !move || !status || !cursor) continue;
    let enabled = false, docSide = 'pc', cursorSide = 'pc', drag = null;
    const rect = (side) => (side === 'pc' ? pc : tablet).getBoundingClientRect();
    const contains = (r,x,y) => x >= r.left && x < r.right && y >= r.top && y < r.bottom;
    const setNote = (s) => { if (status.textContent !== s) status.textContent = s; };
    const clamp = (n,a,b) => Math.max(a,Math.min(n,b));
    function placeDoc(side, point) {
      const r = rect(side), s = stage.getBoundingClientRect();
      if (!r.width || !s.width) return;
      const width = Math.floor(Math.min(pc.clientWidth * .65, tablet.clientWidth * .85));
      doc.style.width = width + 'px';
      const h = doc.offsetHeight;
      const top = side === 'pc' ? q('.om-extend-app').getBoundingClientRect().bottom + 4 : r.top + 5;
      const bottom = Math.max(top, r.bottom - Math.max(9,r.height * .12) - h - 2);
      const x = point ? point.x - width * point.fx : r.left + (r.width - width) * .5;
      const y = point ? point.y - point.dy : r.top + r.height * (side === 'pc' ? .46 : .28);
      doc.style.left = (clamp(x,r.left+5,r.right-width-5)-s.left)+'px';
      doc.style.top = (clamp(y,top,bottom)-s.top)+'px';
      doc.dataset.side = side;
    }
    function point(x,y) {
      const s = stage.getBoundingClientRect();
      const side = contains(rect('pc'),x,y) ? 'pc' : enabled && contains(rect('tablet'),x,y) ? 'tablet' : null;
      cursor.hidden = !side;
      if (!side) return null;
      cursor.style.left = (x-s.left)+'px';
      cursor.style.top = (y-s.top)+'px';
      cursor.dataset.side = side;
      if (cursorSide !== side) {
        cursorSide = side;
        if (!drag) setNote(side === 'pc' ? copy.pcCursor : copy.tabletCursor);
      }
      return side;
    }
    function setMode(on) {
      enabled = on;
      root.dataset.enabled = String(on);
      toggle.setAttribute('aria-pressed',String(on));
      toggle.textContent = on ? copy.stop : copy.start;
      android.hidden = on;
      win.hidden = !on;
      move.disabled = !on;
      if (!on) { docSide='pc'; cursorSide='pc'; cursor.hidden=true; }
      setNote(on ? copy.connected : copy.initial);
      settle(false);
    }
    function settle(announce = true) {
      placeDoc(docSide);
      move.textContent = docSide === 'pc' ? copy.toTablet : copy.toPc;
      if (announce) setNote(docSide === 'pc' ? copy.pcWindow : copy.tabletWindow);
    }
    toggle.addEventListener('click',() => setMode(!enabled));
    move.addEventListener('click',() => {
      if (!enabled) return;
      docSide = docSide === 'pc' ? 'tablet' : 'pc';
      settle(false);
      cursorSide=docSide;
      const rr=rect(docSide); point(rr.left+rr.width*.71,rr.top+rr.height*.66);
      setNote(docSide === 'pc' ? copy.pcWindow : copy.tabletWindow);
    });
    stage.addEventListener('pointermove',(e) => {
      if (drag && e.pointerId !== drag.id) return;
      if (!drag && e.pointerType==='touch' && !enabled) return;
      root.dataset.tracking = String(e.pointerType === 'mouse');
      const side=point(e.clientX,e.clientY);
      if (drag && side) { docSide=side; placeDoc(side,{x:e.clientX,y:e.clientY,fx:drag.fx,dy:drag.dy}); }
    });
    stage.addEventListener('pointerdown',(e) => {
      if (!enabled || e.target.closest('button')) return;
      point(e.clientX,e.clientY);
      if (e.pointerType !== 'mouse') stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointerleave',() => { if (!drag) { cursor.hidden=true; root.dataset.tracking='false'; } });
    title.addEventListener('pointerdown',(e) => {
      if (!e.isPrimary || e.button!==0 || drag) return;
      const d=doc.getBoundingClientRect();
      drag={id:e.pointerId,from:docSide,fx:clamp((e.clientX-d.left)/d.width,0,1),dy:e.clientY-d.top};
      title.setPointerCapture(e.pointerId);
    });
    const end = (e) => {
      if (!drag || e.pointerId!==drag.id) return;
      if (e.type==='pointerup') { const side=point(e.clientX,e.clientY); docSide=side || drag.from; }
      else docSide=drag.from;
      drag=null;
      settle(enabled);
      if (e.pointerType!=='mouse') cursor.hidden=true;
    };
    for(const type of ['pointerup','pointercancel','lostpointercapture']) title.addEventListener(type,end);
    title.addEventListener('keydown',(e) => {
      if (!enabled || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault(); docSide=e.key==='ArrowLeft'?'pc':'tablet'; settle();
    });
    let last = [0,0,0,0,0,0,0,0], observer = new ResizeObserver(() => {
      const p=rect('pc'),t=rect('tablet'),s=stage.getBoundingClientRect();
      const next=[p.left-s.left,p.top-s.top,p.width,p.height,t.left-s.left,t.top-s.top,t.width,t.height];
      if (drag || next.every((n,i)=>n===last[i])) return;
      last=next; placeDoc(docSide);
    });
    observer.observe(stage);
    observer.observe(pc);
    observer.observe(tablet);
    setMode(false);
  }
})();

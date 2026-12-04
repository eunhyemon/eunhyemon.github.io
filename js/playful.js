/* Lightweight playful details: draw on the home canvas, confetti on Contact. */
(() => {
  const canvas = document.getElementById('doodle-canvas');
  const hero = canvas?.closest('.about-full-canvas, .hero');
  const clear = document.getElementById('doodle-clear');
  const fine = matchMedia('(pointer:fine)');
  if (hero && canvas && clear) {
    const hint=document.getElementById('doodle-hint');
    const ctx=canvas.getContext('2d');
    if(ctx){
      // Each sampled pointer location stamps a crisp square pixel. Continuous
      // gestures are rasterized on the same grid, with no antialiased stroke.
      const CELL=4;
      const stamps=new Set();
      let columns=1,rows=1,activeId=null,last=null;
      const key=(x,y)=>y*columns+x;
      const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
      function repaint(){
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle='#141414';
        stamps.forEach(index=>{
          const x=index%columns, y=Math.floor(index/columns);
          ctx.fillRect(x*CELL,y*CELL,CELL,CELL);
        });
      }
      function resize(){
        const rect=canvas.getBoundingClientRect();
        const oldColumns=columns,oldRows=rows;
        const old=[...stamps];
        columns=Math.max(1,Math.ceil(rect.width/CELL));
        rows=Math.max(1,Math.ceil(rect.height/CELL));
        // Keep the pixel count in CSS coordinates to avoid blurring.
        canvas.width=Math.ceil(rect.width);
        canvas.height=Math.ceil(rect.height);
        if(oldColumns!==columns||oldRows!==rows){
          stamps.clear();
          old.forEach(index=>{
            const x=Math.floor(index%oldColumns/oldColumns*columns);
            const y=Math.floor(Math.floor(index/oldColumns)/oldRows*rows);
            stamps.add(key(clamp(x,0,columns-1),clamp(y,0,rows-1)));
          });
        }
        repaint();
      }
      function point(event){
        const rect=canvas.getBoundingClientRect();
        return {
          x:clamp(Math.floor((event.clientX-rect.left)/CELL),0,columns-1),
          y:clamp(Math.floor((event.clientY-rect.top)/CELL),0,rows-1)
        };
      }
      function stampPath(from,to){
        // Bresenham raster line: every pixel has hard, square edges.
        let x=from.x,y=from.y;
        const dx=Math.abs(to.x-from.x),dy=Math.abs(to.y-from.y);
        const sx=x<to.x?1:-1,sy=y<to.y?1:-1;
        let error=dx-dy;
        for(;;){
          const pixel=key(x,y);
          if(!stamps.has(pixel)){
            stamps.add(pixel);
            ctx.fillStyle='#141414';
            ctx.fillRect(x*CELL,y*CELL,CELL,CELL);
          }
          if(x===to.x&&y===to.y)break;
          const e=error*2;
          if(e>-dy){error-=dy;x+=sx}
          if(e<dx){error+=dx;y+=sy}
        }
      }
      if(hint&&fine.matches){
        canvas.addEventListener('pointerenter',()=>hint.classList.add('is-visible'));
        canvas.addEventListener('pointermove',event=>{
          const bounds=hero.getBoundingClientRect();
          hint.style.left=clamp(event.clientX-bounds.left,0,bounds.width-135)+'px';
          hint.style.top=clamp(event.clientY-bounds.top,0,bounds.height-32)+'px';
        },{passive:true});
        canvas.addEventListener('pointerleave',()=>hint.classList.remove('is-visible'));
      }
      canvas.addEventListener('pointerdown',event=>{
        if(event.button!==0||activeId!==null)return;
        activeId=event.pointerId;
        last=point(event);
        stampPath(last,last);
        try{canvas.setPointerCapture(activeId)}catch(_){}
      });
      canvas.addEventListener('pointermove',event=>{
        if(event.pointerId!==activeId||!last)return;
        const next=point(event);
        if(next.x===last.x&&next.y===last.y)return;
        stampPath(last,next);last=next;
      });
      function stop(event){
        if(event.pointerId!==activeId)return;
        activeId=null;last=null;
        try{canvas.releasePointerCapture(event.pointerId)}catch(_){}
      }
      canvas.addEventListener('pointerup',stop);
      canvas.addEventListener('pointercancel',stop);
      clear.addEventListener('click',()=>{stamps.clear();repaint()});
      addEventListener('resize',resize,{passive:true});
      resize();
    }
  }

  const contact = document.querySelector('.contact');
  if (contact && fine.matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let last = 0, count = 0;
    const colors = ['var(--accent)', '#111111', '#8B8B8B', 'var(--accent)'];
    contact.addEventListener('pointermove', e => {
      const now = performance.now();
      if (now - last < 90 || count > 30) return;
      last = now;
      for (let n = 0; n < 2; n++) {
        const dot = document.createElement('span');
        dot.className = 'contact-confetti';
        dot.style.left = (e.clientX + (Math.random() * 14 - 7)) + 'px';
        dot.style.top = (e.clientY + (Math.random() * 12 - 6)) + 'px';
        dot.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        dot.style.setProperty('--drift', (Math.random() * 90 - 45) + 'px');
        dot.style.setProperty('--turn', (Math.random() * 400 - 200) + 'deg');
        dot.style.width = (3 + Math.random() * 4) + 'px';
        dot.style.height = (5 + Math.random() * 6) + 'px';
        document.body.appendChild(dot);
        count++;
        dot.addEventListener('animationend', () => {dot.remove(); count--;}, {once:true});
      }
    }, {passive:true});
  }
})();

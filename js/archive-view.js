/* Switch between editorial GRID and LIST without changing project links or their overlay. */
(() => {
  const board=document.getElementById('projects');
  const group=document.querySelector('.archive-toolbar');
  if(!board||!group)return;
  const buttons=[...group.querySelectorAll('[data-archive-mode]')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // Hover-only artwork preview for the text-first LIST archive.
  // A body-level element avoids clipping and transform stacking contexts.
  const preview=document.createElement('div');
  preview.className='archive-hover-preview';
  preview.setAttribute('aria-hidden','true');
  const previewImage=document.createElement('img');
  previewImage.alt='';previewImage.draggable=false;
  preview.appendChild(previewImage);
  document.body.appendChild(preview);
  let hoveredCard=null,previewFrame=0,mouseX=0,mouseY=0,shownX=0,shownY=0;
  function hidePreview(){
    hoveredCard=null;
    preview.classList.remove('is-visible');
  }
  function previewTick(){
    previewFrame=0;
    if(!hoveredCard)return;
    const box=preview.getBoundingClientRect();
    const width=box.width||220,height=box.height||220;
    // Reference archive: preview floats at the right edge, aligned to hovered row.
    const preferredX=window.innerWidth-width-Math.max(20,window.innerWidth*.06);
    const preferredY=mouseY-height*.55;
    const targetX=Math.min(window.innerWidth-width-12,Math.max(12,preferredX));
    const targetY=Math.min(window.innerHeight-height-12,Math.max(12,preferredY));
    shownX+=(targetX-shownX)*.27;
    shownY+=(targetY-shownY)*.27;
    preview.style.transform='translate3d('+shownX.toFixed(1)+'px,'+shownY.toFixed(1)+'px,0)';
    if(Math.abs(targetX-shownX)+Math.abs(targetY-shownY)>1)previewFrame=requestAnimationFrame(previewTick);
  }
  function showPreview(card,e){
    if(lastMode!=='list'||document.body.classList.contains('project-open')||matchMedia('(hover:none)').matches)return;
    const image=card.querySelector('.cover img');
    if(!image)return;
    if(hoveredCard!==card){
      hoveredCard=card;
      previewImage.src=image.currentSrc||image.src;
      preview.classList.add('is-visible');
      shownX=window.innerWidth-(preview.offsetWidth||150)-Math.max(20,window.innerWidth*.06);shownY=e.clientY-(preview.offsetHeight||150)*.55;
    }
    mouseX=e.clientX;mouseY=e.clientY;
    if(!previewFrame)previewFrame=requestAnimationFrame(previewTick);
  }
  board.addEventListener('pointerover',e=>{
    const card=e.target.closest('.project');
    if(card&&board.contains(card))showPreview(card,e);
  });
  board.addEventListener('pointermove',e=>{
    const card=e.target.closest('.project');
    if(card&&board.contains(card))showPreview(card,e);
    else hidePreview();
  },{passive:true});
  board.addEventListener('pointerleave',hidePreview);
  board.addEventListener('focusout',hidePreview);
  window.addEventListener('blur',hidePreview);
  const storageKey='hailey_archive_view_v1';
  let lastMode='grid';
  try{lastMode=sessionStorage.getItem(storageKey)==='list'?'list':'grid'}catch(_){}
  let animationTimer=0;
  // The reference behaves like a camera moving across a larger canvas.
  // Keep images in the DOM (and project-overlay targets) while panning the board.
  const finePointer=matchMedia('(min-width:801px) and (pointer:fine)');
  const touchCanvas=matchMedia('(max-width:800px), (pointer:coarse)');
  let pointerX=.5,pointerY=.5,panX=0,panY=0,panRaf=0;
  const panRange=()=>({
    x:Math.max(0,board.offsetWidth-window.innerWidth),
    y:Math.max(0,board.offsetHeight-window.innerHeight)
  });
  function panFrame(){
    panRaf=0;
    if(lastMode!=='grid'||!finePointer.matches||document.body.classList.contains('project-open'))return;
    const range=panRange();
    const targetX=-range.x*pointerX;
    const targetY=-range.y*pointerY;
    if(reduced.matches){
      panX=targetX;panY=targetY;
    }else{
      panX+=(targetX-panX)*.075;
      panY+=(targetY-panY)*.075;
    }
    board.style.setProperty('--pan-x',panX.toFixed(2)+'px');
    board.style.setProperty('--pan-y',panY.toFixed(2)+'px');
    if(!reduced.matches&&Math.abs(targetX-panX)+Math.abs(targetY-panY)>.45)panRaf=requestAnimationFrame(panFrame);
  }
  function schedulePan(){if(!panRaf)panRaf=requestAnimationFrame(panFrame)}
  window.addEventListener('pointermove',event=>{
    if(!finePointer.matches||document.body.classList.contains('project-open'))return;
    pointerX=Math.max(0,Math.min(1,event.clientX/window.innerWidth));
    pointerY=Math.max(0,Math.min(1,event.clientY/window.innerHeight));
    schedulePan();
  },{passive:true});
  // Finger drag moves the entire canvas. A short tap still opens its project.
  let gesture=null;
  let suppressClick=false;
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  board.addEventListener('pointerdown',e=>{
    if(lastMode!=='grid'||!touchCanvas.matches||document.body.classList.contains('project-open'))return;
    if(e.button!==0||!e.isPrimary||gesture)return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,panX,panY,moved:false};
  });
  board.addEventListener('pointermove',e=>{
    const g=gesture;
    if(!g||g.id!==e.pointerId)return;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.moved&&Math.hypot(dx,dy)<7)return;
    if(!g.moved){
      g.moved=true;
      board.classList.add('is-touch-panning');
      try{board.setPointerCapture(e.pointerId)}catch(_){}
    }
    e.preventDefault();
    const range=panRange();
    panX=clamp(g.panX+dx,-range.x,0);
    panY=clamp(g.panY+dy,-range.y,0);
    board.style.setProperty('--pan-x',panX.toFixed(2)+'px');
    board.style.setProperty('--pan-y',panY.toFixed(2)+'px');
    pointerX=range.x>0?-panX/range.x:.5;
    pointerY=range.y>0?-panY/range.y:.5;
  },{passive:false});
  function endTouch(e){
    const g=gesture;
    if(!g||g.id!==e.pointerId)return;
    if(g.moved){
      suppressClick=true;
      // Captured pointer clicks must not activate the underlying project.
      setTimeout(()=>{suppressClick=false},90);
    }
    board.classList.remove('is-touch-panning');
    if(g.moved)try{board.releasePointerCapture(e.pointerId)}catch(_){}
    gesture=null;
  }
  board.addEventListener('pointerup',endTouch);
  board.addEventListener('pointercancel',endTouch);
  board.addEventListener('click',e=>{
    if(!suppressClick)return;
    e.preventDefault();e.stopImmediatePropagation();
    suppressClick=false;
  },true);
  // Allow dragging from empty canvas as well as from the image cards.
  board.addEventListener('dragstart',e=>e.preventDefault());
  window.addEventListener('resize',schedulePan,{passive:true});
  window.addEventListener('pageshow',schedulePan);
  function animate(){
    if(reduced.matches)return;
    const cards=[...board.querySelectorAll('.project')];
    clearTimeout(animationTimer);
    board.classList.remove('is-changing');
    // Restart staged text and image reveals after the browser has calculated the new layout.
    void board.offsetWidth;
    cards.forEach((card,i)=>card.style.setProperty('--archive-delay',Math.min(i*95,760)+'ms'));
    board.classList.add('is-changing');
    animationTimer=setTimeout(()=>board.classList.remove('is-changing'),Math.min(cards.length*95,760)+950);
  }
  function setMode(mode,initial=false){
    if(mode!=='grid'&&mode!=='list')return;
    hidePreview();
    document.body.classList.toggle('archive-list',mode==='list');
    board.dataset.archiveView=mode;
    buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.archiveMode===mode)));
    lastMode=mode;
    try{sessionStorage.setItem(storageKey,mode)}catch(_){}
    if(mode==='grid'){
      // Start centered; moving the pointer steers the whole archive horizontally and vertically.
      const range=panRange();
      panX=-range.x*pointerX;panY=-range.y*pointerY;
      board.style.setProperty('--pan-x',panX+'px');
      board.style.setProperty('--pan-y',panY+'px');
      schedulePan();
    }else{
      cancelAnimationFrame(panRaf);panRaf=0;
      board.style.removeProperty('--pan-x');
      board.style.removeProperty('--pan-y');
    }
    if(!initial){
      window.scrollTo({top:0,behavior:'instant'});
      animate();
    }
  }
  buttons.forEach(button=>button.addEventListener('click',()=>{
    const next=button.dataset.archiveMode;
    if(next!==lastMode)setMode(next);
  }));
  setMode(lastMode,true);
  function refresh(){
    hidePreview();
    const cards=[...board.querySelectorAll('.project')];
    const counter=document.querySelector('.archive-count');
    if(counter){
      const num=String(cards.length).padStart(2,'0');
      counter.textContent=num+' — SELECTED WORKS';
      counter.setAttribute('aria-label',cards.length+' selected projects');
    }
    animate();
  }
  board.addEventListener('work:rendered',refresh);
  if(board.querySelector('.project'))animate();
})();

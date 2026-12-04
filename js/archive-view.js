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
  // A finite one-screen collage replaces the oversized scrolling/panning canvas.
  // Every project stays visible; individual artworks can be moved within the frame.
  let moving=null;
  let swallowNextClick=false;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const isGrid=()=>lastMode==='grid'&&!document.body.classList.contains('project-open');
  function layoutScatter(){
    const cards=[...board.querySelectorAll('.project')];
    const mobile=window.matchMedia('(max-width:750px)').matches;
    if(cards.length<=5){
      cards.forEach(card=>{
        card.style.removeProperty('--spot-x');
        card.style.removeProperty('--spot-y');
        card.style.removeProperty('--spot-w');
        card.style.removeProperty('--item-max-h');
      });
      return;
    }
    // For future projects, use a mildly staggered mosaic that also fits a viewport.
    const cols=mobile?Math.max(2,Math.ceil(Math.sqrt(cards.length*.74))):Math.max(3,Math.ceil(Math.sqrt(cards.length*1.8)));
    const rows=Math.ceil(cards.length/cols);
    const cellWidth=100/cols,cellHeight=100/rows;
    const size=Math.min(mobile?33:20,cellWidth*.71);
    cards.forEach((card,i)=>{
      const col=i%cols,row=Math.floor(i/cols);
      const x=col*cellWidth+(cellWidth-size)*(.40+((i*3)%4)*.06);
      const y=row*cellHeight+cellHeight*(.08+((i*5)%3)*.04);
      card.style.setProperty('--spot-x',x.toFixed(2)+'%');
      card.style.setProperty('--spot-y',y.toFixed(2)+'%');
      card.style.setProperty('--spot-w',size.toFixed(2)+'vw');
      card.style.setProperty('--item-max-h','min(21vh,calc((100svh - 150px) / '+rows+' - 24px))');
    });
  }
  board.addEventListener('dragstart',e=>e.preventDefault());
  board.addEventListener('pointerdown',e=>{
    if(!isGrid()||e.button!==0||!e.isPrimary||moving)return;
    const card=e.target.closest('.project');
    if(!card||!board.contains(card))return;
    moving={
      id:e.pointerId,card,
      x:e.clientX,y:e.clientY,
      left:card.getBoundingClientRect().left-board.getBoundingClientRect().left,
      top:card.getBoundingClientRect().top-board.getBoundingClientRect().top,
      active:false
    };
  });
  board.addEventListener('pointermove',e=>{
    const g=moving;
    if(!g||g.id!==e.pointerId||!isGrid())return;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.active&&Math.hypot(dx,dy)<8)return;
    if(!g.active){
      g.active=true;
      g.card.classList.add('is-collage-dragging');
      try{g.card.setPointerCapture(e.pointerId)}catch(_){}
    }
    e.preventDefault();
    const area=board.getBoundingClientRect();
    const rect=g.card.getBoundingClientRect();
    const x=clamp(g.left+dx,0,Math.max(0,area.width-rect.width));
    const y=clamp(g.top+dy,0,Math.max(0,area.height-rect.height));
    g.card.style.setProperty('--free-x',x.toFixed(1)+'px');
    g.card.style.setProperty('--free-y',y.toFixed(1)+'px');
  },{passive:false});
  function finishDrag(e){
    const g=moving;
    if(!g||g.id!==e.pointerId)return;
    if(g.active){
      swallowNextClick=true;
      setTimeout(()=>{swallowNextClick=false},120);
      g.card.classList.remove('is-collage-dragging');
      try{g.card.releasePointerCapture(e.pointerId)}catch(_){}
    }
    moving=null;
  }
  board.addEventListener('pointerup',finishDrag);
  board.addEventListener('pointercancel',finishDrag);
  board.addEventListener('click',e=>{
    if(!swallowNextClick)return;
    e.preventDefault();
    e.stopImmediatePropagation();
    swallowNextClick=false;
  },true);
  window.addEventListener('resize',()=>{
    // Any manually moved artwork returns to its fitted position on a resize.
    board.querySelectorAll('.project').forEach(card=>{
      card.style.removeProperty('--free-x');
      card.style.removeProperty('--free-y');
    });
    layoutScatter();
  },{passive:true});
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
    board.style.removeProperty('--pan-x');
    board.style.removeProperty('--pan-y');
    if(mode==='grid')layoutScatter();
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
    layoutScatter();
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

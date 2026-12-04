/* Switch between editorial GRID and LIST without changing project links or their overlay. */
(() => {
  const board=document.getElementById('projects');
  const group=document.querySelector('.archive-toolbar');
  if(!board||!group)return;
  const buttons=[...group.querySelectorAll('[data-archive-mode]')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey='hailey_archive_view_v1';
  let lastMode='grid';
  try{lastMode=sessionStorage.getItem(storageKey)==='list'?'list':'grid'}catch(_){}
  let animationTimer=0;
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
    document.body.classList.toggle('archive-list',mode==='list');
    board.dataset.archiveView=mode;
    buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.archiveMode===mode)));
    lastMode=mode;
    try{sessionStorage.setItem(storageKey,mode)}catch(_){}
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

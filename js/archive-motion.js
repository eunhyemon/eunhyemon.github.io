(() => {
  const settings = { start:'list', stagger:28, reveal:420, tileRatio:.12, gap:1.96, friction:.14, wheel:.85 }
  const $ = selector => document.querySelector(selector)
  const root = $('#collection'), board = $('#projects'), input = $('#query input')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const selected = new Set()
  const mod = (n,m) => (n%m+m)%m
  let mode=settings.start, originals=[], visible=[], tiles=[], size, step, cols, rows
  let x=0,y=0,tx=0,ty=0,frame=0,drag=null,moved=false

  // Pixel reveal: keep the original image in layout and restore it for GIF playback.
  const mosaic = { columns:12, steps:12, interval:150 }
  // Canvas samples the empty first frame of this GIF. Use a small poster from frame 21.
  const etumePoster=new Image()
  etumePoster.src='data:image/webp;base64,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'
  const playing = new Map()
  const shown = new WeakSet()
  function reveal(img){
    if(!img || !img.isConnected || reduced.matches || shown.has(img) || playing.has(img))return
    if(!img.complete || !img.naturalWidth || !img.clientWidth || !img.clientHeight)return
    const source=img.src.split('?')[0].endsWith('/etume-thumb.gif') ? etumePoster : img
    if(!source.naturalWidth)return
    const holder=img.parentElement
    const canvas=document.createElement('canvas')
    const ctx=canvas.getContext('2d')
    if(!ctx)return
    const position=holder.style.position
    if(getComputedStyle(holder).position==='static')holder.style.position='relative'
    canvas.setAttribute('aria-hidden','true')
    canvas.style.cssText='position:absolute;pointer-events:none;image-rendering:pixelated;max-width:none;z-index:1'
    holder.append(canvas)
    let timer,stage=0
    function finish(){
      clearTimeout(timer)
      canvas.remove()
      img.style.removeProperty('mask-image')
      holder.style.position=position
      playing.delete(img)
    }
    function draw(){
      const w=img.clientWidth,h=img.clientHeight
      if(!img.isConnected || !w || !h || reduced.matches || stage>=Math.floor(mosaic.steps*.9)-1)return finish()
      const cols=Math.min(w,mosaic.columns)
      canvas.width=Math.round(cols*Math.pow(w/cols,stage/mosaic.steps))
      canvas.height=Math.max(1,Math.round(canvas.width*h/w))
      Object.assign(canvas.style,{left:img.offsetLeft+'px',top:img.offsetTop+'px',width:w+'px',height:h+'px'})
      const fit=getComputedStyle(img).objectFit
      const scale=(fit==='contain'?Math.min:Math.max)(w/img.naturalWidth,h/img.naturalHeight)
      const dw=fit==='fill'?1:img.naturalWidth*scale/w
      const dh=fit==='fill'?1:img.naturalHeight*scale/h
      try{
        ctx.drawImage(source,(1-dw)*canvas.width/2,(1-dh)*canvas.height/2,dw*canvas.width,dh*canvas.height)
      }catch{return finish()}
      img.style.maskImage='linear-gradient(transparent,transparent)'
      stage++
      timer=setTimeout(draw,mosaic.interval)
    }
    playing.set(img,finish)
    shown.add(img)
    draw()
  }
  const inView=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.intersectionRatio<.01)continue
      const img=entry.target
      if(img.closest('#projects')&&mode==='list')continue
      if(img.complete){
        inView.unobserve(img)
        reveal(img)
      }
    }
  },{threshold:.01})
  const selector='#projects .cover img,.project-overlay-cover img,.project-media img'
  function watch(img){
    if(reduced.matches||shown.has(img))return
    if(board.contains(img)&&mode==='list'){
      if(img.closest('.project:is(:hover,:focus-visible)'))reveal(img)
    }else inView.observe(img)
  }
  document.addEventListener('load',e=>{
    if(e.target.matches?.(selector))watch(e.target)
  },true)
  for(const event of ['pointerover','focusin']){
    board.addEventListener(event,e=>{
      if(mode==='list')reveal(e.target.closest('.project')?.querySelector('img'))
    })
  }
  new MutationObserver(records=>{
    for(const change of records){
      for(const node of change.removedNodes){
        node.querySelectorAll?.('img').forEach(img=>{
          if(!img.isConnected){
            inView.unobserve(img)
            playing.get(img)?.()
          }
        })
      }
    }
  }).observe(document.body,{childList:true,subtree:true})

  function initialize(){
    originals=[...board.querySelectorAll('a.project')]
    for(const [i,card] of originals.entries()){
      card.draggable=false
      card.querySelector('img').draggable=false
      card.querySelector('.archive-number').textContent=(i+1)+'.'
    }
    $('#choices').replaceChildren()
    for(const name of new Set(projects.flatMap(p=>p.categories||[p.category]).filter(Boolean))){
      const button=document.createElement('button')
      button.textContent=name
      button.setAttribute('aria-pressed','false')
      button.onclick=()=>{
        if(selected.has(name)) selected.delete(name)
        else selected.add(name)
        button.setAttribute('aria-pressed',String(selected.has(name)))
        render()
      }
      $('#choices').append(button)
    }
    render()
  }
  function render(){
    cancelAnimationFrame(frame)
    frame=x=y=tx=ty=0
    drag=null
    moved=false
    root.dataset.mode=mode
    document.body.classList.toggle('archive-list',mode==='list')
    document.querySelectorAll('[data-archive-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.archiveMode===mode)))
    window.scrollTo(0,0)
    $('#current').textContent=''
    visible=originals.filter((card,i)=>{
      const p=projects[i]
      return mode==='gallery'||((!selected.size||(p.categories||[p.category]).some(c=>selected.has(c)))&&p.title.toLowerCase().includes(input.value.trim().toLowerCase()))
    })
    board.querySelectorAll('img').forEach(img=>{
      inView.unobserve(img)
      playing.get(img)?.()
      shown.delete(img)
    })
    board.replaceChildren()
    $('#no-results').hidden=!!visible.length
    if(!visible.length)return
    if(mode==='list'){
      board.append(...visible)
      visible.forEach((card,i)=>{
        card.style.transform=''
        const title=card.querySelector('.archive-caption')
        title.getAnimations().forEach(a=>a.cancel())
        if(!reduced.matches)title.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:settings.reveal,delay:Math.min(i,24)*settings.stagger,easing:'ease-out',fill:'backwards'})
      })
      return
    }
    size=Math.max(96,Math.min(230,innerWidth*settings.tileRatio))
    step=size*settings.gap
    cols=2*Math.ceil(innerWidth/(2*step))+3
    rows=2*Math.ceil(innerHeight/(2*step))+3
    board.style.setProperty('--tile',size+'px')
    tiles=[]
    if(mode==='gallery'){
      board.append(...visible)
    }else{
      for(let j=-(rows>>1);j<=(rows>>1);j++){
        for(let i=-(cols>>1);i<=(cols>>1);i++){
          const card=visible[mod(i+j*2,visible.length)].cloneNode(true)
          card.tabIndex=-1
          board.append(card)
          tiles.push({card,i,j})
        }
      }
    }
    paint()
    board.querySelectorAll("img").forEach(watch)
    if(!reduced.matches&&mode==='grid'){
      for(const {card,i,j} of tiles){
        const d=Math.abs(i)+Math.abs(j)
        card.animate([{opacity:0,transform:'translate(-50%,-50%) scale(.25)'},
          {offset:.42,opacity:d<=2?1:0,transform:'translate(calc(-50% + '+i*size*.8+'px),calc(-50% + '+j*size*.8+'px)) scale(.6)'},
          {opacity:1,transform:card.style.transform}],{duration:1050,delay:d*30,easing:'cubic-bezier(.22,.68,.3,1)',fill:'backwards'})
      }
    }
  }
  function paint(){
    if(mode==='grid'){
      for(const {card,i,j} of tiles){
        const px=mod(i*step+x+(j%2)*step*.36+cols*step/2,cols*step)-cols*step/2
        const py=mod(j*step+y+mod(i,2)*size*.5+rows*step/2,rows*step)-rows*step/2
        card.style.transform='translate3d('+(px-size/2)+'px,'+(py-size/2)+'px,0)'
        card.tabIndex=Math.abs(px)<innerWidth/2&&Math.abs(py)<innerHeight/2?0:-1
      }
    }else if(mode==='gallery'){
      const h=innerHeight,n=visible.length,index=mod(Math.round(-y/h),n)
      visible.forEach((card,i)=>{
        const offset=n===1?0:mod(i*h+y+n*h/2,n*h)-n*h/2
        card.style.transform='translateY('+offset+'px)'
        card.tabIndex=i===index?0:-1
      })
      const label=(index+1)+'\n'+projects[index].title
      if($('#current').textContent!==label)$('#current').textContent=label
    }
  }
  function tick(){
    const ease=reduced.matches?1:settings.friction
    x+=(tx-x)*ease
    y+=(ty-y)*ease
    paint()
    frame=Math.abs(x-tx)+Math.abs(y-ty)>.1?requestAnimationFrame(tick):0
  }
  function move(dx,dy){
    if(mode==='list'||!visible.length||document.body.classList.contains('project-open'))return
    tx+=dx
    ty+=dy
    if(!frame)frame=requestAnimationFrame(tick)
  }
  board.addEventListener('wheel',e=>{
    if(mode==='list'||e.ctrlKey)return
    e.preventDefault()
    const scale=settings.wheel*(e.deltaMode?16:1)
    move(-e.deltaX*scale,-e.deltaY*scale)
  },{passive:false})
  board.onpointerdown=e=>{
    if(e.button||mode==="list")return
    moved=false
    drag={x:e.clientX,y:e.clientY,id:e.pointerId}
  }
  board.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!moved&&Math.hypot(dx,dy)<5)return
    moved=true
    board.setPointerCapture(e.pointerId)
    move(dx,dy)
    drag.x=e.clientX
    drag.y=e.clientY
  }
  window.addEventListener('pointerup',()=>drag=null)
  window.addEventListener('pointercancel',()=>drag=null)
  board.addEventListener('click',e=>{if(moved&&e.detail){e.preventDefault();moved=false}},true)
  document.addEventListener('keydown',e=>{
    if(e.target===input||mode==='list'||document.body.classList.contains('project-open'))return
    const delta={ArrowDown:-1,ArrowUp:1,ArrowLeft:1,ArrowRight:-1}[e.key]
    if(!delta)return
    e.preventDefault()
    const horizontal=mode==='grid'&&/Left|Right/.test(e.key)
    move(horizontal?delta*step:0,horizontal?0:delta*(mode==='gallery'?innerHeight:step))
  })
  $('#filters').onclick=()=>{
    const panel=$('#choices')
    panel.hidden=!panel.hidden
    $('#filters').textContent=panel.hidden?'FILTERS [+]':'FILTERS [-]'
    $('#filters').setAttribute('aria-expanded',String(!panel.hidden))
  }
  $('#search').onclick=()=>{
    $('#search').hidden=true
    $('#query').hidden=false
    input.focus()
  }
  $('#query button').onclick=()=>{
    input.value=''
    $('#search').hidden=false
    $('#query').hidden=true
    render()
    $('#search').focus()
  }
  input.onkeydown=e=>{if(e.key==='Escape')$('#query button').click()}
  input.oninput=render
  document.querySelectorAll('[data-archive-mode]').forEach(b=>b.onclick=()=>{
    moved=false
    mode=b.dataset.archiveMode
    render()
  })
  window.addEventListener('resize',()=>{if(mode!=='list'&&originals.length)render()})
  board.addEventListener('work:rendered',initialize)
  if(board.querySelector('.project'))initialize()
})()

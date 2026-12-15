(() => {
  const settings = { start:'list', stagger:28, reveal:420, tileRatio:.12, gap:1.96, friction:.14, wheel:.85 }
  const $ = selector => document.querySelector(selector)
  const root = $('#collection'), board = $('#projects'), input = $('#query input')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const selected = new Set()
  const mod = (n,m) => (n%m+m)%m
  let mode=settings.start, originals=[], visible=[], tiles=[], size, step, cols, rows
  let x=0,y=0,tx=0,ty=0,frame=0,drag=null,moved=false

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

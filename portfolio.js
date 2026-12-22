const menu=document.querySelector('#menu')
const openMenu=document.querySelector('[href="#menu"]')
const wrapper=document.querySelector('#wrapper')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const desktop=matchMedia('(min-width: 981px) and (hover: hover)')
const banner=document.querySelector('#banner')
const header=document.querySelector('#header')
const ordinary=e=>e.button===0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.defaultPrevented

// The original Forty stylesheet includes the entrance, menu and tile transitions.
if(banner && !reduced.matches){
  document.body.classList.add('is-loading')
  const enter=()=>setTimeout(()=>document.body.classList.remove('is-loading'),100)
  if(document.readyState==='complete')enter()
  else window.addEventListener('load',enter,{once:true})
  // A stalled external resource must not leave the title hidden.
  setTimeout(()=>document.body.classList.remove('is-loading'),2200)
}
let navigation,resetTimer
function clearTransition(){
  clearTimeout(navigation)
  clearTimeout(resetTimer)
  navigation=null
  document.querySelectorAll('.is-transitioning').forEach(el=>el.classList.remove('is-transitioning'))
}
function follow(link,delay){
  if(navigation)return
  navigation=setTimeout(()=>{
    location.assign(link.href)
    resetTimer=setTimeout(clearTransition,2500)
  },delay)
}
document.querySelectorAll('.tiles article a.primary').forEach(link=>{
  link.addEventListener('click',e=>{
    if(!ordinary(e)||reduced.matches||link.target==='_blank')return
    e.preventDefault()
    if(navigation)return
    link.closest('article').classList.add('is-transitioning')
    wrapper.classList.add('is-transitioning')
    follow(link,500)
  })
})
function toggleMenu(open){
  document.body.classList.toggle('is-menu-visible',open)
  openMenu.setAttribute('aria-expanded',open)
  wrapper.inert=open
  if(open)menu.querySelector('a').focus({preventScroll:true})
  else openMenu.focus({preventScroll:true})
}
let menuReady=0
openMenu.addEventListener('click',e=>{
  if(!ordinary(e))return
  e.preventDefault()
  if(!reduced.matches && performance.now()<menuReady)return
  toggleMenu(true)
})
menu.addEventListener('click',e=>{
  const link=e.target.closest('a')
  if(!ordinary(e)||(!link&&e.target!==menu))return
  if(!link||link.classList.contains('close'))e.preventDefault()
  toggleMenu(false)
  menuReady=performance.now()+350
  if(link && !link.classList.contains('close') && !reduced.matches){
    e.preventDefault()
    follow(link,250)
  }
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && navigation)clearTransition()
  if(!wrapper.inert)return
  if(e.key==='Escape')toggleMenu(false)
  if(e.key==='Tab'){
    const links=menu.querySelectorAll('a'), first=links[0],last=links[links.length-1]
    if(document.activeElement===(e.shiftKey?first:last)){
      e.preventDefault()
      ;(e.shiftKey?last:first).focus()
    }
  }
})
window.addEventListener('pagehide',clearTransition)
window.addEventListener('pageshow',e=>{
  if(e.persisted){
    clearTransition()
    document.body.classList.remove('is-loading')
  }
  if(wrapper.inert)toggleMenu(false)
})
if(banner){
  function bannerState(){
    const rect=banner.getBoundingClientRect()
    const top=rect.bottom>=header.getBoundingClientRect().height+10
    header.classList.toggle('alt',top)
    header.classList.toggle('reveal',!top)
    banner.style.backgroundPosition=desktop.matches && !reduced.matches ?
      'center '+Math.trunc(rect.top)*0.275+'px':''
  }
  bannerState()
  window.addEventListener('scroll',bannerState,{passive:true})
  window.addEventListener('resize',bannerState)
  window.addEventListener('pageshow',bannerState)
  reduced.addEventListener('change',bannerState)
  desktop.addEventListener('change',bannerState)
}

const browse=document.querySelector('#banner .scrolly')
if(browse){
  let frame
  const cancel=()=>cancelAnimationFrame(frame)
  for(const name of ['wheel','touchstart','pointerdown','keydown','pagehide']){
    window.addEventListener(name,cancel,{passive:true})
  }
  browse.addEventListener('click',e=>{
    if(!ordinary(e))return
    e.preventDefault()
    cancel()
    const start=scrollY
    const delta=document.getElementById('one').getBoundingClientRect().top-header.getBoundingClientRect().height+2
    const then=performance.now()
    // Forty used jQuery.scrolly's 1000 ms swing easing with header height minus 2 px.
    function tick(now){
      const t=reduced.matches?1:Math.max(0,Math.min(1,(now-then)/1000))
      window.scrollTo(0,start+delta*(0.5-Math.cos(Math.PI*t)/2))
      if(t<1)frame=requestAnimationFrame(tick)
    }
    tick(then)
  })
}

// Let the browser handle mailto directly. If it stays on the page, offer a copyable address.
const emailPanel=document.querySelector('#email-options')
if(emailPanel){
  const copy=emailPanel.querySelector('button')
  const address=emailPanel.querySelector('span')
  const label=copy.textContent
  let timer
  document.querySelectorAll('a[href^="mailto:"]').forEach(link=>{
    link.addEventListener('click',e=>{
      if(!ordinary(e))return
      clearTimeout(timer)
      copy.textContent=label
      const list=link.closest('.profile-actions,ul')
      list.after(emailPanel)
      address.hidden=list.classList.contains('icons')
      emailPanel.hidden=false
    })
  })
  copy.addEventListener('click',async()=>{
    try{
      await navigator.clipboard.writeText(address.textContent)
      copy.textContent=copy.dataset.copied
      clearTimeout(timer)
      timer=setTimeout(()=>{copy.textContent=label},2400)
    }catch{
      address.hidden=false
      const range=document.createRange()
      range.selectNodeContents(address)
      const selection=window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      copy.textContent=copy.dataset.manual
    }
  })
}


let active
for(const button of document.querySelectorAll('button[data-video]')){
  button.onclick=()=>{
    if(active){
      if(active.frame instanceof HTMLVideoElement)active.frame.pause()
      active.frame.replaceWith(active.button)
    }
    const direct=button.dataset.kind==='video'
    const frame=document.createElement(direct?'video':'iframe')
    frame.title=button.dataset.title
    if(direct){
      frame.controls=true
      frame.playsInline=true
      frame.autoplay=true
    }else{
      frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
      frame.allowFullscreen=true
      frame.referrerPolicy='strict-origin-when-cross-origin'
    }
    frame.src=button.dataset.video
    button.replaceWith(frame)
    active={button,frame}
    frame.focus({preventScroll:true})
  }
}
const pad=n=>String(n).padStart(2,'0')
function swipe(element,move){
  let start
  element.addEventListener('touchstart',e=>start=e.touches[0],{passive:true})
  element.addEventListener('touchend',e=>{
    const finger=e.changedTouches[0], dx=finger.clientX-start.clientX
    if(Math.abs(dx)>55 && Math.abs(dx)>1.6*Math.abs(finger.clientY-start.clientY))move(dx<0?1:-1)
  },{passive:true})
}
for(const reader of document.querySelectorAll('.reader')){
  let page=1
  const length=Number(reader.dataset.pages)
  const prev=reader.querySelector('[data-prev]'),next=reader.querySelector('[data-next]')
  const img=reader.querySelector('img')
  function change(d){
    page=Math.min(length,Math.max(1,page+d))
    img.src='/media/photo-'+pad(page)+'.webp'
    img.alt=reader.dataset.label+' '+page
    reader.querySelector('output').value=pad(page)+' / '+length
    prev.disabled=page===1
    next.disabled=page===length
  }
  change(0)
  prev.onclick=()=>change(-1)
  next.onclick=()=>change(1)
  swipe(reader,change)
  reader.onkeydown=e=>{
    if(e.key==='ArrowRight')change(1)
    if(e.key==='ArrowLeft')change(-1)
  }
}

const menu=document.querySelector('#menu')
const openMenu=document.querySelector('[href="#menu"]')
const wrapper=document.querySelector('#wrapper')
function toggleMenu(open){
  document.body.classList.toggle('is-menu-visible',open)
  openMenu.setAttribute('aria-expanded',open)
  wrapper.inert=open
  if(open)menu.querySelector('a').focus()
  else openMenu.focus({preventScroll:true})
}
openMenu.addEventListener('click',e=>{e.preventDefault(); toggleMenu(true)})
menu.addEventListener('click',e=>{
  if(e.target.closest('.close'))e.preventDefault()
  if(e.target===menu || e.target.closest('a'))toggleMenu(false)
})
document.addEventListener('keydown',e=>{
  if(!document.body.classList.contains('is-menu-visible'))return
  if(e.key==='Escape')toggleMenu(false)
  if(e.key==='Tab'){
    const links=menu.querySelectorAll('a'), first=links[0],last=links[links.length-1]
    if(document.activeElement===(e.shiftKey?first:last)){
      e.preventDefault()
      ;(e.shiftKey?last:first).focus()
    }
  }
})
window.addEventListener('pageshow',()=>{if(wrapper.inert)toggleMenu(false)})
const hero=document.querySelector('#banner.major')
if(hero){
  const jump=hero.querySelector(".scrolly")
  jump.addEventListener("click",event=>{
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return
    event.preventDefault()
    document.querySelector("#one").scrollIntoView({behavior:"smooth"})
  })
  const header=document.querySelector('#header')
  function headerState(){
    const top=hero.getBoundingClientRect().bottom>header.offsetHeight+10
    header.classList.toggle('alt',top)
    header.classList.toggle('reveal',!top)
  }
  headerState()
  window.addEventListener('scroll',headerState,{passive:true})
  window.addEventListener('resize',headerState)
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

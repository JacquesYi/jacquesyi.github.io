const $=s=>document.querySelector(s)
const pad=n=>String(n).padStart(2,'0')
const menu=$('.menu'), nav=$('#nav')
function setMenu(open) {
  menu.setAttribute('aria-expanded',String(open))
  nav.classList.toggle('open',open)
}
menu.onclick=()=>setMenu(!nav.classList.contains('open'))
document.addEventListener('click',e=>{
  if(!menu.contains(e.target))setMenu(false)
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){setMenu(false)}
})
function swipe(element,move){
  let start
  element.addEventListener('touchstart',e=>start=e.touches[0],{passive:true})
  element.addEventListener('touchend',e=>{
    const finger=e.changedTouches[0], dx=finger.clientX-start.clientX
    if(Math.abs(dx)>55 && Math.abs(dx)>1.6*Math.abs(finger.clientY-start.clientY))move(dx<0?1:-1)
  },{passive:true})
}
const dialog=$('.player')
for(const link of document.querySelectorAll('[data-video]')){
  link.onclick=e=>{
    if(!dialog.showModal||e.metaKey||e.ctrlKey||e.shiftKey)return
    e.preventDefault()
    const frame=document.createElement('iframe')
    frame.title=link.dataset.title
    frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
    frame.allowFullscreen=true
    frame.referrerPolicy='strict-origin-when-cross-origin'
    frame.src='https://www.youtube-nocookie.com/embed/'+link.dataset.video+'?autoplay=1&playsinline=1&rel=0'
    $('.player strong').textContent=frame.title
    $('.player>a').href=link.href
    $('.screen').replaceChildren(frame)
    dialog.showModal()
  }
}
$('.player [data-dismiss]').onclick=()=>dialog.close()
dialog.onclose=()=>$('.screen').replaceChildren()
dialog.onclick=e=>{
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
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

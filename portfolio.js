const $=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
const pad=n=>String(n).padStart(2,'0')
const menu=$('.menu'), nav=$('#nav'), langs=$('.languages')
function setMenu(open) {
  menu.setAttribute('aria-expanded',String(open))
  nav.classList.toggle('open',open)
}
menu.onclick=()=>setMenu(!nav.classList.contains('open'))
document.addEventListener('click',e=>{
  if(!langs.contains(e.target))langs.open=false
  if(!menu.contains(e.target))setMenu(false)
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){setMenu(false);langs.open=false}
})
function swipe(element,move){
  let start
  element.addEventListener('touchstart',e=>start=e.touches[0],{passive:true})
  element.addEventListener('touchend',e=>{
    const finger=e.changedTouches[0], dx=finger.clientX-start.clientX
    if(Math.abs(dx)>55 && Math.abs(dx)>1.6*Math.abs(finger.clientY-start.clientY))move(dx<0?1:-1)
  },{passive:true})
}
const slides=all('.slide')
if(slides.length){
  const filters=all('[data-filter]')
  const url=new URL(location.href)
  let index=Math.max(0,slides.findIndex(s=>s.dataset.id===url.searchParams.get('work')))
  function update(){
    for(const a of all('.languages a'))a.search=url.search
    history.replaceState(null,'',url)
  }
  function show(n){
    index=(n+slides.length)%slides.length
    slides.forEach((s,i)=>{s.inert=i!==index})
    $('.count').textContent=pad(index+1)
    $('.track i').style.width=100*(index+1)/slides.length+'%'
    if(index)url.searchParams.set('work',slides[index].dataset.id)
    else url.searchParams.delete('work')
    update()
  }
  if(slides.length>1){
    show(index)
    $('.controls [data-prev]').onclick=()=>show(index-1)
    $('.controls [data-next]').onclick=()=>show(index+1)
    swipe($('.hero'),d=>show(index+d))
  }
  function filter(category){
    let count=0
    for(const a of filters){
      if(a.dataset.filter===category)a.setAttribute('aria-current','true')
      else a.removeAttribute('aria-current')
    }
    for(const card of all('.card')){
      card.hidden=category!=='all' && category!==card.dataset.category
      if(!card.hidden)count++
    }
    $('.empty').hidden=count>0
    $('.collection sup').textContent=pad(count)
    if(category==='all')url.searchParams.delete('type')
    else url.searchParams.set('type',category)
    update()
  }
  for(const a of filters)a.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
    e.preventDefault()
    filter(a.dataset.filter)
  }
  if(filters.some(a=>a.dataset.filter===url.searchParams.get('type')))filter(url.searchParams.get('type'))
}
const dialog=$('.player')
for(const link of all('[data-video]')){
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
for(const reader of all('.reader')){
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

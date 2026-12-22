const menu=document.querySelector('#menu')
const wrapper=document.querySelector('#wrapper')
const header=document.querySelector('#header')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const desktop=matchMedia('(min-width: 981px) and (hover: hover)')
const ordinary=e=>e.button===0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.defaultPrevented
let banner=document.querySelector('#banner')

// The long Forty introduction belongs to a fresh visit, not each page change.
if(banner && !reduced.matches){
  document.body.classList.add('is-loading')
  const enter=()=>setTimeout(()=>document.body.classList.remove('is-loading'),100)
  if(document.readyState==='complete')enter()
  else window.addEventListener('load',enter,{once:true})
  setTimeout(()=>document.body.classList.remove('is-loading'),2200)
}
function bannerState(){
  if(!banner)return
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
reduced.addEventListener('change',bannerState)
desktop.addEventListener('change',bannerState)

let frame
const stopScroll=()=>cancelAnimationFrame(frame)
for(const name of ['wheel','touchstart','pointerdown','keydown','pagehide']){
  window.addEventListener(name,stopScroll,{passive:true})
}
function browse(){
  stopScroll()
  const start=scrollY
  const delta=document.getElementById('one').getBoundingClientRect().top-header.getBoundingClientRect().height+2
  const then=performance.now()
  // Original jQuery.scrolly swing. This explicit action remains interruptible.
  function tick(now){
    const t=Math.max(0,Math.min(1,(now-then)/1000))
    window.scrollTo(0,start+delta*(0.5-Math.cos(Math.PI*t)/2))
    if(t<1)frame=requestAnimationFrame(tick)
  }
  tick(then)
}

function toggleMenu(open){
  const trigger=header.querySelector('[href="#menu"]')
  document.body.classList.toggle('is-menu-visible',open)
  trigger.setAttribute('aria-expanded',open)
  wrapper.inert=open
  const target=open?menu.querySelector('a'):trigger
  target.focus({preventScroll:true})
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !pending?.history)cancelVisit()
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

// Every route is still a complete Hugo page. Keep the shell and its colour in
// place while fetching a same-version page. Let the browser handle other URLs.
const bundle=document.currentScript?.getAttribute('src')
const pageParts=()=>Array.from(wrapper.children).filter(node=>node!==header)
const positions=new Map()
let entry=history.state?.portfolio??0
let path=location.pathname
let pending
function position(){
  return {y:scrollY,resume:!!document.querySelector('.resume[open]'),
    photo:Number(document.querySelector('.reader output')?.value.split('/')[0])||1}
}
function cancelVisit(){
  if(!pending)return
  pending.controller.abort()
  pending.tile?.classList.remove('is-transitioning')
  pending.link?.classList.remove('is-following')
  for(const animation of pending.animations)animation.cancel()
  pending=null
}
function install(doc,restore){
  const next=doc.querySelector('#wrapper')
  const nextHeader=next.querySelector('#header')
  const nextMenu=doc.querySelector('#menu')
  if(wrapper.inert)toggleMenu(false)
  document.documentElement.lang=doc.documentElement.lang
  document.body.className=doc.body.className
  document.title=doc.title
  const metadata='meta[name="description"],meta[property^="og:"],link[rel="canonical"],link[rel="alternate"]'
  document.head.querySelectorAll(metadata).forEach(node=>node.remove())
  document.head.append(...doc.head.querySelectorAll(metadata))
  header.className=nextHeader.className
  header.replaceChildren(...nextHeader.children)
  menu.setAttribute('aria-label',nextMenu.getAttribute('aria-label'))
  menu.replaceChildren(...nextMenu.children)
  nextHeader.remove()
  // A DOMParser document has scripting disabled, so don't insert fallback players.
  next.querySelectorAll('noscript').forEach(node=>node.remove())
  for(const part of pageParts())part.remove()
  wrapper.append(...next.children)
  banner=document.querySelector('#banner')
  setupContent(restore?.photo)
  const resume=document.querySelector('.resume')
  if(restore?.resume && resume)resume.open=true
  const heading=wrapper.querySelector('h1')
  if(heading){
    heading.tabIndex=-1
    heading.focus({preventScroll:true})
  }
  window.scrollTo(0,restore?.y||0)
  bannerState()
  for(const part of pageParts())part.animate([{opacity:.15},{opacity:1}],{duration:245,easing:'ease-out'})
}
async function visit(url,{link,backTo}={}){
  stopScroll()
  cancelVisit()
  const traversal=backTo!==undefined
  const tile=link?.closest('.tiles article')
  const fromMenu=link && menu.contains(link)
  const controller=new AbortController()
  const {signal}=controller
  const start=performance.now()
  const duration=tile?500:fromMenu?250:165
  const task={controller,link,tile,history:traversal,animations:[]}
  pending=task
  if(tile)tile.classList.add('is-transitioning')
  else link?.classList.add('is-following')
  const timeout=setTimeout(()=>controller.abort(),10000)
  try{
    const response=await fetch(url,{signal,mode:'same-origin',redirect:'error'})
    if(!response.ok)throw Error('Unavailable page')
    const doc=new DOMParser().parseFromString(await response.text(),'text/html')
    if(doc.querySelector('script[src]')?.getAttribute('src')!==bundle ||
        !doc.querySelector('#wrapper > #header') || !doc.querySelector('#wrapper > #main') ||
        !doc.querySelector('#menu'))throw Error('Different site version')
    clearTimeout(timeout)
    if(signal.aborted)return
    // Keep the old page readable on a slow connection. Fade only once ready.
    const remaining=Math.max(140,duration-(performance.now()-start))
    task.animations=pageParts().map(part=>part.animate([{opacity:getComputedStyle(part).opacity},{opacity:.12}],
      {duration:remaining,easing:'ease-in-out',fill:'forwards'}))
    await Promise.all(task.animations.map(a=>a.finished))
    if(signal.aborted)return
    const saved=position()
    positions.set(entry,saved)
    const restore=traversal?positions.get(backTo)??history.state?.position:link?.classList.contains('lang')?saved:null
    if(!traversal){
      history.replaceState({portfolio:entry,position:saved},'')
      history.pushState({portfolio:entry+1},'',url)
      entry++
    }else entry=backTo
    path=url.pathname
    install(doc,restore)
    pending=null
  }catch{
    if(pending!==task)return
    cancelVisit()
    if(traversal || location.href===url.href)location.replace(url.href)
    else location.assign(url.href)
  }finally{clearTimeout(timeout)}
}
document.addEventListener('click',e=>{
  if(!ordinary(e))return
  const link=e.target.closest('a[href]')
  if(e.target===menu || link?.matches('#menu .close')){
    e.preventDefault()
    toggleMenu(false)
    return
  }
  if(!link || link.hasAttribute('download') || link.target || link.origin!==location.origin)return
  if(pending?.history && link.pathname.endsWith('/')){
    e.preventDefault()
    return
  }
  if(link.matches('#header [href="#menu"]')){
    e.preventDefault()
    cancelVisit()
    toggleMenu(true)
    return
  }
  if(link.matches('#banner .scrolly')){
    e.preventDefault()
    cancelVisit()
    browse()
    return
  }
  if(!link.pathname.endsWith('/') || link.hash || link.search || !bundle || !wrapper.animate)return
  e.preventDefault()
  const url=new URL(link.href)
  if(wrapper.inert)toggleMenu(false)
  if(url.pathname===path){
    cancelVisit()
    window.scrollTo({top:0,behavior:'smooth'})
    return
  }
  visit(url,{link})
})
if(bundle && wrapper.animate){
  history.scrollRestoration='manual'
  window.addEventListener('popstate',e=>{
    if(wrapper.inert)toggleMenu(false)
    if(location.pathname===path && (e.state?.portfolio??0)===entry){
      cancelVisit()
      return
    }
    visit(new URL(location.href),{backTo:e.state?.portfolio??0})
  })
}
window.addEventListener('pagehide',cancelVisit)
window.addEventListener('pageshow',e=>{
  if(e.persisted)document.body.classList.remove('is-loading')
  if(wrapper.inert)toggleMenu(false)
  bannerState()
})

setupContent()
function setupContent(photo=1){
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
      frame.animate?.([{opacity:0},{opacity:1}],{duration:220,easing:'ease-out'})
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
    let page=photo
    const length=Number(reader.dataset.pages)
    const prev=reader.querySelector('[data-prev]'),next=reader.querySelector('[data-next]')
    const img=reader.querySelector('img')
    function change(d){
      page=Math.min(length,Math.max(1,page+d))
      img.src='/media/photo-'+pad(page)+'.webp'
      if(d)img.animate?.([{opacity:.28},{opacity:1}],{duration:180,easing:'ease-out'})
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
}

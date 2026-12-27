'use strict'
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
let en=location.hash==='#en'||(location.hash!=='#zh' && !navigator.language.toLowerCase().startsWith('zh')),day=false
const language=$('#language'),period=$('#period'),box=$('#light'),film=$('#nightFilm')
function syncPeriod(){
 period.textContent=day?(en?'View night shots':'切换夜景'):(en?'View daylight shots':'切换日景')
 period.setAttribute('aria-pressed',String(day))
}
function translate(){
 document.documentElement.lang=en?'en':'zh-CN'
 language.textContent=en?'中文':'EN'
 language.setAttribute('aria-label',en?'切换中文':'Switch to English')
 for(const t of $$('[data-en]')){
  if(!t.dataset.cn)t.dataset.cn=t.firstChild.textContent
  t.firstChild.textContent=en?t.dataset.en:t.dataset.cn
 }
 for(const t of $$('img[data-alt]')){
  if(!t.dataset.cn)t.dataset.cn=t.alt
  t.alt=en?t.dataset.alt:t.dataset.cn
 }
 syncPeriod()
 updateLocator()
}
language.onclick=()=>{en=!en;translate()}
addEventListener('hashchange',()=>{if(['#en','#zh'].includes(location.hash)){en=location.hash==='#en';translate()}})
// Read the same KK names, craft and daylight variants as the gallery.
const siteCards = $$('#sites .card')
let atlas = null
const viewButtons = $$('[data-group]')
const zoomMap = $('#map-zoom')
let selectedSite = siteCards[0]
function updateLocator() {
 const img = selectedSite.querySelector('img')
 const photo = $('#map-photo')
 if (photo.src !== img.src) photo.src = img.src
 photo.alt = img.alt
 zoomMap.setAttribute('aria-label', (en?'Enlarge ':'查看大图 ') + img.alt)
 $('#map-title').textContent = img.alt
 $('#map-count').textContent = String(siteCards.indexOf(selectedSite)+1).padStart(2,'0') + ' / 09'
 const data = selectedSite.querySelectorAll('figcaption p')
 $('#map-kk').textContent = data[0].lastChild.textContent
 $('#map-vab').textContent = data[1].lastChild.textContent
 const test = Array.from(data).find(p=>p.firstElementChild?.textContent === 'RSS')
 $('#map-rss-line').hidden = !test
 $('#map-rss').textContent = test ? test.lastChild.textContent : ''
 if(atlas)atlas.sync()
}
function visitDistrict(group, site) {
 for (const b of viewButtons) b.setAttribute('aria-pressed',String(b.dataset.group===group))
 for (const c of siteCards) c.hidden = group!=='all' && c.dataset.zone!==group
 selectedSite = site || (selectedSite.hidden ? siteCards.find(c=>!c.hidden) : selectedSite)
 updateLocator()
}
for (const b of viewButtons) b.onclick=()=>{
 visitDistrict(b.dataset.group)
 atlas.filter(siteCards.indexOf(selectedSite))
}
atlas=mountAtlas({
 english:()=>en,
 name:i=>siteCards[i].querySelector('img').alt,
 select:i=>{
  const card=siteCards[i]
  if (card.hidden) visitDistrict('all',card)
  else {selectedSite=card;updateLocator()}
 }
})
atlas.deep()
zoomMap.onclick=()=>selectedSite.querySelector('.open').click()
translate()
period.onclick=()=>{
 day=!day
 for(const img of $$('.card img')){
   img.src=img.dataset[day?'day':'night']
 }
 syncPeriod()
 updateLocator()
}
for(const s of $$('[data-time]'))s.onclick=()=>{
 const seek=()=>{film.currentTime=Number(s.dataset.time)}
 if(film.readyState>0)seek();else film.addEventListener('loadedmetadata',seek,{once:true})
 film.play().catch(()=>{film.controls=true})
}
for (const v of $$('video'))v.onplay=()=>{for (const other of $$('video'))if(v!==other)other.pause()}
$('details').ontoggle=()=>{if(!$('details').open)$('details video').pause()}
let items=[],current=0
function show(step){
 current=(current+step+items.length)%items.length
 const im=items[current].querySelector('img'), dest=box.querySelector('img')
 dest.alt=im.alt;dest.src=im.src
 box.querySelector('p').textContent=(current+1)+' / '+items.length+'   ·   '+im.alt
}
for(const btn of $$('.open')) btn.onclick=()=>{
 items=$$('.open').filter(x=>!x.closest('figure').hidden)
 current=items.indexOf(btn);show(0);box.showModal()
}
$('.close').onclick=()=>box.close()
$('.next').onclick=()=>show(1)
$('.prev').onclick=()=>show(-1)
box.addEventListener('click',e=>{if(e.target===box)box.close()})
box.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(1);if(e.key==='ArrowLeft')show(-1)})
let startX
box.addEventListener('touchstart',e=>{startX=e.touches[0].screenX},{passive:true})
box.addEventListener('touchend',e=>{const d=e.changedTouches[0].screenX-startX;if(Math.abs(d)>55)show(d>0?-1:1)},{passive:true})

// Compare the unmodified frames, loading only the current selection.
{
 const rows=window.jiuquanChecks, image=$('#flightShot'), menu=$('#padchoices')
 let idx=0, phase=1
 function flight(){
  const rec=rows[idx], title=en?rec.en:rec.zh
  $('#actualPad').textContent=title
  $('#actualKK').textContent=rec.pad
  $('#actualVAB').textContent=rec.craft
  $('#actualModel').textContent=rec.model
  $('#actualGain').textContent='+'+rec.delta+' m'
  image.alt=title+' · '+(en?['On pad','Liftoff']:['分级前','离架后'])[phase]
  const path=rec.png[phase]
  if(image.getAttribute('src')!==path) image.src=path
  image.parentNode.href=path
  ;[...menu.children].forEach((el,i)=>{
   el.setAttribute('aria-pressed',String(i===idx))
   el.title=en?rows[i].en:rows[i].zh
  })
  $$('.twophases button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===phase)))
 }
 rows.forEach((rec,i)=>{
  const button=document.createElement('button')
  button.type='button'
  button.textContent=({9401:'603',120:'LC-120',ZQ2:'ZQ-2',ZQ3:'ZQ-3',LJ1:'LJ-1','12A':'CZ-12A'})[rec.k]||rec.k
  button.onclick=()=>{idx=i;flight()}
  menu.appendChild(button)
 })
 $$('.twophases button').forEach((el,i)=>el.onclick=()=>{phase=i;flight()})
 language.addEventListener('click',flight)
 window.addEventListener('hashchange',flight)
 flight()
}

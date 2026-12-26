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
const zones = $$('.district')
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
 for (const zone of zones) {
   const on = zone.dataset.area === selectedSite.dataset.zone
   zone.classList.toggle('picked',on)
   const area = zone.querySelector('.area')
   const pin = zone.querySelector('.pin')
   pin.setAttribute('aria-label',area.textContent)
   for (const b of [area,pin]) b.setAttribute('aria-pressed',String(on))
 }
 for (const btn of $$('.codes button')) {
   const card = document.getElementById(btn.dataset.site)
   btn.setAttribute('aria-pressed',String(card===selectedSite))
   btn.setAttribute('aria-label',card.querySelector('img').alt)
   btn.title=btn.getAttribute('aria-label')
 }
}
function visitDistrict(group, site) {
 for (const b of viewButtons) b.setAttribute('aria-pressed',String(b.dataset.group===group))
 for (const c of siteCards) c.hidden = group!=='all' && c.dataset.zone!==group
 selectedSite = site || (selectedSite.hidden ? siteCards.find(c=>!c.hidden) : selectedSite)
 updateLocator()
}
for (const b of viewButtons) b.onclick=()=>visitDistrict(b.dataset.group)
for (const zone of zones) zone.addEventListener('click',e=>{
 const btn = e.target.closest('button')
 if (btn) visitDistrict(zone.dataset.area,btn.dataset.site ? document.getElementById(btn.dataset.site) : null)
})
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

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
}
language.onclick=()=>{en=!en;translate()}
addEventListener('hashchange',()=>{if(['#en','#zh'].includes(location.hash)){en=location.hash==='#en';translate()}})
translate()
for (const b of $$('[data-group]'))b.onclick=()=>{
 for(const s of $$('[data-group]'))s.setAttribute('aria-pressed',String(b===s))
 for(const c of $$('.card'))c.hidden=b.dataset.group!=='all'&&c.dataset.zone!==b.dataset.group
}
period.onclick=()=>{
 day=!day
 for(const img of $$('.card img')){
   img.src=img.dataset[day?'day':'night']
 }
 syncPeriod()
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

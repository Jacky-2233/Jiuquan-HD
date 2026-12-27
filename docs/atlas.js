'use strict'
// North-up metric projection. The data below comes from the KK groups and the individual .mu spawn transforms.
function mountAtlas(api) {
 const data = {"extent":[-29000,45000,76800,51200],"grid":[7680,5120,1280],"zones":{"HD":{"pos":[0,0],"ll":[100.29141,40.95788],"box":[-1664,1760,3328,2560],"pixels":[5200,4000,1408],"land":[-1017.251,1129.681],"landLL":[100.2793252,40.9680518]},"Trade":{"pos":[17609.249,14652.155],"ll":[100.5009913,41.0896265],"box":[15561.249,16700.155,4096,4096],"pixels":[5632,5632,1408],"land":[16628.716,15293.244],"landLL":[100.4893385,41.0954198]},"North":{"pos":[3604.907,39054.777],"ll":[100.3344584,41.3095378],"box":[2884.907,39564.777,1280,1280],"pixels":[3072,3072,1408],"land":[3599.848,38585.385],"landLL":[100.3343952,41.3053114]}},"pads":{"120":{"zone":"HD","pos":[947.534,181.122],"ll":[100.30266516,40.9595104]},"138":{"zone":"North","pos":[3657.637,39107.487],"ll":[100.33508836,41.31001222]},"921":{"zone":"HD","pos":[0.743,0.67],"ll":[100.29141883,40.95788603]},"5020":{"zone":"North","pos":[3565.297,38991.816],"ll":[100.33398499,41.30897111]},"9401":{"zone":"HD","pos":[757.353,392.042],"ll":[100.30040638,40.96140987]},"ZQ2":{"zone":"Trade","pos":[18169.449,13604.372],"ll":[100.50762771,41.08017949]},"ZQ3":{"zone":"Trade","pos":[18622.645,14187.814],"ll":[100.51303838,41.08542284]},"LJ1":{"zone":"Trade","pos":[18466.071,14969.408],"ll":[100.51119843,41.09246423]},"12A":{"zone":"Trade","pos":[19043.508,14802.57],"ll":[100.51806606,41.09094866]}},"details":{"hangar-HD":["HD",[-1273.251,1385.681,512,512]],"hangar-North":["North",[3429.848,38755.385,340,340]],"hangar-Trade":["Trade",[16292.716,15629.244,672,672]],"pad-120":["HD",[719.534,409.122,456,456]],"pad-12A":["Trade",[18815.508,15030.57,456,456]],"pad-5020":["North",[3376.907,39282.777,456,456]],"pad-921":["HD",[-227.257,228.67,456,456]],"pad-9401":["HD",[529.353,620.042,456,456]],"pad-LJ1":["Trade",[18238.071,15197.409,456,456]],"pad-ZQ2":["Trade",[17941.449,13832.372,456,456]],"pad-ZQ3":["Trade",[18394.646,14415.814,456,456]]}}
 const $ = s => document.querySelector(s)
 const all = s => Array.from(document.querySelectorAll(s))
 const tr = (zh, eng) => api.english() ? eng : zh
 const keys = ['921','9401','120','5020','138','ZQ2','ZQ3','LJ1','12A']
 const zoneNames = { HD:['四号阵地 · LC-43','South · LC-43'], North:['40 号老场','Heritage 40'], Trade:['商业区','Commercial'] }
 const marks = { HD:['总装厂房','Assembly hall'], North:['三号阵地旧址','Area 3'], Trade:['商业区厂房','Assembly hall'] }
 const {zones,pads,extent,details} = data
 const controls = all('[data-pad]')
 const names = Object.fromEntries(controls.map(b => [b.dataset.pad,b.textContent]))
 const areaKeys = name => keys.filter(k => pads[k].zone===name)
 const viewer = $('#viewer'), plane = $('#plane'), frame = $('.viewport')
 const canvas = $('#satellite'), g=canvas.getContext('2d',{alpha:false})
 const box = $('#markers'), live = $('#online'), notice=$('#map-toast')
 const [left,top,wide,high]=extent
 const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
 let W,H,dpr,base,s,cx,cy,tag='921',aim='all',canDraw=false,online=false,labels=true,drawID=0,moveID=0
 let points=new Map(),dragStart
 let messageTimer,onlineTimer,onlineID=0,zoomTimer=0
 const media=new Map()
 const xy=([x,y])=>[W/2+(x-cx)*s,H/2+(cy-y)*s]
 const here=([x,y])=>[cx+(x-W/2)/s,cy-(y-H/2)/s]
 const bounds=b=>[...xy(b),b[2]*s,b[3]*s]
 const inside=([x,y,w,h])=>x<W+2&&y<H+2&&x+w>-2&&y+h>-2
 function toast(t,ms=3600) {
  clearTimeout(messageTimer)
  notice.textContent=t
  notice.hidden=!t
  if(ms)messageTimer=setTimeout(()=>{notice.hidden=true},ms)
 }
 function schedule(){
  if(canDraw&&!online&&!drawID)drawID=requestAnimationFrame(render)
 }
 function load(name) {
  let item=media.get(name)
  if(!item){
   const img=new Image()
   img.decoding='async'
   item={img,ok:false,pixels:0}
   media.set(name,item)

   img.onload=()=>{
    item.ok=true
    item.pixels=img.naturalWidth*img.naturalHeight

    schedule()
   }
   img.onerror=()=>{

    item.failed=Date.now()
    if(name==='overview')toast(tr('影像未能加载，点击工位可重试','Imagery unavailable. Choose a pad to retry.'))
    schedule()
   }
   img.src='media/atlas/'+name+'.webp'
  }else{
   if(item.failed && Date.now()-item.failed>15000){media.delete(name);return load(name)}
   media.delete(name);media.set(name,item)
  }
  return item.ok ? item.img : null
 }
 // Retain the low-resolution overview. Discard off-screen tiles first on mobile.
 function trimCache(){
  const budget=W<600?16500000:32000000
  let used=0
  for(const [key,o] of [...media].reverse()){
   if(key==='overview'||!o.ok)continue
   if(used>budget && !needed.has(key))media.delete(key)
   else used+=o.pixels
  }
 }
 const needed=new Set()
 function draw(name,rect){
  needed.add(name)
  const img=load(name)
  if(img)g.drawImage(img,...rect)
  return !!img
 }
 function tiles(name,rect,[iw,ih,n]){
  const [x,y,w,h]=rect,dx=w/iw,dy=h/ih
  for(let i=0;i<iw;i+=n){
   for(let j=0;j<ih;j+=n){
    const u=Math.max(0,i-1),v=Math.max(0,j-1)
    const b=[x+u*dx,y+v*dy,(Math.min(iw,i+n+1)-u)*dx,(Math.min(ih,j+n+1)-v)*dy]
    if(inside(b))draw(name+'/'+(i/n)+'-'+(j/n),b)
   }
  }
 }
 function render(){
  drawID=0
  if(online||!canDraw||!W||!H)return
  needed.clear()
  g.setTransform(dpr,0,0,dpr,0,0)
  g.globalAlpha=1
  g.fillStyle='#213443';g.fillRect(0,0,W,H)
  const busy=!!moveID||points.size>0
  g.imageSmoothingQuality=busy?'low':'high'
  const main=bounds(extent)
  const areas=Object.entries(zones).filter(([,a])=>inside(bounds(a.box)))
  const local=s>.091&&areas.some(([key,a])=>{
   const [x,y,w,h]=bounds(a.box)
   return x<=0 && y<=0 && x+w>=W && y+h>=H && media.get('base-'+key)?.ok
  })
  if(!local) {
   draw('overview',main)
   if(s*dpr>.026&&!busy&&!zoomTimer)tiles('s2',main,data.grid)
  }
  let mode=0
  if(s>.048){
   for(const [key,area] of areas){
    const rect=bounds(area.box)
    const layer='base-'+key
    g.globalAlpha=clamp((s-.048)/.043,0,1)
    if(draw(layer,rect))mode=1
    g.globalAlpha=1
    if(!busy&&!zoomTimer&&s*dpr>.32)tiles(layer,rect,area.pixels)
   }
  }
  if(s>.54 && !busy){
   for(const [name,[zone,box]] of Object.entries(details)){
    const rect=bounds(box)
    if(inside(rect)&&draw(name,rect))mode=2
   }
  }
  g.fillStyle='rgba(14,24,34,'+(mode?.035:.115)+')'
  g.fillRect(0,0,W,H)
  const credit=$('#credit')
  credit.textContent=mode&&local ? 'Jiuquan HD  ·  KSP / Blender':'Contains modified Copernicus Sentinel data 2026'
  $('#layer-name').textContent=mode ? tr('KSP · 模组俯视图','KSP · 3D model') : 'Sentinel-2  ·  2026-09-28'
  $('#map-hint').textContent=W<530?tr('点选工位 · 双指缩放','Pick a pad · pinch'):tr('拖动平移 · 滚轮缩放 · 双击放大','Drag to move · scroll or double-click to zoom')
  const unit=[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000].filter(v=>v*s<Math.min(117,W*.25)).pop()||1
  $('#scale').style.width=(s*unit)+'px'
  $('#scale span').textContent=unit>=1000?unit/1000+' km':unit+' m'
  $('#minus').disabled=s<=base*1.0001
  $('#plus').disabled=s>=maxS()-.001
  if(labels)paint()
  else box.replaceChildren()
  trimCache()
  viewer.dataset.layer=mode===2?'pad':mode===1?'district':'satellite'
 }
 function label(type,key,p,primary,sub,chosen,action){
  const [x,y]=xy(p)
  if(x<1||y<1||x>W-1||y>H-1)return
  const id=type+key
  let b=box.querySelector('[data-id="'+id+'"]')
  if(!b){
   b=document.createElement('button');b.type='button'
   b.className='callout '+type
   b.dataset.id=id
   b.onclick=action
   box.append(b)
  }
  b.dataset.keep='1'
  if(b.dataset.title!==primary+sub){
   b.replaceChildren(document.createTextNode(primary))
   if(sub){const t=document.createElement('small');t.textContent=sub;b.append(t)}
   b.dataset.title=primary+sub
  }
  b.setAttribute('aria-pressed',String(chosen))
  const w=b.offsetWidth,h=b.offsetHeight
  const onLeft=type==='region-pin' ? key==='Trade' : key==='5020'||key==='LJ1'||key==='9401'
  const far=type==='region-pin'?20:clamp(16+s*24,20,86)
  const away=type==='region-pin'?0:clamp(10+s*13,12,50)
  const low=key==='120'||key==='5020'||key==='ZQ2'
  const spots=[]
  for(const rev of [false,true]){
   const dir=(onLeft!==rev)?-1:1
   for(const delta of [low?away:-away,low?-away:away,0,-h-10,h+10,-h*1.9,h*1.9]){
    const px=x+(dir<0?-w:0)+dir*far,py=y-h/2+delta
    const u=clamp(px,7,W-w-7),v=clamp(py,7,H-h-(W<530?24:22))
    let cost=Math.abs(px-u)+Math.abs(py-v)+(rev?13:0)+Math.abs(delta-(low?away:-away))*.16
    for(const [l,t,bw,bh]of occupied)if(u+w>l-6&&u<l+bw+6&&v+h>t-5&&v<t+bh+5)cost+=250
    if(x>u-7&&x<u+w+7&&y>v-7&&y<v+h+7)cost+=500
    spots.push([u,v,cost])
   }
  }
  const [u,v]=spots.sort((l,r)=>l[2]-r[2])[0]
  occupied.push([u,v,w,h])
  b.style.left=Math.round(u)+'px';b.style.top=Math.round(v)+'px'
  g.beginPath();g.moveTo(x,y);g.lineTo(clamp(x,u+2,u+w-2),clamp(y,v+3,v+h-3))
  g.lineWidth=3;g.strokeStyle='#12223199';g.stroke()
  g.lineWidth=1.3;g.strokeStyle=chosen?'#ffbf64':'#fff';g.stroke()
  const r=type==='region-pin'?7:4.8
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=chosen?'#ffbf64':'#f8faf8';g.fill()
  g.strokeStyle='#0c1a26';g.lineWidth=2.5;g.stroke()
  g.beginPath();g.arc(x,y,r+3,0,2*Math.PI);g.lineWidth=1.1;g.strokeStyle=chosen?'#ffcf8b':'#fff';g.stroke()
 }
 let occupied=[]
 function paint(){
  occupied=[[W-57,H/2-69,57,138],[W-55,0,55,68],[0,H-(W<530?56:39),118,56]]
  for(const b of box.children)b.dataset.keep=''
  if(s<.035){
   g.setLineDash([4,5]);g.lineWidth=1.2;g.strokeStyle='#fff9'
   g.beginPath()
   for(const key of ['North','HD','Trade'])g.lineTo(...xy(zones[key].pos))
   g.stroke();g.setLineDash([])
  }
  for(const [z,q] of Object.entries(zones)){
   const list=areaKeys(z)
   if(s<(z==='North'?.28:z==='HD'?.085:.066)){
    label('region-pin',z,q.pos,tr(...zoneNames[z]),list.map(k=>k==='9401'?'603':names[k]).join('  ·  '),pads[tag].zone===z,()=>district(z))
   }else{
    for(const k of [tag,...list.filter(t=>t!==tag)]){
     if(pads[k].zone!==z)continue
     label('pad-pin',k,pads[k].pos,names[k],'',k===tag,()=>pick(k))
    }
    label('landmark',z,q.land,tr(...marks[z]),'',pads[tag].zone===z&&aim==='land',()=>landmark(z))
   }
  }
  for(const b of [...box.children])if(!b.dataset.keep)b.remove()
 }
 const maxS=()=>Math.max(4.4,Math.min(7,W/155))
 function limit(){
  s=clamp(s,base,maxS())
  const dw=W/s/2,dh=H/s/2
  cx=dw*2>=wide?left+wide/2:clamp(cx,left+dw,left+wide-dw)
  cy=dh*2>=high?top-high/2:clamp(cy,top-high+dh,top-dh)
 }
 function home(){
  return [8900,19450,base]
 }
 function point(where,z=pads[tag].zone){
  const q=zones[z]
  if(where==='all')return home()
  if(where==='district'){
   const nodes=areaKeys(z).map(k=>pads[k].pos).concat([q.land])
   const xs=nodes.map(n=>n[0]),ys=nodes.map(n=>n[1])
   const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys)
   const extra=z==='North'?184:z==='HD'?364:420
   const ratio=Math.min((W-78)/(xmax-xmin+extra),(H-60)/(ymax-ymin+extra))
   return [(xmin+xmax)/2+18/ratio,(ymin+ymax)/2,ratio]
  }
  if(where==='land')return [...q.land,Math.min(W,H)/(z==='North'?220:340)]
  return [...pads[tag].pos,Math.min(W,H)/198]
 }
 function size(){
  const w=frame.clientWidth,h=frame.clientHeight
  if(!w||!h||w===W&&h===H)return
  W=w;H=h;dpr=Math.min(2,devicePixelRatio||1)
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  base=Math.min(H/47200,Math.max(W/wide,H/high))
  cancelAnimationFrame(moveID);moveID=0
  if(aim!=='manual'||!s)[cx,cy,s]=point(aim)
  limit();schedule()
 }
 function go(where){
  cancelAnimationFrame(moveID);moveID=0
  aim=where;canDraw=true
  const [nx,ny,ns]=point(where)
  const from=[cx,cy,s], stamp=performance.now()
  const duration=matchMedia('(prefers-reduced-motion:reduce)').matches?0:440
  const near=Math.min(s,ns)
  const mid=clamp(Math.min(W,H)/Math.max(1,Math.hypot(nx-cx,ny-cy)),base,near)
  function step(now){
   const p=duration?clamp((now-stamp)/duration,0,1):1
   const t=p*p*(3-2*p)
   cx=from[0]+(nx-from[0])*t;cy=from[1]+(ny-from[1])*t
   s=from[2]*Math.pow(ns/from[2],t)*Math.pow(mid/near,Math.sin(Math.PI*t))
   limit()
   moveID=p<1?requestAnimationFrame(step):0;schedule()
  }
  if(where!=='all'){
   const z=pads[tag].zone
   load('base-'+z)
   if(where==='pad')load('pad-'+(tag==='138'?'5020':tag))
   if(where==='land')load('hangar-'+z)
  }
  if(!duration)step(stamp);else moveID=requestAnimationFrame(step)
  sync()
 }
 function zoom(ratio,p=[W/2,H/2]){
  const [east,north]=here(p)
  free()
  s=clamp(s*ratio,base,maxS())
  cx=east-(p[0]-W/2)/s;cy=north+(p[1]-H/2)/s
  limit();schedule()
 }
 function free(){
  cancelAnimationFrame(moveID);moveID=0;aim='manual'
 }
 function defer(){
  clearTimeout(zoomTimer)
  zoomTimer=setTimeout(()=>{zoomTimer=0;schedule()},145)
 }
 function coords(e){const r=plane.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 plane.addEventListener('wheel',e=>{
  if(!online && (e.ctrlKey||e.metaKey||viewer.classList.contains('expanded')||e.deltaY&&document.activeElement===plane||e.deltaY&&innerWidth>900)){
   e.preventDefault()
   defer();zoom(Math.exp(clamp(-e.deltaY*(e.deltaMode?0.045:.0028),-.75,.75)),coords(e))
  }
 },{passive:false})
 plane.addEventListener('dblclick',e=>{if(!e.target.closest('button'))zoom(2.2,coords(e))})
 function gesture(){
  const [p,q]=[...points.values()]
  if(!p)return null
  let center=q?[(p[0]+q[0])/2,(p[1]+q[1])/2]:p
  const dist=q?Math.max(3,Math.hypot(p[0]-q[0],p[1]-q[1])):1
  return {center,dist,world:here(center),scale:s}
 }
 plane.addEventListener('pointerdown',e=>{
  if(e.button!==0||online||e.target.closest('button'))return
  plane.focus({preventScroll:true})
  plane.setPointerCapture(e.pointerId)
  points.set(e.pointerId,coords(e))
  plane.classList.add('dragging')
  dragStart=gesture()
 })
 plane.addEventListener('pointermove',e=>{
  if(!points.has(e.pointerId))return
  points.set(e.pointerId,coords(e))
  const {center:[x,y],dist}=gesture()
  const {world,scale}=dragStart
  if(Math.hypot(x-dragStart.center[0],y-dragStart.center[1])<1&&points.size===1)return
  free()
  s=clamp(scale*dist/dragStart.dist,base,maxS())
  cx=world[0]-(x-W/2)/s;cy=world[1]+(y-H/2)/s
  limit();schedule()
 })
 function release(e){
  if(!points.delete(e.pointerId))return
  if(!points.size)plane.classList.remove('dragging')
  dragStart=gesture();schedule()
 }
 for(const t of ['pointerup','pointercancel','lostpointercapture'])plane.addEventListener(t,release)
 plane.addEventListener('keydown',e=>{
  if(e.target!==plane)return
  if(e.key==='+'||e.key==='=')closer()
  else if(e.key==='-')farther()
  else if(e.key==='Home')go('all')
  else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   free();cx+=({'ArrowLeft':-70,'ArrowRight':70}[e.key]||0)/s
   cy+=({'ArrowDown':-70,'ArrowUp':70}[e.key]||0)/s
   limit();schedule()
  }else return
  e.preventDefault()
 })
 function closer(){
  if(aim==='all')district(pads[tag].zone)
  else if(aim==='district')pick(tag)
  else zoom(1.95)
 }
 function farther(){
  if(aim==='pad'||aim==='land')go('district')
  else if(aim==='district')go('all')
  else zoom(1/1.95)
 }
 $('#plus').onclick=closer
 $('#minus').onclick=farther
 $('#labels').onclick=e=>{labels=!labels;e.currentTarget.setAttribute('aria-pressed',String(labels));schedule()}
 function expand(on){
  viewer.classList.toggle('expanded',on)
  document.body.classList.toggle('map-open',on)
  $('#map-expand').setAttribute('aria-pressed',String(on))
  for(const el of all('header,main>section,footer,#lc43,#pads,#sites,.map-foot,#map>.sectionhead')){
   if(!el.contains(viewer))el.inert=on
  }
  size();sync()
  if(!on)viewer.scrollIntoView({block:'nearest',behavior:'instant'})
 }
 $('#map-expand').onclick=()=>expand(!viewer.classList.contains('expanded'))
 addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('#light').open&&viewer.classList.contains('expanded'))expand(false)
 })
 function mark(k){
  tag=k
  api.select(keys.indexOf(k))
  sync()
 }
 function district(z){
  if(pads[tag].zone!==z)mark(areaKeys(z)[0])
  if(online)atlasMode(false)
  go('district')
 }
 function landmark(z){
  if(pads[tag].zone!==z)mark(areaKeys(z)[0])
  if(online)real('land')
  else go('land')
 }
 function pick(k){
  mark(k)
  if(online)real('pad')
  else go('pad')
 }
 function sync(){
  const z=pads[tag].zone
  for(const b of controls){
   b.setAttribute('aria-pressed',String(b.dataset.pad===tag))
   const t=api.name(keys.indexOf(b.dataset.pad))
   b.title=t;b.setAttribute('aria-label',t)
  }
  for(const b of all('.region'))b.setAttribute('aria-pressed',String(b.dataset.zone===z))
  $('#hangar').textContent=tr(...marks[z])
  $('#map-expand').textContent=viewer.classList.contains('expanded')?tr('收起','Close'):tr('大图','Expand')
  $('#mode-sat').setAttribute('aria-pressed',String(online))
  $('#mode-game').setAttribute('aria-pressed',String(!online))
  if(online){
   $('#layer-name').textContent='Esri · '+(aim==='land'?tr(...marks[z]):names[tag])
   $('#map-hint').textContent=tr('实景参考 · 拖动看周边','Imagery · drag to explore')
  }
  schedule()
 }
 function atlasMode(value){
  online=value
  live.hidden=!value
  $('#tools').hidden=value
  plane.inert=value
  if(!value){
   clearTimeout(onlineTimer);onlineID++
   live.replaceChildren();toast('')
   schedule()
  }
  sync()
 }
 function real(where){
  cancelAnimationFrame(moveID);moveID=0
  aim=where;atlasMode(true)
  const id=++onlineID
  clearTimeout(onlineTimer)
  viewer.dataset.layer='online'
  const iframe=document.createElement('iframe')
  iframe.title=tr('发射场周边高清卫星实景','HD satellite imagery around the launch site')
  iframe.referrerPolicy='strict-origin-when-cross-origin'
  const link=new URL('imagery.html',document.baseURI)
  const q=where==='land'?zones[pads[tag].zone].landLL:pads[tag].ll
  link.search=new URLSearchParams({center:q.join(','),lang:api.english()?'en':'zh-CN'})
  iframe.src=link
  live.replaceChildren(iframe)
  toast(tr('正在载入高清卫星实景…','Loading satellite imagery…'),0)
  onlineTimer=setTimeout(()=>{if(id===onlineID)offline()},30000)
 }
 function offline(){
  const mode=aim
  atlasMode(false);go(mode)
  toast(tr('卫星服务暂时不可用，已回到工位地图','Imagery offline. Showing the local atlas.'),6000)
 }
 addEventListener('message',e=>{
  if(!online||e.origin!==location.origin||e.source!==live.firstChild?.contentWindow)return
  if(e.data==='earth-ready'){clearTimeout(onlineTimer);toast('');viewer.dataset.layer='imagery'}
  if(e.data==='earth-error')offline()
  if(e.data==='exit-map'&&viewer.classList.contains('expanded'))expand(false)
 })
 $('#mode-game').onclick=()=>{if(online){atlasMode(false);go(aim)}else if(aim==='manual')go('pad')}
 $('#mode-sat').onclick=()=>real(aim==='land'?'land':'pad')
 $('#map-fit').onclick=()=>{if(online)atlasMode(false);go('all')}
 for(const b of controls)b.onclick=()=>pick(b.dataset.pad)
 for(const b of all('.region'))b.onclick=()=>district(b.dataset.zone)
 $('#near').onclick=()=>pick(tag)
 $('#site-zone').onclick=()=>district(pads[tag].zone)
 $('#hangar').onclick=()=>landmark(pads[tag].zone)
 new ResizeObserver(size).observe(frame)
 size()
 const watch=new IntersectionObserver(items=>{
  if(items.some(t=>t.isIntersecting)){canDraw=true;schedule();watch.disconnect()}
 },{rootMargin:'550px'})
 watch.observe(viewer)
 function deep(){
  const raw=location.hash.match(/^#map-([a-z0-9]+)$/i)?.[1]?.toUpperCase()
  const k=raw==='603'?'9401':raw
  if(location.hash==='#map'){if(online)atlasMode(false);go('all')}
  if(k==='LC43'){$('#map').scrollIntoView({behavior:'instant'});district('HD')}
  if(k&&keys.includes(k)){
   $('#map').scrollIntoView({behavior:'instant'})
   pick(k)
  }
 }
 addEventListener('hashchange',deep)
 return {sync,deep, filter(i){if(keys[i]!==tag){tag=keys[i];if(online)real('pad');else go('district')}sync()}}
}

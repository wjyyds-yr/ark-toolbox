const {app,BrowserWindow,nativeImage}=require('electron')
const fs=require('node:fs'), path=require('node:path')
const tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'ark-ui-'))
app.setPath('userData',tmp);app.getVersion=()=>require('./package.json').version
const errors=[]
app.on('browser-window-created',(_,w)=>{
  w.webContents.on('console-message',(_,level,msg)=>{if(level>=3)errors.push(msg)})
  w.webContents.once('did-finish-load',async()=>{
    try{
      const result=await w.webContents.executeJavaScript('('+exercise.toString()+')()')
      fs.writeFileSync('models.png',Buffer.from(result.sheet.split(',')[1],'base64'));delete result.sheet
      await new Promise(r=>setTimeout(r,300))
      await w.webContents.executeJavaScript('document.getElementById("toast").hidden=true'); await new Promise(r=>setTimeout(r,100));fs.writeFileSync('preview.png',(await w.webContents.capturePage()).resize({width:850}).toPNG())
      await w.webContents.executeJavaScript("document.querySelector('[data-page=recipes]').click()")
      await new Promise(r=>setTimeout(r,220))
      fs.writeFileSync('recipes.png',(await w.webContents.capturePage()).resize({width:850}).toPNG())
      w.setSize(1080,740)
      await new Promise(r=>setTimeout(r,300))
      result.smallWrapped=await w.webContents.executeJavaScript("Array.from(document.querySelectorAll('#recipes article div')).filter(el=>el.clientHeight>25).map(el=>el.innerText)")
      if(errors.length)throw Error(errors.join(' '))
      fs.writeFileSync('smoke.log',JSON.stringify(result))
    }catch(e){fs.writeFileSync('smoke.log',String(e)+' '+errors)}
    app.exit()
  })
})
async function exercise(){
  const click=s=>document.querySelector(s).click()
  const wait=()=>new Promise(r=>setTimeout(r,150))
  await wait()
  click('#choose')
  const animals=document.querySelectorAll('#animalList button').length
  const search=document.querySelector('#species')
  for(const q of ['南巨','Argentavis','Rex_Character_BP_C']){
    search.value=q;search.oninput()
    if(!document.querySelector('#animalList button'))throw Error('生物检索失败 '+q)
  }
  click('#animalList button')
  const credit=document.querySelector('footer .credit strong')
  if(credit?.innerText!=='友人工作室'||!credit.offsetWidth)throw Error('署名未显示')
  let count=0
  for(const tab of ['base','asa']){
    click('[data-set="'+tab+'"]')
    for(const b of document.querySelectorAll('#colors button')){
      if(!Number(b.dataset.id))continue
      b.click()
      if(document.querySelector('#lines').textContent!== 'cheat SetTargetDinoColor 0 '+b.dataset.id)throw Error('指令错误')
      count++
    }
  }
  click('[data-set="base"]')
  for(const [i,id] of [53,56,3,8,28,52].entries()){
    click('#regions button:nth-child('+(i+1)+')')
    click('[data-id="'+id+'"]')
  }
  await wait()

  const surface=document.querySelector('#model')
  const sample=()=>{
    const data=surface.getContext('2d').getImageData(0,0,1024,512).data
    let h=0
    for(let i=0;i<data.length;i+=16)h=Math.imul(h+data[i]+data[i+1]*257+data[i+2]*65537+data[i+3],31)>>>0
    return h
  }
  const views=new Set(),unchanged=[]
  const sheet=document.createElement('canvas')
  sheet.width=1200;sheet.height=1040
  const g=sheet.getContext('2d')
  g.fillStyle='#162631';g.fillRect(0,0,1200,1040)
  const samples=[0,3,7,8,11,21,47,51,67,68,69,75,96,99,140,150]
  let checked=0
  const saved=[...scheme]
  for(const a of ARK_ANIMALS){
    scheme.fill(0)
    await viewer.load(a)
    const original=sample()
    if(!original||surface.dataset.name!==ARK_MODELS[a.id].name)throw Error('模型未加载 '+a.cn)
    views.add(original)
    const index=samples.indexOf(ARK_ANIMALS.indexOf(a))
    const angles=new Set()
    for(const deg of [0,90,180,270,360]){
      viewer.orbit(deg,0)
      const hash=sample()
      if(hash===0)throw Error('空视图 '+a.cn+deg)
      if(deg===0||deg===360){
        if(deg===0)angles.add(hash)
        else if(!angles.has(hash))throw Error('整圈未复位 '+a.cn)
      }else angles.add(hash)
      checked++
    }
    if(angles.size<3)throw Error('缺少立体视角 '+a.cn)
    click('#resetView')
    if(index>=0){
      const x=index%4*300,y=Math.floor(index/4)*260
      g.drawImage(surface,x+2,y+36,296,148)
      g.fillStyle='white';g.font='14px sans-serif';g.fillText(a.cn,x+12,y+215)
    }
    scheme=[...saved];viewer.color()
    if(original===sample())unchanged.push(a.cn)
  }
  choose('阿根廷巨鹰');choose('甲龙');choose('闪电飞龙')
  await wait()
  if(surface.dataset.name!=='Lightning Wyvern')throw Error('切换失败')
  click('#spin');await wait();click('#spin')
  click('#resetView')
  const flat=sample()
  click('#toggleView')
  if(sample()===flat||!sample())throw Error('参考图失败')
  click('#toggleView')
  surface.setPointerCapture=()=>{};surface.onpointerdown({pointerId:1,clientX:100,clientY:100})
  surface.onpointermove({clientX:160,clientY:125})
  await wait()
  if(sample()===flat)throw Error('视角未变化')
  surface.onpointercancel()
  click('#resetView')
  if(sample()!==flat)throw Error('重置失败')

  const expected=[53,56,3,8,28,52].map((id,i)=>'cheat SetTargetDinoColor '+i+' '+id).join(' | ')
  let copied
  Object.defineProperty(navigator.clipboard,'writeText',{value:async s=>{copied=s}})
  click('#copy')
  if(copied!==expected)throw Error('合并指令不符')
  click('[data-page="commands"]')
  const input=document.querySelector('#commands input')
  input.value='强制驯服';input.oninput()
  if(!document.querySelector('#commands .results').innerText.includes('ForceTame'))throw Error('搜索失败')
  click('[data-page="recipes"]')
  const wrapped=[...document.querySelectorAll('#recipes article div')].filter(el=>el.clientHeight>25).length
  click('[data-page="saves"]')
  await wait()
  click('[data-page="paint"]')
  if(!document.querySelector('#version').textContent)throw Error('IPC 失败')
  return {sheet:sheet.toDataURL(),checked,views:views.size,unchanged,animals,wrapped,count,recipes:document.querySelectorAll('#recipes article').length,lines:document.querySelector('#lines').textContent}
}
require('./main')



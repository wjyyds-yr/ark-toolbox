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
      fs.writeFileSync('angles.png',Buffer.from(result.split(',')[1],'base64'))
    }finally{app.exit()}
  })
})
async function exercise(){
  const board=document.createElement('canvas')
  board.width=1120;board.height=544
  const g=board.getContext('2d')
  g.fillStyle='#14232e';g.fillRect(0,0,1120,544)
  g.fillStyle='#9ae6d5';g.font='bold 15px sans-serif';g.textAlign='center'
  for(const [i,idx] of [0,21,67].entries()){
    await viewer.load(ARK_ANIMALS[idx])
    for(const [j,deg] of [0,90,180,270].entries()){
      viewer.orbit(deg,.15)
      g.drawImage(document.getElementById('model'),280*j,48+164*i,280,140)
      if(!i)g.fillText(['左侧','正面','右侧','背面'][j],140+280*j,31)
    }
  }
  return board.toDataURL()
}
require('./main')

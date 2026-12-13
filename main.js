const {app,BrowserWindow,ipcMain,dialog,shell,safeStorage}=require('electron')
const fs=require('node:fs')
const {join}=require('node:path')
const saves=require('./lib/saves'), rcon=require('./lib/rcon')
let busy=false, win
if (!app.requestSingleInstanceLock()) app.quit()
else app.whenReady().then(async()=>{
  app.on('second-instance',()=>{win?.restore();win?.focus()})
  const root=app.getPath('userData'), file=join(root,'config.json')
  let cfg={arkDir:'',snapRoot:join(root,'snapshots'),rcon:{host:'127.0.0.1',port:27020,password:''}}
  fs.mkdirSync(cfg.snapRoot,{recursive:true})
  if(fs.existsSync(file)){
    try {
      const {secret,...saved}=JSON.parse(fs.readFileSync(file,'utf8'))
      cfg={...cfg,...saved}
      cfg.rcon.password=secret?safeStorage.decryptString(Buffer.from(secret,'base64')):''
    } catch { dialog.showErrorBox('设置读取失败','请核对目录并重新设置 RCON 密码') }
  }
  const pickable=new Set([cfg.snapRoot,cfg.arkDir,join(root,'snapshots')])
  function handle(name,fn){ipcMain.handle(name,(_,arg)=>fn(arg))}
  handle('cfg:get',()=>cfg)
  handle('cfg:set',patch=>{
    if(busy) throw Error('存档操作中')
    const next={...cfg,...patch,rcon:{...cfg.rcon,...patch.rcon}}
    if(!pickable.has(next.arkDir)||!pickable.has(next.snapRoot)) throw Error('请使用目录选择器')
    const {password,...server}=next.rcon
    const secret=password?safeStorage.encryptString(password).toString('base64'):''
    fs.writeFileSync(file+'.tmp',JSON.stringify({...next,rcon:server,secret}))
    fs.renameSync(file+'.tmp',file)
    return cfg=next
  })
  handle('app:init',async()=>({cfg,version:app.getVersion(),count:await saves.list(cfg).then(v=>v.length).catch(()=>0)}))
  handle('dialog:pickFolder',async({title})=>{
    const {filePaths}=await dialog.showOpenDialog(win,{title,properties:['openDirectory','createDirectory']})
    if(filePaths[0]) pickable.add(filePaths[0])
    return filePaths[0]
  })
  handle('shell:openPath',async p=>{
    if(p && pickable.has(p) && fs.statSync(p).isDirectory()){
      const error=await shell.openPath(p)
      if(error) throw Error(error)
    }
  })
  handle('rcon:test',()=>rcon.test(cfg.rcon))
  handle('rcon:exec',({command})=>{
    if(/[\r\n\0|]/.test(command)) throw Error('仅支持单条指令')
    return rcon.exec({...cfg.rcon,command})
  })
  for(const [op,fn] of Object.entries(saves)) handle('saves:'+op,async({id,note}={})=>{
    if(busy) throw Error('存档操作中，请稍候')
    busy=true
    try { return await fn(cfg,...(op==='create'?[note]:[id,note])) }
    catch(e){
      if(['EBUSY','EPERM','EACCES'].includes(e.code)) throw Error('文件被占用或权限不足，服务器还在运行时请先关服，再检查权限')
      throw e
    } finally { busy=false }
  })
  win=new BrowserWindow({icon:join(__dirname,'assets','ark.ico'),width:1320,height:922,minWidth:1080,minHeight:740,backgroundColor:'#0d141b',autoHideMenuBar:true,
    webPreferences:{preload:join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}})
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',e=>e.preventDefault())
  win.on('close',e=>{if(busy){e.preventDefault();dialog.showErrorBox('正在操作存档','请等待操作完成再关闭')}})
  await win.loadFile(join(__dirname,'renderer/index.html'))
})

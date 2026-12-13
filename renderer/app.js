'use strict'
const $=id=>document.getElementById(id)
const all=s=>[...document.querySelectorAll(s)]
const api=window.ark
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const load=(key,def)=>JSON.parse(localStorage.getItem(key)||JSON.stringify(def))
const save=(key,val)=>localStorage.setItem(key,JSON.stringify(val))
let timer,cfg
function notify(text){
  clearTimeout(timer)
  $('toast').textContent=text
  $('toast').hidden=false
  timer=setTimeout(()=>$('toast').hidden=true,4300)
}
window.onunhandledrejection=e=>notify(e.reason.message||String(e.reason))
function ask(title,params=[],message=''){
  const d=$('modal')
  d.querySelector('h2').textContent=title
  $('fields').innerHTML='<pre>'+escapeText(message)+'</pre>'+params.map(p=>'<label>'+escapeText(p.label)+'<input required maxlength="500" value="'+escapeText(p.def)+'"></label>').join('')
  $('fields').firstChild.hidden=!message
  d.returnValue=''
  d.showModal()
  return new Promise(resolve=>d.onclose=()=>resolve(d.returnValue==='ok'?all('#fields input').map(i=>i.value.trim()):null))
}
async function copy(text){
  await navigator.clipboard.writeText(text)
  notify('已复制到剪贴板')
}
for(const b of all('nav button')) b.onclick=()=>{
  all('nav button').forEach(t=>t.classList.toggle('active',t===b))
  all('main section').forEach(s=>s.hidden=s.id!==b.dataset.page)
  document.querySelector('main').scrollTop=0
  if(b.dataset.page==='saves') refresh()
}

// 六区配色与指令共用一份状态。0 表示忽略该区域。
const palette=new Map(ARK_COLORS.map(c=>[c.id,c]))
const regionLabel=i=>animal&&!animal.regions.includes(i)?'参考区':'染色区'
const fav=new Set(load('favorites',[]))
const original='repeating-linear-gradient(125deg,#526370 0 4px,#72838e 4px 6px)'
const swatch=id=>palette.get(id)?.hex||original
let selected=0,scheme=Array(6).fill(0),set='base',presets=load('schemes',[])
let currentName='霸王龙'
let animal=ARK_ANIMALS[0]
function choose(name){
  const key=name.toLowerCase()
  animal=ARK_ANIMALS.find(a=>[a.cn,a.id,a.en].some(text=>text.toLowerCase()===key))
  currentName=name=animal?.cn||name
  viewer.load(animal)
  $('choose').textContent=name+' ▾'
  $('choose').title=animal?animal.en+' · '+animal.id:name
  $('animals').close()
  selected=Number(animal?.regions[0]||0)
  paint()
}
function showAnimals(){
  const q=$('species').value.trim().toLowerCase()
  const list=$('animalList')
  list.replaceChildren()
  let last,group
  for(const a of ARK_ANIMALS){
    if(![a.cn,a.en,a.aliases,a.id,a.cat].join(' ').toLowerCase().includes(q))continue
    if(last!==a.cat){
      last=a.cat
      const h=document.createElement('h3')
      h.textContent=a.cat
      group=document.createElement('div')
      list.append(h,group)
    }
    const b=document.createElement('button')
    const thumb=document.createElement('img')
    thumb.loading='lazy'
    thumb.alt=''
    thumb.src='../assets/species/'+encodeURIComponent(ARK_MODELS[a.id].name)+'.png'
    b.append(thumb,document.createTextNode(a.cn))
    b.title=a.en+' · '+a.id
    b.classList.toggle('active',currentName===a.cn)
    b.onclick=()=>choose(a.cn)
    group.append(b)
  }
  if(!last)list.textContent='未收录，可直接使用输入名称。'
  list.scrollTop=0
}
$('choose').onclick=()=>{
  $('species').value=''
  $('species').placeholder='搜索 '+ARK_ANIMALS.length+' 种生物及变种 · 名称、别名、英文或游戏 ID'
  showAnimals()
  $('animals').showModal()
  $('species').focus()
}
$('expand').onclick=()=>{
  const expanded=document.querySelector('.preview').classList.toggle('expanded')
  $('expand').textContent=expanded?'收起预览':'放大预览'
}
$('closeAnimals').onclick=()=>$('animals').close()
$('species').oninput=showAnimals
$('custom').onclick=()=>{
  const value=$('species').value.trim()
  if(value)choose(value)
}
$('species').onkeydown=e=>{
  if(e.key==='Enter')($('animalList').querySelector('button')||$('custom')).click()
}
function dyeCommands(){
  return scheme.flatMap((id,i)=>id?['SetTargetDinoColor '+i+' '+id]:[])
}
function paint(){
  viewer.color()
  for(const container of ['regions','strip']){
    $(container).innerHTML=scheme.map((id,i)=>{
      const style='style="--c:'+swatch(id)+'"'
      const unused=animal&&!animal.regions.includes(i)
      const label=container==='strip'?'':regionLabel(i)+' '+i+'<span><i '+style+'></i>'+(id?'#'+id:'原色')+'</span>'
      return '<button class="'+(selected===i?'active':'')+'" title="'+(unused?'此生物可能不显示该区，仍可手动上色':regionLabel(i))+'" '+style+'>'+label+'</button>'
    }).join('')
    all('#'+container+' button').forEach((b,i)=>b.onclick=()=>select(i))
  }
  const lines=dyeCommands()
  $('lines').textContent=lines.map(cmd=>'cheat '+cmd).join(' | ')||'选择染色区，再点击下方色板'
  $('copy').disabled=$('execute').disabled=!lines.length
  $('amount').textContent=lines.length+' / 6'
  all('#colors button').forEach(b=>b.classList.toggle('chosen',+b.dataset.id===scheme[selected]))
  hint(scheme[selected])
}
function select(i){selected=i;paint()}
function hint(id){
  const c=palette.get(id)
  $('hint').textContent=regionLabel(selected)+' '+selected+'　'+(c?'#'+id+'  '+c.cn+'  '+c.name+'  '+c.hex:'保留原色')
}
function hue(c){
  const [r,g,b]=c.hex.slice(1).match(/../g).map(x=>parseInt(x,16))
  const m=Math.max(r,g,b),d=m-Math.min(r,g,b)
  return d?((m===r?(g-b)/d:m===g?2+(b-r)/d:4+(r-g)/d)+6)%6:7+m/255
}
function colors(){
  const q=$('findColor').value.trim().toLowerCase()
  const items=ARK_COLORS.filter(c=>(set==='fav'?fav.has(c.id):c.set===set)&&[c.cn,c.name,c.hex,c.id].some(x=>String(x).toLowerCase().includes(q)))
  if($('sort').selectedIndex) items.sort((a,b)=>hue(a)-hue(b))
  $('colors').replaceChildren()
  for(const c of [{id:0,cn:'保留原色',hex:''},...items]){
    const b=document.createElement('button')
    b.dataset.id=c.id
    b.style.setProperty('--c',swatch(c.id))
    b.textContent=c.id||'原色'
    b.title=c.cn+' '+c.hex
    b.classList.toggle('star',fav.has(c.id))
    b.onmouseenter=()=>hint(c.id)
    b.onclick=()=>{scheme[selected]=c.id;paint()}
    b.oncontextmenu=e=>{
      e.preventDefault()
      if(!c.id)return
      if(fav.has(c.id))fav.delete(c.id);else fav.add(c.id)
      save('favorites',[...fav]);colors()
    }
    $('colors').append(b)
  }
  paint()
}
$('colors').onmouseleave=()=>hint(scheme[selected])
all('#sets button').forEach(b=>b.onclick=()=>{
  set=b.dataset.set
  all('#sets button').forEach(t=>t.classList.toggle('active',b===t))
  $('findColor').value=''
  colors()
})
$('sort').onchange=$('findColor').oninput=colors
$('clear').onclick=()=>{scheme.fill(0);select(0)}
$('copy').onclick=()=>copy($('lines').textContent)
$('execute').onclick=()=>send(dyeCommands())
function options(){
  $('presets').length=1
  presets.forEach(p=>$('presets').add(new Option(p.name)))
  save('schemes',presets)
}
$('savePreset').onclick=async()=>{
  const ans=await ask('保存配色',[{label:'方案名称',def:currentName+' '+(presets.length+1)}])
  if(!ans?.[0])return
  presets.push({name:ans[0],species:currentName,scheme:[...scheme]})
  options();$('presets').selectedIndex=presets.length
}
$('presets').onchange=()=>{
  const p=presets[$('presets').selectedIndex-1]
  if(p){scheme=[...p.scheme];choose(p.species)}
}
$('dropPreset').onclick=async()=>{
  const i=$('presets').selectedIndex-1
  if(i<0)return notify('请先选择方案')
  if(await ask('删除方案？',[],presets[i].name)){presets.splice(i,1);options()}
}
options();colors();choose(currentName)

// 指令和配方共用分类检索
function lookup(id,data){
  const root=$(id),input=root.querySelector('input'),results=root.querySelector('.results')
  let cat='全部'
  function render(){
    const q=input.value.toLowerCase().trim()
    const rows=data.filter(x=>(cat==='全部'||x.cat===cat)&&[x.name,x.cat,x.en,x.syntax,x.desc,...(x.materials||[]).map(m=>m.item)].join(' ').toLowerCase().includes(q))
    results.innerHTML=rows.map(x=>{
      if(x.materials) return '<article title="'+x.en+'"><b>'+x.name+'</b><small class="'+(x.pending?'warn':'')+'">'+(x.pending?'待核对':'×'+x.yield)+'</small><div>'+x.materials.map(m=>'<span>'+m.item+(m.qty?'×'+m.qty:'')+'</span>').join(' · ')+'</div><small>'+x.station+'</small></article>'
      const locked=x.path||/待核对|配置项/.test(x.desc)
      return '<article class="row"><div><b>'+x.name+'</b><code>'+escapeText(x.syntax)+'</code><small>'+x.desc+'</small></div><button>复制</button><button '+(locked?'disabled':'')+'>RCON 执行</button></article>'
    }).join('')||'<p>没有匹配项，请换个关键词或分类。</p>'
    if(id==='commands') [...results.children].forEach((el,i)=>{
      el.querySelectorAll('button').forEach((b,j)=>b.onclick=async()=>{
        const x=rows[i]
        const args=x.params.length?await ask(x.name,x.params,x.syntax):[]
        if(!args)return
        if(args.some(v=>!v))return notify('请填写完整参数')
        const cmd=x.cmd==='DinoCountMultiplier'?x.cmd+'='+args[0]:[x.cmd,...args].join(' ')
        return j?send([cmd]):copy(cmd)
      })
    })
  }
  for(const c of ['全部',...new Set(data.map(x=>x.cat))]){
    const b=document.createElement('button')
    b.textContent=c
    b.classList.toggle('active',cat===c)
    b.onclick=()=>{
      cat=c
      root.querySelector('.active').classList.remove('active')
      b.classList.add('active');render()
    }
    root.querySelector('.cats').append(b)
  }
  input.oninput=render;render()
}
lookup('commands',ARK_COMMANDS)
lookup('recipes',ARK_RECIPES)


// RCON 每条命令独立认证，顺序执行，失败即停。
function settings(){
  for(const k of ['host','port','password']) $(k).value=cfg.rcon[k]
  $('settings').showModal()
}
$('server').onclick=settings
$('close').onclick=()=>$('settings').close()
async function configure(){
  const rcon={host:$('host').value.trim(),port:Number($('port').value),password:$('password').value}
  if(!rcon.host||!Number.isInteger(rcon.port)||rcon.port<1||rcon.port>65535)throw Error('请检查主机和端口')
  cfg=await api.setCfg({rcon})
  $('status').textContent=rcon.password?'未测试':'未配置'
}
$('saveServer').onclick=async()=>{await configure();$('settings').close()}
async function run(lines){
  const log=[]
  $('echo').textContent='连接中…'
  try{
    if(!lines)log.push((await api.rconTest()).echo||'认证成功，未返回文本')
    else for(const cmd of lines){
      log.push('> '+cmd)
      log.push(await api.rconExec(cmd)||'服务器未返回文本，效果请在游戏内确认')
    }
    $('status').textContent='连接正常'
  }catch(e){$('status').textContent='连接失败';log.push(e.message)}
  $('echo').textContent=log.join('\n')
}
$('test').onclick=async()=>{
  try{await configure();await run()}catch(e){$('echo').textContent=e.message}
}
async function send(lines){
  if(!cfg.rcon.password){$('echo').textContent='请先配置 RCON 密码';return settings()}
  if(!await ask('确认发往 '+cfg.rcon.host+'？',[],'依赖准星或玩家自身的指令可能无效。\n'+lines.join('\n')))return
  settings();await run(lines)
}

async function refresh(){
  for(const key of ['arkDir','snapRoot'])$(key).value=cfg[key]
  $('snapshots').textContent='正在读取…'
  try{
    const rows=await api.saves.list()
    $('snapshots').innerHTML=rows.map(m=>'<article class="row"><div><b>'+escapeText(m.note)+'</b><small>'+new Date(m.createdAt).toLocaleString()+' · '+m.files.length+' 个文件 · '+(m.totalSize/1048576).toFixed(2)+' MB</small><small>'+escapeText(m.sourceDir)+'</small></div><button>改名</button><button>回档</button><button class="warn">删除</button></article>').join('')||'<p>暂无快照，选择含 .ark 的目录后即可创建。</p>'
    all('#snapshots article').forEach((el,i)=>{
      const m=rows[i], [rename,restore,remove]=el.querySelectorAll('button')
      rename.onclick=async()=>{
        const a=await ask('修改快照备注',[{label:'备注',def:m.note}])
        if(a)await operate(()=>api.saves.rename(m.id,a[0]))
      }
      restore.onclick=async()=>{
        if(await ask('确认覆盖当前存档？',[],m.note+'\n'+m.sourceDir+'\n请确认已执行 SaveWorld 并关闭服务器。工具将先自动备份。'))await operate(()=>api.saves.restore(m.id))
      }
      remove.onclick=async()=>{
        if(await ask('永久删除快照？',[],m.note+'\n'+m.createdAt+'\n此操作无法撤销。'))await operate(()=>api.saves.remove(m.id))
      }
    })
  } catch(e){$('snapshots').textContent=e.message}
}
async function operate(fn){
  all('#saves button').forEach(b=>b.disabled=true)
  $('create').textContent='处理中…'
  try{await fn();notify('操作完成')}
  catch(e){notify(e.message)}
  finally{
    $('create').textContent='存个档'
    all('#saves button').forEach(b=>b.disabled=false)
    await refresh()
  }
}
$('create').onclick=()=>operate(async()=>{await api.saves.create($('note').value);$('note').value=''})
$('refresh').onclick=refresh
$('open').onclick=()=>api.openPath(cfg.snapRoot)
all('[data-pick]').forEach(b=>b.onclick=async()=>{
  const key=b.dataset.pick
  const dir=await api.pickFolder(key==='arkDir'?'选择存档目录':'选择快照目录')
  if(dir){cfg=await api.setCfg({[key]:dir});await refresh()}
})
api.init().then(data=>{
  cfg=data.cfg
  $('version').textContent='生存进化  /  v'+data.version
  $('status').textContent=cfg.rcon.password?'未测试':'未配置'
})

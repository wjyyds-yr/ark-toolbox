const fs = require('node:fs/promises')
const path = require('node:path')
const {randomUUID, createHash} = require('node:crypto')
const {createReadStream} = require('node:fs')
const join = path.join
const allowed = /\.(ark|ark\.bak|arkprofile|arktribe|arktributetribe|bin)$/i
const valid = /^\d{8}_\d{6}_[a-f0-9]{12}$/
function check(ok, msg='快照文件异常，已停止操作') { if (!ok) throw Error(msg) }
async function hash(file) {
  const h = createHash('sha256')
  for await (const part of createReadStream(file)) h.update(part)
  return h.digest('hex')
}
async function directory(dir) {
  check((await fs.lstat(dir)).isDirectory(), '目录无效或为链接')
  return fs.realpath(dir)
}
async function locations({arkDir,snapRoot}) {
  check(arkDir && snapRoot, '请先设置存档和快照目录')
  const src=await directory(arkDir), root=await directory(snapRoot)
  const within=(a,b)=>!path.relative(a,b) || !/^(\.\.(\\|\/|$)|[a-z]:)/i.test(path.relative(a,b))
  check(!within(src,root) && !within(root,src),'存档和快照目录不能相同或相互包含')
  return {src,root}
}
async function scan(dir, prefix='') {
  const files=[]
  for (const e of await fs.readdir(join(dir,prefix),{withFileTypes:true})) {
    const name=join(prefix,e.name)
    check(!e.isSymbolicLink(),'请移除存档内的目录链接后重试')
    if (e.isDirectory()) files.push(...await scan(dir,name))
    else if (e.isFile() && allowed.test(name)) files.push(name)
  }
  return files.sort()
}
async function read(root,id) {
  check(valid.test(id))
  const dir=await directory(join(root,id))
  const meta=join(dir,'meta.json')
  check((await fs.lstat(meta)).isFile())
  const m=JSON.parse(await fs.readFile(meta,'utf8'))
  check(m.id===id && Array.isArray(m.files) && typeof m.createdAt==='string')
  return m
}
async function list({snapRoot}) {
  const rows=[]
  for(const id of await fs.readdir(snapRoot)) if(valid.test(id)) {
    try { rows.push(await read(snapRoot,id)) } catch { /* 跳过损坏的元数据 */ }
  }
  return rows.sort((a,b)=>b.createdAt.localeCompare(a.createdAt))
}
async function write(dir,m) {
  const tmp=join(dir,randomUUID()+'.tmp')
  await fs.writeFile(tmp,JSON.stringify(m,null,2),{flag:'wx'})
  await fs.rename(tmp,join(dir,'meta.json'))
}
async function create(cfg,note) {
  const {src,root}=await locations(cfg)
  const files=await scan(src)
  check(files.some(n=>/\.ark$/i.test(n)),'未找到 .ark 世界存档，请确认目录')
  const now=new Date()
  const id=now.toISOString().slice(0,19).replace(/[-:]/g,'').replace('T','_')+'_'+randomUUID().slice(-12)
  const tmp=join(root,'.partial-'+id)
  await fs.mkdir(tmp)
  const m={id,note:note.trim()||'手动快照',createdAt:now.toISOString(),sourceDir:src,totalSize:0,files,hashes:{}}
  try {
    for (const name of files) {
      const from=join(src,name), to=join(tmp,'files',name)
      await fs.mkdir(path.dirname(to),{recursive:true})
      await fs.copyFile(from,to)
      m.totalSize+=(await fs.stat(to)).size
      m.hashes[name]=await hash(to)
      check(m.hashes[name]===await hash(from),'存档正在变化，请关服后重试')
    }
    await write(tmp,m)
    await fs.rename(tmp,join(root,id))
    return m
  } catch(e) { await fs.rm(tmp,{recursive:true,force:true}); throw e }
}
// 只使用实际扫描出的相对路径，禁止从元数据指定写入位置。
async function restore(cfg,id) {
  const {src,root}=await locations(cfg)
  const m=await read(root,id)
  check(m.sourceDir===src,'该快照来自其他存档目录')
  const saved=await directory(join(root,id,'files'))
  const names=await scan(saved)
  check(names.some(n=>/\.ark$/i.test(n)) && JSON.stringify(names)===JSON.stringify(m.files))
  for(const n of names) check(await hash(join(saved,n))===m.hashes[n],'快照校验失败，未修改存档')
  const backup=await create(cfg,'回档前自动备份')
  // 在同一磁盘暂存，替换失败时按原路径撤销。
  const stage=await fs.mkdtemp(join(src,'.restore-'))
  const moved=[],added=[]
  try {
    for(const n of names) {
      const dst=join(stage,'new',n)
      await fs.mkdir(path.dirname(dst),{recursive:true})
      await fs.copyFile(join(saved,n),dst)
      check(await hash(dst)===m.hashes[n])
    }
    for(const n of backup.files) {
      const dst=join(stage,'old',n)
      await fs.mkdir(path.dirname(dst),{recursive:true})
      await fs.rename(join(src,n),dst)
      moved.push(n)
    }
    for(const n of names) {
      await fs.mkdir(path.dirname(join(src,n)),{recursive:true})
      await fs.rename(join(stage,'new',n),join(src,n))
      added.push(n)
    }
  } catch(e) {
    try {
      for(const n of added) await fs.unlink(join(src,n))
      for(const n of moved) await fs.rename(join(stage,'old',n),join(src,n))
    } catch { throw Error('撤销未完成，请保持关服并使用自动备份 '+backup.id+'。暂存位置 '+stage) }
    await fs.rm(stage,{recursive:true})
    throw e
  }
  await fs.rm(stage,{recursive:true})
  return backup.id
}
async function rename({snapRoot},id,note) {
  const m=await read(snapRoot,id)
  await write(join(snapRoot,id),{...m,note:note.trim()||'手动快照'})
}
async function remove({snapRoot},id) {
  await read(snapRoot,id)
  await fs.rm(join(snapRoot,id),{recursive:true})
}
module.exports={list,create,restore,rename,remove}

// 便携启动器使用 win.icon，内部程序用同一套多尺寸资源。
const fs=require('fs'),path=require('path'),R=require('resedit')
module.exports=async ({appOutDir})=>{
  const file=path.join(appOutDir,'ArkToolbox.exe')
  const exe=R.NtExecutable.from(fs.readFileSync(file),{ignoreCert:true})
  const res=R.NtExecutableResource.from(exe)
  const ico=R.Data.IconFile.from(fs.readFileSync(path.join(__dirname,'assets','ark.ico')))
  R.Resource.IconGroupEntry.replaceIconsForResource(res.entries,1,1033,ico.icons.map(i=>i.data))
  res.outputResource(exe)
  fs.writeFileSync(file,Buffer.from(exe.generate()))
}

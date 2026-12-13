// 开发时从 arkutils/species-images 的解压目录整理离线素材。
const fs=require('fs'),sharp=require('sharp')
global.window={}
require('./renderer/data/animals')
const root='species-images-HEAD/images/',dest='assets/species/'
fs.mkdirSync(dest,{recursive:true})
fs.copyFileSync('species-images-HEAD/LICENSE','assets/species-LICENSE')
async function build(){
  const sizes=[16,24,32,48,64,128,256]
  const icons=await Promise.all(sizes.map(n=>sharp('assets/ark.svg').resize(n).png().toBuffer()))
  const header=Buffer.alloc(6+16*sizes.length)
  header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4)
  let offset=header.length
  icons.forEach((buf,i)=>{
    const pos=6+16*i
    header[pos]=header[pos+1]=sizes[i]%256
    header.writeUInt16LE(1,pos+4);header.writeUInt16LE(32,pos+6)
    header.writeUInt32LE(buf.length,pos+8);header.writeUInt32LE(offset,pos+12);offset+=buf.length
  })
  fs.writeFileSync('assets/ark.ico',Buffer.concat([header,...icons]))
  fs.writeFileSync('assets/ark.png',icons.at(-1))
  const files=fs.readdirSync(root),manifest={}
  for(const a of window.ARK_ANIMALS){
    const key=a.en==='Polar Bear'?'Dire Bear':a.en
    const base=['_ASE','','_ASA'].map(s=>files.find(f=>f.toLowerCase()===(key+s+'_m.png').toLowerCase())).find(Boolean)
    const name=base?.slice(0,-6)||'Scout'
    const type=a.en==='Polar Bear'?'同体型参考':!base?'自绘示意':name.endsWith('_ASA')?'ASA 参考':'物种预览'
    if(!base&&a.en!=='Scout')throw Error(a.en)
    if(base)for(const suffix of ['.png','_m.png'])fs.copyFileSync(root+name+suffix,dest+name+suffix)
    manifest[a.id]={name,type}
  }
  // 侦察机使用独立的多面体设计，底色和区域共享几何。
  const parts=[
  'M18 47L84 69 102 105 62 96 28 82Z M238 47L172 69 154 105 194 96 228 82Z',
  'M18 47L67 19 101 72 81 65 65 42Z M238 47L189 19 155 72 175 65 191 42Z',
  'M26 90L73 109 96 147 53 135Z M230 90L183 109 160 147 203 135Z',
  'M73 89L104 51H152L183 89 151 142H105Z',
  'M101 140L128 155 155 140 141 174H115Z',
  'M98 96L113 71H143L158 96 143 121H113Z']
  for(const mask of [false,true]){
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="192">'+parts.map((p,i)=>'<path stroke="'+(mask?'black':'#273649')+'" stroke-width="3" fill="'+(mask?['red','lime','blue','cyan','yellow','magenta'][i]:['#99adba','#76859a','#899cad','#aab8c4','#657382','#5fe7eb'][i])+'" d="'+p+'"/>').join('')+(mask?'':'<circle cx="128" cy="96" r="15" fill="#162331"/><circle cx="122" cy="90" r="5" fill="white"/>')+'</svg>'
    await sharp(Buffer.from(svg)).png().toFile(dest+'Scout'+(mask?'_m':'')+'.png')
  }
  fs.writeFileSync('renderer/data/models.js','window.ARK_MODELS='+JSON.stringify(manifest,null,1))
  console.log(Object.values(manifest).reduce((counts,a)=>{counts[a.type]=(counts[a.type]||0)+1;return counts},{}))
}
build()

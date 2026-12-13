// 立体模型使用三角形深度缓冲，参考图使用物种蒙版。两种模式共享配色状态。
const viewer=(()=>{
  const el=id=>document.getElementById(id)
  const canvas=el('model'),ctx=canvas.getContext('2d'),size=canvas.height,width=canvas.width
  const buffer=ctx.createImageData(width,size),out=buffer.data
  const z=new Float32Array(width*size),pick=new Int8Array(width*size)
  const turn=2*Math.PI,initial=.61
  let mesh,reference,active,drag,frame,auto=false,flat=false,request=0
  let yaw=initial,pitch=.19,zoom=1,stamp=0
  const hex=h=>h.slice(1).match(/../g).map(c=>parseInt(c,16))
  const sets=[
    ['#528e8a','#407072','#e8a85f','#e9d3a7','#426877','#589f99'],
    ['#577aa0','#496895','#84dbe1','#c5d6df','#455875','#7286b8'],
    ['#945e4c','#704139','#eea24c','#f8d8a1','#764638','#b26c47'],
    ['#758a50','#586a3d','#e5b14a','#d3c99d','#515c46','#84a25c'],
    ['#706296','#5a4a71','#f393ac','#e0c4bb','#4c476a','#8e75ae']
  ]
  function materials(){
    const name=active.en
    let index=mesh.seed%sets.length
    if(/Fire|Ember|Blood|Magmasaur/.test(name))index=2
    if(/Ice|Lightning|Snow/.test(name))index=1
    if(/Poison/.test(name))index=3
    let defaults=sets[index]
    if(mesh.tech)defaults=['#637580','#465263','#45e8fc','#a7b8c4','#364351','#82c8d8']
    if(name==='Polar Bear')defaults=['#e6e4d7','#f5f3e8','#d0dce1','#dedace','#b6c1c8','#eeeeed']
    return [...defaults.map((h,k)=>hex(palette.get(scheme[k])?.hex||h)),[21,23,32],[255,178,40],[247,226,186]]
  }
  // 由正交相机投影。相机绕躯干连续旋转，背面与正面分别参与遮挡测试。
  function render(){
    if(!mesh)return
    if(flat)return drawReference()
    const colors=materials()
    const {faces,vertices,radius}=mesh

    const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch)
    const transformed=vertices.map(([x,y,z])=>{
      const forward=z*cy-x*sy
      return [x*cy+z*sy,y*cp-forward*sp,forward*cp+y*sp]
    })
    let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
    for(const [x,y] of transformed){
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
    }
    const scale=Math.min(width/(r-l),size/(b-t),size/radius*1.25)*.9*zoom
    for(const p of transformed){
      p[0]=width/2+(p[0]-(l+r)/2)*scale
      p[1]=size/2-(p[1]-(t+b)/2)*scale
    }
    z.fill(-Infinity);pick.fill(-1);out.fill(0)
    for(const [a,b,c,mat,nx,ny,nz] of faces){
      const A=transformed[a],B=transformed[b],C=transformed[c]
      const bx=B[0]-A[0],by=B[1]-A[1],dx=C[0]-A[0],dy=C[1]-A[1]
      const det=bx*dy-by*dx
      if(Math.abs(det)<.00001)continue
      const left=Math.max(0,Math.ceil(Math.min(A[0],B[0],C[0]))),right=Math.min(width-1,Math.floor(Math.max(A[0],B[0],C[0])))
      const top=Math.max(0,Math.ceil(Math.min(A[1],B[1],C[1]))),bottom=Math.min(size-1,Math.floor(Math.max(A[1],B[1],C[1])))
      const u=nx*cy+nz*sy,v=ny*cp-(nz*cy-nx*sy)*sp,w=(nz*cy-nx*sy)*cp+ny*sp
      const side=w<0?-1:1
      const diffuse=Math.max(0,side*(-.44*u+.72*v+.54*w))
      const light=.52+.61*diffuse+.1*v*side
      const rim=34*(1-Math.min(1,Math.abs(w)))**3
      const shine=(mesh.tech?99:32)*Math.max(0,side*(-.27*u+.38*v+.885*w))**18
      const rgb=colors[mat]
      const red=rgb[0]*light+shine+rim*.26,green=rgb[1]*light+shine+rim*.85,blue=rgb[2]*light+shine+rim+5
      for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
        const t=((x-A[0])*dy-(y-A[1])*dx)/det,q=((y-A[1])*bx-(x-A[0])*by)/det
        if(t<-.00001||q<-.00001||t+q>1.00001)continue
        const k=y*width+x,depth=A[2]+t*(B[2]-A[2])+q*(C[2]-A[2])
        if(depth<=z[k])continue
        z[k]=depth;pick[k]=mat<6?mat:-1
        const j=4*k
        out[j]=red;out[j+1]=green;out[j+2]=blue;out[j+3]=255
      }
    }
    ctx.putImageData(buffer,0,0)
    el('angle').textContent=Math.round(((yaw-initial)/turn%1+1)*360)%360+'°'
  }
  function drawReference(){
    ctx.clearRect(0,0,width,size)
    if(!reference)return
    const {base,mask,bright}=reference
    const scale=Math.min(size/base.width,size/base.height)*zoom
    const w=base.width*scale,h=base.height*scale
    function read(img){
      ctx.clearRect(0,0,width,size)
      ctx.drawImage(img,(width-w)/2,(size-h)/2,w,h)
      return ctx.getImageData(0,0,width,size).data
    }
    out.set(read(base))
    const data=read(mask),colors=scheme.map(id=>id?hex(palette.get(id).hex):null)
    pick.fill(-1)
    for(let k=0;k<pick.length;k++){
      const p=k*4
      if(!out[p+3])continue
      const r=data[p],g=data[p+1],b=data[p+2]
      const weights=[r-g-b,g-r-b,b-r-g,Math.min(g,b),Math.min(r,g),Math.min(r,b)]
      if(bright)for(let j=0;j<3;j++)out[p+j]=out[p+j]*.82+78
      let max=15
      for(let i=0;i<6;i++){
        if(weights[i]>max){max=weights[i];pick[k]=i}
        if(!colors[i]||weights[i]<=0)continue
        const f=weights[i]*data[p+3]/65025
        for(let j=0;j<3;j++){
          const v=out[p+j]
          out[p+j]+=f*(Math.min(255,Math.max(0,v+colors[i][j]-128))-v)
        }
      }
    }
    ctx.putImageData(buffer,0,0)
  }
  function stop(){
    auto=false;el('spin').textContent='自动旋转'
    cancelAnimationFrame(frame);frame=0
  }
  function schedule(){
    if(frame)return
    frame=requestAnimationFrame(now=>{
      frame=0
      if(auto){
        yaw=(yaw+Math.min(60,now-stamp)*turn/11000)%turn
        stamp=now
      }
      render()
      if(auto)schedule()
    })
  }
  function reset(){stop();yaw=initial;pitch=.19;zoom=1;render()}
  function orbit(angle,tilt=.19){yaw=(angle%360)*turn/360;pitch=tilt;render()}
  async function image(name){
    const img=new Image()
    img.src='../assets/species/'+encodeURIComponent(name)+'.png'
    await img.decode()
    return img
  }
  function controls(){
    el('spin').disabled=flat||!mesh
    el('toggleView').disabled=!mesh
    el('toggleView').textContent=flat?'返回 3D':'染色参考图'
    el('angle').hidden=flat||!mesh
    el('modelStatus').textContent=!mesh?'自定义名称暂无模型':flat?ARK_MODELS[active.id].type+' · 按蒙版染色':'3D 示意 · 拖动旋转 / 滚轮缩放'
    canvas.style.cursor=flat?'crosshair':'grab'
  }
  async function load(a){
    const ticket=++request,info=ARK_MODELS[a?.id]
    stop();drag=null;active=a;reference=null
    mesh=info?creatureGeometry(a):null
    canvas.hidden=!mesh;canvas.dataset.name=info?.name||''
    controls();reset()
    if(!info)return
    try{
      const [base,mask]=await Promise.all([image(info.name),image(info.name+'_m')])
      if(ticket!==request)return
      reference={base,mask,bright:info.type==='同体型参考'}
      if(flat)render()
    }catch(e){
      if(ticket===request){flat=false;controls();render();el('modelStatus').textContent='参考图加载失败'}
      console.error(a.cn,e)
    }
  }
  canvas.onpointerdown=e=>{
    stop();canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false}
  }
  canvas.onpointermove=e=>{
    if(!drag||flat)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<3)return
    drag.moved=true
    yaw=(drag.yaw+dx*turn/420)%turn
    pitch=(drag.pitch+dy*turn/520)%turn
    schedule()
  }
  canvas.onpointerup=e=>{
    if(mesh&&drag&&!drag.moved){
      const rect=canvas.getBoundingClientRect()
      const ratio=Math.min(rect.width/width,rect.height/size)
      const x=Math.floor((e.clientX-rect.left-rect.width/2)/ratio+width/2),y=Math.floor((e.clientY-rect.top-rect.height/2)/ratio+size/2)
      if(x<0||x>=width||y<0||y>=size){drag=null;return}
      const region=pick[y*width+x]
      if(region>=0)select(region)
    }
    drag=null
  }
  canvas.onpointercancel=()=>drag=null
  canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.6,Math.min(2.6,zoom*Math.exp(-e.deltaY*.001)));schedule()}
  el('spin').onclick=()=>{
    if(auto)return stop()
    auto=true;stamp=performance.now();el('spin').textContent='暂停旋转';schedule()
  }
  el('toggleView').onclick=()=>{flat=!flat;controls();reset()}
  el('resetView').onclick=reset
  document.querySelector('nav').addEventListener('click',stop)
  return {load,color:render,orbit}
})()


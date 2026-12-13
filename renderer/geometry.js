// 坐标以躯干中心为原点，头朝 -X，Y 向上，Z 横向。每个部件都有独立的截面和封口。
function creatureGeometry(animal){
  const en=animal.en,base=en.replace(/^(Tek |Aberrant |X-|R-)/,'')
  const i=ARK_ANIMALS.findIndex(a=>a.en===base)
  const is=(...ids)=>ids.includes(i)
  const points=[],faces=[],pi=Math.PI
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
  const norm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)}
  const sub=(a,b)=>a.slice(0,3).map((x,k)=>x-b[k])
  const sides=[-1,1]
  const tech=en.startsWith('Tek ')||is(27,127,128,129,139)
  function face(a,b,c,m){
    const normal=norm(cross(sub(points[b],points[a]),sub(points[c],points[a])))
    faces.push([a,b,c,m,...normal])
  }
  // 沿骨架构建渐变的椭圆截面。截面参数为 x,y,z,半径,横向半径,可选分区。
  function tube(m,path,n=tech?8:12,pattern=false){
    const start=points.length
    let axis
    for(let k=0;k<path.length;k++){
      const [x,y,z,r,s=r]=path[k]
      const direction=norm(sub(path[Math.min(k+1,path.length-1)],path[Math.max(k-1,0)]))
      if(!axis)axis=Math.abs(direction[2])>.9?[1,0,0]:[0,0,1]
      const up=norm(cross(axis,direction))
      axis=norm(cross(direction,up))
      for(let j=0;j<n;j++){
        const angle=2*pi*j/n
        points.push([x,y,z].map((v,l)=>v+up[l]*r*Math.cos(angle)+axis[l]*s*Math.sin(angle)))
      }
      if(!k)continue
      for(let j=0;j<n;j++){
        const a=start+(k-1)*n+j,b=start+(k-1)*n+(j+1)%n
        const t=Math.cos((j+.5)*2*pi/n)
        const mat=pattern&&t<-.67?3:pattern&&t>.82?2:path[k][5]??m
        face(a,b,b+n,mat);face(a,b+n,a+n,mat)
      }
    }
    const last=start+(path.length-1)*n
    for(let j=1;j<n-1;j++){face(start,start+j+1,start+j,m);face(last,last+j,last+j+1,m)}
  }
  function oval(m,x,y,z,w,h,d,n=10){
    const rings=[]
    for(let k=0;k<=6;k++){
      const a=(k/6-.5)*pi
      rings.push([x+w*Math.sin(a),y,z,Math.max(.001,h*Math.cos(a)),Math.max(.001,d*Math.cos(a))])
    }
    tube(m,rings,n)
  }
  const spike=(m,a,b,r,end=.009)=>tube(m,[[...a,r],[...b,end]],7)
  function blade(m,a,b,c,thick=.04){
    const p=points.length
    const center=a.map((v,k)=>(v+b[k]+c[k])/3)
    const normal=norm(cross(sub(b,a),sub(c,a)))
    points.push(a,b,c,...sides.map(s=>center.map((x,k)=>x+s*normal[k]*thick)))
    for(let j=0;j<3;j++)for(const s of [3,4])face(p+j,p+(j+1)%3,p+s,m)
  }
  const eyes=(x,y,z,r=.068)=>{
    for(const s of sides){
      oval(6,x,y,z*s,r*1.35,r,r*.68,8)
      oval(7,x-.012,y,z*s+s*r*.48,r*.68,r*.72,r*.34,8)
      oval(6,x-.02,y,z*s+s*r*.8,r*.2,r*.55,r*.09,6)
    }
  }
  const body=(w,h,d)=>tube(0,[-1,-.9,-.65,-.3,0,.4,.7,.92,1].map(t=>{
    const f=Math.sqrt(1.01-t*t)
    return [t*w,0,0,h*f,d*f]
  }),16,true)
  function tail(length,r,lift=0,start=.65){
    tube(5,[[start,0,0,r],[start+length*.22,.02,0,r*.79],[start+length*.53,-.1,.08,r*.45],[start+length*.83,lift*.5-.12,.23,r*.18],[start+length,lift,.47,.018]],10,true)
  }
  function legs(x,hip,z,len,r,hind=true,clawed=false){
    for(const s of sides){
      const offset=s*(hind?.11:-.11),d=s*z,foot=x+offset,ground=hip-len
      const knee=x+(hind?-.24:.15)*len
      const ankle=x+(hind?.11:-.03)*len+offset
      tube(4,[[x,hip+.12,d*.81,r*.85],[x,hip-.1,d,r],[knee,hip-len*.43,d*1.09,r*.62],[ankle,hip-len*.74,d,r*.36],[foot,ground+.09,d,r*.29]],9)
      oval(4,foot-.06,ground+.084,d,r*.62,.09,r*.43)
      if(clawed)for(const j of [-1,0,1])spike(8,[foot-.07,ground+.1,d+j*.044],[foot-.35+Math.abs(j)*.06,ground+.025,d+j*.115],.058)
    }
  }
  function wings(x,y,reach,feathers=false){
    for(const s of sides){
      const root=[x,y,.2*s],elbow=[x+.32,y+.4,s*reach*.32],wrist=[x-.28,y+.74,s*reach*.61],tip=[x+.64,y+.98,s*reach]
      tube(1,[[...root,.18],[...elbow,.115],[...wrist,.085],[...tip,.012]],8)
      const back=[x+1.12,y-.08,s*.21]
      blade(0,root,elbow,back)
      blade(0,elbow,wrist,back)
      let prev=back
      for(let j=0;j<8;j++){
        const t=(j+1)/8
        const end=[x+1.12+.45*Math.sin(t*pi)-.48*t,y-.08+1.06*t*t,s*(.21+(reach-.21)*t)]
        blade(j%3===1?2:0,wrist,prev,end,.055)
        if(feathers){
          tube(j%3===1?5:2,[[x+.35,y+.55*t,s*(.36+reach*.53*t),.11,.14],[end[0],end[1],end[2],.07,.18],[end[0]+.45-t*.23,end[1]-.1,end[2]+s*.18,.012]],7)
        }else spike(1,wrist,end,.038)
        prev=end
      }
      if(!feathers)spike(8,wrist,[x-.47,y+1,s*reach*.64],.06)
    }
  }
  function crest(x,y,w,n,h){
    for(let j=0;j<n;j++){
      const u=j/(n-1),a=x+u*w
      spike(2,[a,y-.16,0],[a+.22,y+h*(.28+.72*Math.sin(pi*u)),0],w/n*.58)
    }
  }
  function jaws(x,y,w,h,d,teeth=true){
    tube(1,[[x-w,y-.105,0,h*.32,d*.5],[x-w*.88,y-.04,0,h*.55,d*.7],[x-w*.46,y+.055,0,h*.74,d*.86],[x-w*.18,y+.095,0,h,d],[x+.1,y,0,h*.65,d*.68]],12)
    oval(6,x-w*.55,y-h*.52-.085,0,w*.46,h*.19,d*.7)
    tube(3,[[x-w*.94,y-h*.62-.12,0,h*.13,d*.42],[x-w*.67,y-h*.67-.1,0,h*.22,d*.68],[x,y-h*.46-.02,0,h*.37,d*.86]],10)
    eyes(x-w*.31,y+h*.43,d*.94,h*.2)
    for(const s of sides){
      spike(2,[x-w*.46,y+h*.67,s*d*.8],[x-.02,y+h*.99,s*d*1.19],h*.22)
      oval(6,x-w*.88,y-.008,s*d*.68,.03,.021,.02,6)
      if(teeth)for(let j=0;j<7;j++){
        const a=x-w*(.88-j*.088),b=y-h*.39-.07+j*.01,c=s*d*(.53+j*.045)
        spike(8,[a,b,c],[a-.01,b-.08-j%2*.05,c],.032)
      }
    }
  }
  function faceOfMammal(x,y,r,snout,ears=true){
    oval(1,x,y,0,r*1.06,r,r*.9)
    oval(3,x-snout*.65,y-.11,0,snout*.57,r*.51,r*.68)
    oval(6,x-snout*1.14,y-.06,0,r*.23,r*.22,r*.44)
    eyes(x-r*.52,y+.04,r*.73,r*.19)
    if(ears)for(const s of sides)spike(1,[x+.04,y+r*.6,s*r*.47],[x+.12,y+r*1.45,s*r*.91],r*.36)
  }
  const dragon=(i>=20&&i<=30)
  const bird=is(8,9,10,12,31,32,33,34,35,36,37,39,40,41,42,154)
  const theropod=is(0,1,2,3,4,5,6,7,16,44,45,46,56,57,58,59,60,77,79,83,86,126,140,145,146)
  const marine=i>=95&&i<=109||is(135,136)
  const insect=is(38,43,116,132,147,148,149,150,151,153)
  const longneck=is(69,70,71,80)
  const upright=is(18,19,55,124,129,130,134,143)
  const reptile=is(13,15,62,63,64,66,94,123,131)
  if(theropod){
    const small=is(6,16,56,57,58,59,60,86,145,146)
    const herb=is(4,60,77,79,83,86,140,145,146)
    const h=is(140)?.65:small?.35:.53
    body(is(140)?.68:1.04,h,h*.86)
    if(!is(140))tail(is(1,3,6,16,46,58)?2.36:1.91,h*.82,small?.44:.06)
    const y=is(4,60,86,140,145)?1.09:is(3,46)?.28:.59
    const x=is(140)?-.66:small?-1.35:-1.48
    const r=small?.2:is(140)?.22:.34
    tube(0,[[-.6,.08,0,h*.8],[x*.77,y*.55,0,r*1.1],[x,y,0,r*.82]],10)
    if(herb){
      oval(1,x,y,0,.31,.28,.25)
      eyes(x-.1,y+.055,.222)
      spike(8,[x-.18,y-.03,0],[x-(is(140,60)?.66:.56),y-.16,0],.17,.045)
      if(is(77))spike(2,[x+.08,y+.12,0],[x+.72,y+.55,0],.14)
      if(is(83,145))oval(2,x,y+.22,0,.23,.2,.19)
    }else jaws(x,y,is(3,46)?1.22:small?.57:is(1,2)?1.09:.92,r,r*.94)
    legs(.29,.03,h*.69,small?1.16:is(140)?.89:1.47,h*.73,true,true)
    for(const s of sides){
      if(is(60,140,86)){oval(5,-.2,.04,s*h*.86,.49,.23,.116);continue}
      const arm=is(4,6,16,46,59,79)?.67:is(44)?.14:.34
      tube(4,[[-.68,0,s*h*.62,.13],[-.62,-arm*.8,s*h,.077],[-.98,-arm,s*h,.054]],8)
      for(const j of [-1,1])spike(8,[-.98,-arm,s*h],[-1.1,-arm-(is(4)?.49:.14),s*h+j*.064],.044)
      if(is(44,7))spike(8,[x-.24,y+.29,s*.18],[x-.19,y+(is(44)?.61:.45),s*.39],.107)
      if(is(57))oval(2,x+.09,y,s*.22,.09,.41,.34)
      if(is(16,59,140,60))oval(2,-.3,-.05,s*h*.87,.48,.21,.082)
    }
    if(is(3))for(let j=0;j<10;j++){
      const t=j/9,a=-.91+t*2.2
      blade(2,[a,.23,0],[a+.32,.19,0],[a+.29,.49+.79*Math.sin(t*pi),0],.115)
    }
    if(is(2,5,16,126,7,6))crest(-.94,.42,1.69,11,is(126)?.69:is(5)?.44:.22)
  }else if(dragon||bird){
    const bat=is(35,37,154)
    const ptero=is(9,10,31,32,40)
    const reach=dragon?3.27:is(10,8)?2.89:2.28
    body(dragon?1.05:.82,.38,.35)
    wings(-.42,.09,reach,!dragon&&!bat&&!ptero)
    if(dragon){
      tail(2.4,.36,.65)
      tube(0,[[-.56,0,0,.35],[-1.12,.19,0,.27],[-1.48,.62,0,.2],[-1.77,.78,0,.21]])
      jaws(-1.76,.81,.79,.25,.245)
      for(const s of sides){
        spike(2,[-1.87,.95,s*.14],[-1.22,1.34,s*.37],.12)
        spike(2,[-1.81,.8,s*.18],[-1.38,.92,s*.42],.09)
        tube(4,[[.35,0,s*.21,.18],[.55,-.39,s*.37,.117],[1.09,-.56,s*.47,.043]],8)
        for(const j of [-1,0,1])spike(8,[1,-.54,s*.46],[1.26,-.65,s*.46+j*.1],.04)
      }
      crest(-1.02,.3,2.05,13,is(21,23,27)?.44:.27)
      if(is(24,25,26,23))for(let j=0;j<6;j++)spike(2,[-1.56+j*.16,.52,0],[-1.21+j*.17,1.34-j*.09,0],.105)
    }else{
      const x=is(10)?-1.57:-.94
      spike(0,[-.41,0,0],[x,.32,0],.35,.208)
      oval(1,x,.33,0,.32,.32,.29)
      if(!bat)spike(8,[x-.18,.31,0],[x-(ptero?1.17:is(33,41)?.89:.51),.17,0],.154,.023)
      if(ptero)spike(2,[x,.51,0],[x+.63,is(31)?.99:.75,0],.172)
      eyes(x-.15,.396,.24,is(12)?.125:.073)
      for(const s of sides){
        if(bat||is(12))spike(1,[x,.54,s*.14],[x+.14,.87,s*.27],.106)
        spike(4,[.21,-.15,s*.18],[.6,-.55,s*.27],.107,.053)
        for(let j=-1;j<=1;j++)spike(8,[.6,-.54,s*.27],[.47,-.7,s*.27+j*.072],.032)
      }
      if(!bat)for(let j=-3;j<=3;j++)spike(5,[.41,0,j*.048],[is(34,39)?2.1:1.36,.11,j*.149],.135,.052)
    }
  }
  else if(is(65,104,117,148)){
    const path=[]
    for(let j=0;j<=26;j++){
      const t=j/26,x=t*4-2,y=j<7?1.16*(1-j/7)**2:0,z=Math.sin(t*9)*.63
      path.push([x,y,z,.21*(1-.83*t*t),undefined,j>21?5:j%4===1?2:j%4===2?4:j%4===3?3:0])
      if(is(148)&&j<24)for(const s of sides)spike(4,[x,y,z],[x+.12,y-.22,z+s*.41],.05)
    }
    tube(0,path,12)
    jaws(-2,1.17,.54,.19,.23)
    if(is(117))for(const s of sides)spike(2,[-2,1.21,s*.1],[-1.51,1.67,s*.32],.126)
  }else if(marine){
    if(is(96)){
      oval(0,0,.6,0,.57,1.03,.57)
      oval(1,0,-.22,0,.45,.43,.45)
      eyes(-.27,-.22,.33,.11)
      for(let j=0;j<10;j++){
        const a=j*pi/5
        tube(j%2?4:5,[.23,.51,.85,1.14].map((r,k)=>[r*Math.cos(a+k*.3),-.32-k*.47+.17*Math.sin(j+k),r*Math.sin(a+k*.3),.144-k*.042]),8)
      }
    }else{
      const whale=is(98,135,136),plesio=is(97,105),ray=is(103)
      const length=ray?.96:is(102,109)?.89:1.48
      const h=ray?.18:is(102,109,135)?.75:.49
      body(length,h,ray?.74:h*.89)
      if(plesio){
        tube(1,[[-.92,0,0,.37],[-1.64,.19,0,.22],[-2.17,.75,0,.16],[-2.59,1,0,.14]])
        jaws(-2.58,1,.52,.17,.19)
      }else if(is(95,99,101,136))jaws(-1.04,.026,is(95)?.99:.72,.31,.34)
      else eyes(-length*.73,.064,(ray?.52:h*.6),is(102)?.128:.066)
      if(!plesio&&!is(95,99,101,136))oval(1,-length*.85,-h*.2,0,length*.21,h*.48,ray?.46:h*.55)
      tail(ray?2.22:1.42,ray?.103:.29,.13,length*.71)
      const tx=length*.71+1.42
      for(const s of sides){
        if(!ray)blade(5,[tx-.57,.02,.24],[tx+.23,whale?.03:s*.69,.46+(whale?s*.87:0)],[tx-.13,.1,.41],.09)
        blade(4,[-.61,.05,s*.18],[.47,-.09,s*.19],[.36,ray?.23:-.42,s*(ray?2.25:1.14)],.084)
        if(plesio||is(95,100))spike(4,[.7,0,s*.24],[1.19,-.34,s*.89],.18,.035)
      }
      if(!ray&&!plesio&&!is(98,135))blade(2,[-.23,h*.8,0],[.54,h*.65,0],[.25,h+.55,0],.076)
      if(is(102))tube(2,[[-.26,.6,0,.045],[-.38,1.21,0,.042],[-.94,1.15,0,.034],[-1.17,.84,0,.12]])
      if(is(135,136))crest(-.73,h*.82,1.74,9,.38)
    }
  }else if(insect){
    const crab=is(116),flying=is(38,43,153)
    body(crab?.77:.88,.44,crab?.82:.45)
    oval(1,-.8,.08,0,.37,.34,.44)
    eyes(-.985,.16,.36,.124)
    for(const s of sides){
      const num=is(150,132,116,149)?4:3
      for(let j=0;j<num;j++){
        const x=j*.37-.57,v=(j-(num-1)/2)*.39,span=is(132)?2.15:crab?1.68:1.01
        tube(j===0?5:4,[[x,0,s*.28,.116],[x+v,.38,s*span*.77,.075],[x+v*1.73,-.62,s*span,.022]],7)
      }
      spike(1,[-.86,.26,s*.13],[-1.36,.85,s*.39],.038)
      if(crab||is(147,149)){
        spike(4,[-.48,0,s*.31],[-1.5,.24,s*.93],.19,.12)
        for(const t of sides)spike(2,[-1.42,.21,s*.93],[-2,.29+t*.22,s*.93],.15)
      }
    }
    if(flying)wings(-.32,.05,1.83)
    if(is(149))tube(5,[[.54,0,0,.21],[1.28,.37,0,.17],[1.37,1.06,0,.136],[.89,1.48,0,.108],[.51,1.2,0,.023]])
    if(is(38,153))tail(1.26,.34,.19)
    if(is(151))spike(2,[-.88,.23,0],[-1.42,.82,0],.135)
  }else if(is(128)){
    oval(0,0,0,0,.51,.46,.46)
    oval(1,-.41,.03,0,.16,.33,.33)
    oval(7,-.53,.03,0,.14,.22,.22)
    for(const s of sides)for(const t of sides){
      spike(s===1?4:3,[0,0,0],[.27,t*.64,s*.92],.153,.085)
      oval(t===1?2:5,.31,t*.64,s*.94,.46,.1,.19)
    }
  }else if(upright){
    body(.56,.89,.63)
    oval(1,-.24,.85,0,.38,.46,.44)
    eyes(-.52,.93,.23,.07)
    legs(.1,-.41,.49,1.07,.32,true,!tech)
    for(const s of sides){
      oval(2,0,.4,s*.62,.45,.42,.39)
      tube(4,[[0,.43,s*.62,.32],[-.18,-.18,s*.98,.23],[-.58,-.87,s*1.06,.21]],8)
      oval(5,-.6,-.94,s*1.05,.22,.31,.24)
      if(is(124,130))for(let j=0;j<4;j++)spike(5,[.16,.66-j*.3,s*.42],[.79,1.19-j*.32,s*.65],.209)
    }
    if(is(55,143))tail(1.76,.155,.68,.35)
  }else if(is(152)){
    oval(0,0,-.32,0,1.24,.25,.41)
    oval(2,.18,.28,0,.75,.81,.54)
    oval(3,-.14,-.42,0,1.25,.143,.444)
    for(const s of sides){
      const path=[]
      for(let k=0;k<23;k++){
        const a=k*.41,r=.06+k*.026
        path.push([.18+r*Math.sin(a),.28+r*Math.cos(a),s*(.54-r*.35),.044])
      }
      tube(5,path,6)
      spike(4,[-.92,-.24,s*.18],[-1.21,.35,s*.31],.058,.027)
      oval(6,-1.21,.35,s*.31,.067,.067,.067)
    }
  }else if(is(112,113)){
    oval(0,0,0,0,.51,.77,.44)
    oval(3,-.28,-.06,0,.31,.63,.38)
    oval(1,-.28,.77,0,.33,.36,.34)
    oval(2,-.27,.99,0,.29,.18,.29)
    spike(5,[.32,-.33,0],[.82,-.63,0],.19)
    eyes(-.45,.79,.27)
    spike(8,[-.47,.75,0],[-1,.62,0],.111)
    for(const s of sides){
      spike(4,[0,.33,s*.35],[.24,-.57,s*.77],.167)
      oval(8,-.14,-.76,s*.23,.28,.083,.14)
    }
  }else{
    const horn=is(67,82),turtle=is(84,133),cat=is(11,14,17,49,118),frog=is(110,111,120,138)
    const stout=is(50,51,52,53,72,73,75,76,84,89,92,119,125,131,133)
    const h=frog?.36:stout?.68:reptile?.36:.51
    const len=reptile||frog||turtle?.69:is(85,90,78,139)?1.49:stout?1.13:1.02
    const w=frog?.68:longneck?1.29:is(125)?1.46:1.01
    body(w,h,h*.94)
    if(!is(75,76,84,89,92,110,120,125,133,138))tail(longneck?2.85:reptile||is(114,115)?2.29:cat||is(47,48,87,142,144)?1.48:.84,longneck?.41:reptile?.32:cat?.124:.19,is(114,115)?1.21:cat?.34:-.34,w*.67)
    legs(w*.54,0,h*.82,len,h*.51,true,cat||reptile)
    legs(-w*.59,0,h*.8,len,h*.45,false,cat||reptile)
    const x=longneck?-2.58:frog?-.61:is(85,90,78,139)?-1.48:-1.14
    const y=longneck?(is(70)?.95:1.98):is(85,90,78,139)?.94:reptile||turtle||frog?.07:.29
    const r=longneck?.21:frog?.28:horn||is(75,76)?.47:stout?.394:.318
    tube(0,[[-w*.56,.04,0,h*.79],[(x-w*.56)/2,y*.36,0,r*1.05],[x,y,0,r*.8]],10)
    if(reptile||is(114,115))jaws(x,y,is(63,64)?1.09:.61,r*.8,r)
    else if(frog||turtle){
      oval(1,x,y,0,.39,.22,is(111)?.74:.36)
      eyes(x-.18,y+.15,.26,.107)
    }else faceOfMammal(x,y,r,cat?.29:is(85,90,47,48)?.53:r*1.18,!horn&&!longneck&&!is(68,72,73,75,81,91,125))
    if(is(50,51))for(const s of sides)oval(1,x+.07,y+r*.91,s*.26,.129,.138,.12)
    if(is(75,76,89,92,125))spike(5,[w*.83,.15,0],[w+.2,-.59,.085],.102,.043)
    if(frog)for(const s of sides)oval(5,-.09,.2,s*.25,.25,.12,.09)
    if(is(11))wings(-.59,.18,2.54,true)
    if(is(13,15,14))for(const s of sides)blade(2,[-.6,.21,s*.26],[.81,.21,s*.34],[.74,1.11,s*1.08],.107)
    if(is(14,48,66,93,114,115,131,94))crest(-.92,h*.82,1.86,10,is(66)?.86:.43)
    if(turtle||is(72,73,131)){
      oval(2,0,.28,0,1.09,.58,.69)
      for(let k=-2;k<=2;k++)for(const j of [-1,0,1]){
        const a=k*.335,b=j*.41,level=.79-.3*a*a-.146*j*j
        if(turtle)oval(5,a,level,b,.216,.103,.215,6)
        else spike(5,[a,level-.14,b],[a+.13,level+.24,b*1.49],.159)
      }
      if(!turtle)oval(2,1.54,-.29,.47,.31,.21,.32)
    }
    if(is(68,81))for(let k=0;k<10;k++){
      const u=k/9,a=-.81+u*2.18,level=.34-.62*Math.pow(Math.abs(a)/1.37,3)
      const s=k%2?1:-1
      blade(2,[a-.19,level-.09,s*.06],[a+.17,level-.09,s*.06],[a+.14,level+.24+.53*Math.sin(pi*u),s*(is(81)?.47:.18)],.09)
    }
    if(horn){
      oval(2,x+.17,y+.29,0,.152,.65,.68)
      for(const s of sides)spike(8,[x-.16,y+.26,s*.24],[x-(is(67)?.88:.43),y+.79,s*.46],.118)
      spike(8,[x-.48,y,0],[x-.67,y+.34,0],.102)
    }
    if(is(76))spike(8,[x-.42,y+.06,0],[x-.73,y+.79,0],.155)
    if(is(75)){
      tube(1,[[x-.32,y,0,.23],[x-.62,y-.4,0,.145],[x-.64,y-1.04,0,.105],[x-1.03,y-1.11,0,.075]])
      for(const s of sides){
        oval(1,x+.18,y,s*.43,.22,.43,.25)
        tube(8,[[x-.27,y-.24,s*.236,.095],[x-.91,y-.46,s*.43,.076],[x-1.23,y-.07,s*.49,.012]])
      }
    }
    for(const s of sides){
      if(is(49,17,118))spike(8,[x-.27,y-.115,s*.139],[x-.36,y-.43,s*.16],.058)
      if(is(85,122,89)){
        spike(8,[x,y+.18,s*.14],[x+.26,y+.84,s*.56],.085)
        if(is(85))for(let k=0;k<3;k++)spike(8,[x+.08*k,y+.24+k*.176,s*(.18+k*.12)],[x-.26,y+.57+k*.17,s*(.31+k*.13)],.044)
      }
      if(is(144,87))oval(1,x+.07,y+.37,s*.18,.09,.31,.093)
      if(is(137))blade(5,[-.73,0,s*.31],[.74,0,s*.31],[0,.02,s*.99],.077)
    }
  }
  // 变种保留物种骨架，通过体态比例、表面颜色和局部装甲区分。
  // 几何分区是近似示意。无对应部位时，用躯干上的条带表示剩余色区。
  const used=new Set(faces.map(f=>f[3]))
  const missing=[...animal.regions].map(Number).filter(k=>!used.has(k))
  if(missing.length){
    const belt=faces.filter(f=>f[3]===0)
    belt.sort((a,b)=>points[a[0]][0]-points[b[0]][0])
    belt.forEach((f,k)=>{const j=Math.floor(k*(missing.length+2)/belt.length)-1;if(missing[j]!=null)f[3]=missing[j]})
  }
  const seed=[...en].reduce((v,c)=>(v*31+c.charCodeAt(0))>>>0,1)
  const factor=1+(seed%19-9)*.012
  const low=[Infinity,Infinity,Infinity],high=low.map(v=>-v)
  for(const p of points){
    p[1]*=factor;p[2]*=1+(seed%13-6)*.013
    p.forEach((v,k)=>{low[k]=Math.min(low[k],v);high[k]=Math.max(high[k],v)})
  }
  const center=low.map((v,k)=>(v+high[k])/2)
  const vertices=points.map(p=>sub(p,center))
  const radius=Math.max(...vertices.map(p=>Math.hypot(...p)))
  return {vertices,faces,radius,seed,tech}
}

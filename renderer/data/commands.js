// 竖线分隔类别、说明和参数，生成统一的指令对象。
window.ARK_COMMANDS=[]
let category
for(const line of `
#玩家管理
God|无敌模式|切换自身无敌状态
Fly|飞行|进入飞行模式
Walk|步行|退出飞行或穿墙
Ghost|穿墙|切换为幽灵移动
Slomo|游戏速度|1 为正常速度|倍率=1
Suicide|自杀|角色立即死亡
GiveExpToPlayer|给予经验|指定游戏内玩家编号|玩家ID 经验=1000 来自部落=0 禁止分享=0
GiveEngrams|解锁印痕|解锁全部印痕
UnlockEngram|指定印痕|输入完整蓝图路径|蓝图路径
SetMyTargetSleeping|目标睡眠|瞄准目标，0 为唤醒|睡眠=1
ListPlayers|在线玩家|列出当前在线玩家
#恐龙与驯服
ForceTame|强制驯服|瞄准野生生物
DoTame|正常驯服|瞄准可驯服的生物
SetTargetDinoColor|给目标染色|瞄准恐龙，选择区域和颜色|染色区=0 颜色ID=34
SetImprintQuality|留痕品质|瞄准幼崽，1 为满留痕|品质=1
SetBabyAge|成长进度|瞄准幼崽，1 为成年|年龄=1
DinoCountMultiplier|恐龙数量倍率|服务器配置项，修改后重启|倍率=1
DestroyWildDinos|清空野生生物|全地图重新刷新野生生物
GetEgg|获取蛋|瞄准生物|变异次数=0
ClearCryoSickness|解除冷冻症|瞄准冷冻症生物
#物品资源
GiveItemNum|按编号获取物品|品质 0 为基础，末位 1 为蓝图|物品ID 数量=1 品质=0 蓝图=0
GiveResources|获得资源|给予常用资源
GiveItemToAll|全服发放|向所有玩家发放指定物品|蓝图路径 数量=1 品质=0 蓝图=0
GiveItem|蓝图获取物品|按完整路径获取物品|蓝图路径 数量=1 品质=0 蓝图=0
#世界环境
SetTimeOfDay|设置时间|24 小时制|时间=12:00:00
CE StartDay|开始白昼|地图事件，支持情况待核对
CE StopDay|结束白昼|地图事件，支持情况待核对
CE StartNight|开始夜晚|地图事件，支持情况待核对
CE StopNight|结束夜晚|地图事件，支持情况待核对
CE StartRain|开始下雨|天气事件，取决于地图
CE StopRain|停止下雨|天气事件，取决于地图
CE StartFog|开始起雾|天气事件，取决于地图
CE StopFog|停止起雾|天气事件，取决于地图
SetDifficulty|难度设置|版本支持待核对|难度=5
SaveWorld|保存世界|立即将世界写入磁盘
DestroyTamedDino|移除驯服生物|危险操作，语法待核对
#传送
SetPlayerPos|传送到世界坐标|输入三轴坐标|X Y Z
TeleportToCoords|坐标传送|版本支持待核对|X Y Z
TPCoords|经纬度传送|按纬度、经度和高度传送|纬度 经度 高度=1000
TeleportToMe|传送玩家到身边|使用游戏内玩家编号|玩家ID
#建筑与服务器
Broadcast|全服公告|发送服务器广播|文本
KickPlayer|踢出玩家|使用 Steam ID|SteamID
BanPlayer|封禁玩家|使用 Steam ID|SteamID
SaveWorld|保存世界|关服前执行
ShowMyAdminManager|管理面板|打开游戏内管理员菜单
GiveToMe|取得所有权|瞄准建筑或生物
`.trim().split('\n')){
  if(line.startsWith('#')){category=line.slice(1);continue}
  const [cmd,name,desc,fields='']=line.split('|')
  const params=fields?fields.split(' ').map(s=>{
    const [key,def='']=s.split('=')
    return {key,label:key,def}
  }):[]
  const syntax=cmd+params.map(p=>' <'+p.label+'>').join('')
  window.ARK_COMMANDS.push({cat:category,name,cmd,syntax,desc,params})
}
for(const [name,key] of Object.entries({木头:'Wood',石头:'Stone',茅草:'Thatch',纤维:'Fibers',兽皮:'Hide',金属:'Metal',金属锭:'MetalIngot',燧石:'Flint',水晶:'Crystal',黑曜石:'Obsidian'})){
  const item='PrimalItemResource_'+key
  const cmd='"Blueprint\'/Game/PrimalEarth/CoreBlueprints/Resources/'+item+'.'+item+'\'"'
  window.ARK_COMMANDS.push({name,cmd,syntax:cmd,cat:'物品资源',desc:'BlueprintPath · 蓝图路径',params:[],path:true})
}

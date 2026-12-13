// 数量省略时为 1，问号标记未核实的条目。
const stations={锅:'烹饪锅 / 工业大锅',火:'篝火 / 工业烤箱',箱:'风干箱',研:'研磨器',桶:'啤酒桶',手:'物品栏'}
window.ARK_RECIPES=`
料理 火 熟肉|Cooked Meat|生肉
料理 火 熟大腿肉|Cooked Prime Meat|生大腿肉
料理 火 熟鱼肉|Cooked Fish Meat|生鱼肉
料理 火 熟优质鱼肉|Cooked Prime Fish Meat|生优质鱼肉
料理 火 烤羊排|Cooked Lamb Chop|生羊肉
料理 火 烤肉串|Skewer?|具体品种待核对
肉干 箱 熟肉干|Cooked Meat Jerky|熟肉 石油 引火粉3
肉干 箱 优质熟肉干|Prime Meat Jerky|熟大腿肉 石油 引火粉3
料理 锅 甜蔬菜蛋糕|Sweet Vegetable Cake|蜂蜜2 树液4 胡萝卜2 玉米2 土豆2 兴奋剂4 纤维25 水
汤 锅 拉撒路杂烩|Lazarus Chowder|熟肉9 土豆5 玉米5 紫果10 麻醉药2 水
汤 锅 耐力炖菜|Enduro Stew|熟肉9 胡萝卜5 土豆5 紫果10 兴奋剂2 水
料理 锅 聚焦辣椒|Focal Chili|熟肉9 柠檬5 红果20 蓝果20 黄果20 紫果10 水
料理 锅 战斗鞑靼|Battle Tartare|兴奋剂8 玉米 柠檬 生大腿肉3 稀有花朵2 紫果20 水
汤 锅 卡连汤|Calien Soup|柠檬5 黄果20 红果20 紫果10 兴奋剂2 水
汤 锅 菲拉咖喱|Fria Curry|玉米5 胡萝卜5 蓝果20 紫果10 麻醉药2 水
料理 锅 暗影牛排|Shadow Steak Saute|熟大腿肉3 土豆 胡萝卜 稀有蘑菇2 紫果20 麻醉药8 水
药品 研 麻醉药|Narcotic|黑果5 腐肉
药品 研 兴奋剂|Stimulant|白果5 引火粉2
药品 锅 医疗药酒|Medical Brew|红果20 麻醉药2 水
药品 锅 能量药酒|Energy Brew|蓝果20 兴奋剂2 水
药品 研 次级解药|Lesser Antidote?|稀有花朵10 稀有蘑菇10 水蛭血3 麻醉药
饮品 桶 啤酒液|Beer Liquid|茅草40 任意浆果50 接通水源
饮品 桶 啤酒|Beer Jar|啤酒液 空水瓶
饮品 锅 仙人掌汁|Cactus Broth|仙人掌汁液30 紫果10 蓝果10 黄果10 水
饲料 锅 基础饲料|Basic Kibble|超小型蛋 熟肉 红果10 黄果10 紫果5 纤维5 水
饲料 锅 简易饲料|Simple Kibble|小型蛋 熟鱼肉 胡萝卜2 紫果5 纤维5 水
饲料 锅 普通饲料|Regular Kibble|中型蛋 熟肉干 玉米2 土豆2 纤维5 水
饲料 锅 优质饲料|Superior Kibble|大型蛋 优质熟肉干 柠檬2 稀有蘑菇2 树液 纤维5 水
饲料 锅 卓越饲料|Exceptional Kibble|超大型蛋 聚焦辣椒 稀有花朵 紫果10 纤维5 水
饲料 锅 非凡饲料|Extraordinary Kibble|特殊蛋 蜂蜜 拉撒路杂烩 紫果10 纤维5 水
`.trim().split('\n').map(row=>{
  const [head,en,list]=row.split('|'),[cat,key,name]=head.split(' ')
  const pending=en.endsWith('?')
  const materials=list.split(' ').map(token=>{
    const [,item,num]=token.match(/^(.+?)(\d*)$/)
    return {item,qty:item.includes('待核对')?null:Number(num||1)}
  })
  return {name,en:en.replace('?',''),cat,station:stations[key],yield:1,materials,pending}
})


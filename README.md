# 方舟工具箱 0.4.1

**[点这里下载 ArkToolbox-0.4.1.exe](https://github.com/wjyyds-yr/ark-toolbox/releases/latest)** — 93MB，双击即用，免安装

友人工作室

适用于 Windows x64 的《方舟：生存进化》私服本地工具。直接双击 ArkToolbox-0.4.1.exe。未签名，配置和默认快照位于应用用户数据目录，移动程序不会迁移数据。

![染色预览](docs/screenshots/preview.png)

一个本地单文件工具，把私服日常最费手的四件事凑到一起：查指令、给恐龙配色、翻配方、存回档。不用再切浏览器和游戏窗口。

| 模块 | 做什么 |
| --- | --- |
| 染色预览 | 3D 模型实时上色，6 个染色区随便搭，直接生成指令 |
| 指令速查 | 中英文双语检索，分类筛选，一键复制或走 RCON |
| 食物配方 | 料理、饲料、药水，材料清单一眼看完 |
| 存档快照 | 打 boss 前存一个带备注的档，翻车了就回 |

## 使用

- 进入染色预览，左右拖动可整圈转向，上下拖动可俯仰。滚轮缩放，点击模型选区。自动旋转一圈约 11 秒，单击画面即可暂停。视角复位会同时恢复缩放。点击染色参考图查看对应物种的二维蒙版染色，再点返回 3D 切回模型。可检索 242 种生物及变种，标为参考区的区域仍可手动上色，实际生效区域以游戏为准。点击部位或区卡片再选色，右键收藏，原色格会跳过该区。染色会将已选区的指令带上 cheat 前缀，用竖线拼成一行。先获得管理员权限，瞄准目标并一次粘贴。RCON 按区发送。ASA 色板供参考。
- 指令支持中文、英文和分类筛选。物品资源中搜索 BlueprintPath 可以复制常用路径。待核对项和配置项仅供复制。
- RCON 使用短连接。状态表示最近一次测试或发送结果。默认地址 127.0.0.1，端口 27020。密码使用 Electron safeStorage 加密保存，传输仅建议使用可信网络。缺少游戏玩家上下文的远程指令可能无效果。
- 配方每行显示一种，悬停可看英文名。食物配方按原版整理，未全部在游戏中验证。烤肉串尚无已核实的配方，次级解药用量待复核。风干箱另需持续供应燃料。
- 存档请只选该私服专用的 SavedArks 目录。快照目录需独立。建议停服后创建，回档前执行 SaveWorld 并关闭服务器，确保磁盘空间足够。只处理 .ark、.ark.bak、.arkprofile、.arktribe、.arktributetribe 和 .bin，包括子目录。回档仅允许同一源目录，且当前需要有 .ark 文件才能自动备份。勿在操作中强制退出。重要存档另存一份异盘备份。

## 模型来源与限制

![模型一览](docs/screenshots/models.png)

3D 预览使用程序生成的原创低多边形示意模型。242 个物种及变种均可 360° 旋转，类似体型和变种共用基础结构。局部外形、默认配色和区域分布与游戏原模有差异。3D 模式按几何部件分区，部分颜色以色带表示。精确部位请结合染色参考图和游戏内效果确认。

二维参考图中，200 个条目使用对应的 ASE 或通用素材，40 个畸变种采用 ASA 参考素材，北极熊使用提亮的短面熊体型，侦察机采用原创示意图。自定义名称无法匹配时仅生成指令。
素材来自 [arkutils/species-images](https://github.com/arkutils/species-images)，MIT 许可见 assets/species-LICENSE。染色通道参考 ARK Smart Breeding 的 CreatureColored.cs。

## 开发

安装 Node.js 和 npm 后依次运行 npm ci、npm start。npm test 测试临时目录回档和模拟 RCON。运行 node_modules/.bin/electron.cmd smoke.js 检查界面。npm run dist 构建 Windows 便携版。已安装依赖时也可以用 npm run dist -- --config.electronDist=node_modules/electron/dist 避免重复下载 Electron。

原项目提供色板、IPC 桥和 RCON 客户端基础代码。界面图标来自 [Lucide](https://github.com/lucide-icons/lucide)，随附 assets/LICENSE。检索设计参考 [ARKcommands](https://github.com/yangjinming1062/ARKcommands)。配方资料参考 [ARK Wiki](https://ark.wiki.gg/wiki/Kibble) 和 [Dododex](https://www.dododex.com/consumables)。


物种 ID 和区域信息参考 [ARK Smart Breeding](https://github.com/cadon/ARKStatsExtractor/blob/master/ARKBreedingStats/json/values/values.json)，许可证见 assets/ARKStatsExtractor-LICENSE。多指令语法参考 [ARK Wiki](https://ark.wiki.gg/wiki/Console_commands)。

打包使用已生成的 assets 文件。需要重建素材时，将 arkutils/species-images 的 HEAD 压缩包解压至项目目录，准备 sharp 模块后执行 node prepare-art.cjs。

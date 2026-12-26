## Jiuquan HD 2.0.3 · 酒泉夜景与 Fleet 适配

**KSP 1.12.5 · Real-scale Sol · Kerbal Konstructs**

- 夜间照明随当地日落渐亮，覆盖道路、厂房、作业平台与塔顶。实时光源默认最多 24 盏，进入地图暂停，切回后恢复。蓝箭厂房的两个门板已与指示灯分开，夜间能看清门板接缝。
- 场景分成南区、老场、商业区。603 沿用 9401 的菜单名，与 LC-120 一同放在 921 一侧。老场有两座固定塔，共用一座无物理碰撞的移动勤务塔。921 翻板先抬起 90°，外层再回转 180°。
- 含 9 份基础船档与 7 份可选 Fleet 船档，适配风暴一号、天龙二号和力箭一号。三种底座随主包安装。力箭一号的连接点已按 0.2.9 的新尾裙调整。
- 清理四个场景模型的无用材质引用，移除过时的重复勤务塔文件。保留地表色图和高程过渡。

**Upgrade** — Back up saves, custom KK edits and matching craft. Move previous Jiuquan HD folders outside KSP before installing. Merge the two top-level folders GameData and Ships into the game root. Keep Sol-Textures in place. Version 2.0.3 has a different archive layout from the 2.0.1 SpaceDock upload.

- Daylight fades the lights automatically. Real-time lights follow the camera and active vessel with a default limit of 24. Map view suspends them. LandSpace door leaves and indicators now use separate meshes.
- Three districts and nine launch sites with KIU. The southern site includes 921, 603 (9401) and LC-120. The two heritage pads share one rail tower. The 921 service decks fold up before the outer panels swing through 180°.
- Seven optional [Jiuquan Fleet HD 0.2.9](https://github.com/Jacky-2233/Jiuquan-Fleet-HD/releases/tag/v0.2.9) craft add pad supports for Feng Bao 1, Tianlong 2 and Lijian 1. Updated Lijian 1 skirt clearance. Four models have unused material references removed.
- For lighting, adjust maxLights in GameData/JiuquanNight/Settings.cfg and restart. Use 8 for a lighter budget or 0 for emissive lenses only.

**安装提醒**　先备份并移出旧版酒泉目录，再把 GameData 和 Ships 合入游戏根目录。保留 Sol-Textures。完整九工位需要 KIU。可选船档需要另装 Fleet HD 0.2.9，再合并 Optional/Fleet-0.2.9/Ships。详见 INSTALL.txt。

[宣传页与短片 · Gallery and film](https://jacky-2233.github.io/Jiuquan-HD/#motion) · [安装说明 · Installation](https://github.com/Jacky-2233/Jiuquan-HD/blob/v2.0.3/INSTALL.txt)

验证范围涵盖发布资产、Blender 动画和独立 KSP 灯光测试。未在完整 Sol 环境逐个飞行验证九个工位。Asset checks, Blender animation checks and an isolated KSP lighting test were completed. Full Sol flights at all nine sites remain unverified.

---

## Jiuquan HD 2.0.0 · 九个工位与可动塔架

**KSP 1.12.5 · Real-scale Sol · Kerbal Konstructs**

Load a **JQV** craft in the VAB and select its matching launch site. The support travels with the craft. Right-click the base or bind the animation to an action group. The moving service tower is shared by 5020 and 138. The inner and outer structures on 921 and Zhuque-3 have separate controls.

The expanded scene uses KIU. Without KIU, the original Jiuquan HD site remains available. Install the dependencies listed in INSTALL.txt before loading the examples. Back up your saved games and quit KSP before merging GameData and Ships.

在 VAB 搜索 **JQV**，选择配套工位。塔架和支撑跟随船档加载，右键底座或绑定动作组控制。5020 和 138 共用移动勤务塔，921 和朱雀三号的内外层可分别开合。朱雀厂房的开关移到门框旁。新增 398 棵树、场坪照明与可选风机。

完整九工位需要 KIU。未安装 KIU 时保留原版 921 场景。长征十二号甲等四款单件载具为游戏演示，场区布局经过美术调整。

Checked in Blender and with offline asset checks. In-game staging, collisions and door clicks still need confirmation. 本版已做 Blender 和文件检查，尚未在 KSP 内复验。

## 1.5.1 · Hinged decks / 铰链翻板

The six curved deck sections now have independent position and rotation tracks. They lie flat when the tower is closed, fold upright before the eight outer panels swing through 180°, then lower after the outer panels have closed. Use the same illuminated door. Each direction still takes about eight seconds.

六块带双弧缺口的翻板改为独立动画。合拢时板面与平台齐平，开启时先向上翻起，再展开八组外罩。回程外罩合拢后，翻板降回水平。原双门开关和约 8 秒单程时长保留。

Upgrading from 1.5? Close KSP and replace only GameData/JSLC921/JSLC921Tower.mu. For a new installation, merge the entire GameData folder. Ground textures, colliders, assembly hall and existing vehicle files are unchanged.

从 1.5 升级只需退出游戏并替换 GameData/JSLC921/JSLC921Tower.mu。首次安装请合并完整 GameData。保留地表纹理、碰撞体与厂房。

The exported MU was read back in Blender over 529 frames, including the return. KSP runtime testing was not performed for 1.5.1.

验证范围为 Blender 回读导出模型的 529 帧往返动画。1.5.1 未进行游戏内实测。

# Jiuquan HD 1.5

- All eight outer tower panels now rotate 180° from their closed positions.
- Adjusted the seams, lower edges, canopy and two apron lights for clearance.
- Kept the assembly hall doors, inner plates, arm timing, terrain texture and existing colliders.

This is the first public package in this repository. The scenery was registered in KSP 1.12.5 on Sol. A separate in-game animation test recorded a 180° travel and 0° reset on all eight panels.

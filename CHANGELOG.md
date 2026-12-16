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

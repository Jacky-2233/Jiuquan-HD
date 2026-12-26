# Building the plugins

Players can use the two compiled libraries in GameData. Rebuilding is optional.

On Windows with .NET Framework 4.x and KSP 1.12.5 x64, run the following in PowerShell from the extracted release root. Replace the example path with your game root. The build reads the installed KSP and Kerbal Konstructs 1.12.3 assemblies. It writes the two outputs to Source/bin and leaves the game unchanged.

```powershell
.\Source\Build.ps1 -Ksp 'D:\Games\KSP'
```

- JiuquanNight.dll uses JiuquanNight.cs with the embedded resource Jiuquan.Fixtures from Fixtures.csv. The semicolon-delimited data stores the model, kind, RGB colour, power, range, cone, origin and direction in the local Unity frame. Night.cfg registers named scenery rigs and pad parts with ModuleManager.
- JiuquanVAB.dll uses JQPadController.cs. The model files hold the animation curves.
- Restart KSP after installing a replacement assembly in its original Plugins subfolder. Keep one copy per assembly. Compiled binaries may have different identifiers and timestamps.

For a lighting check, set diagnostics to True in GameData/JiuquanNight/Settings.cfg and restart. Look for [JiuquanNight] Ready in KSP.log when nearby scenery loads. The two added fixture models contain no colliders. The light selection follows the camera and active craft. maxLights limits simultaneous live light sources. Setting it to 0 keeps emissive surfaces. The default diagnostics value is False.

此目录仅供开发者参考。编译过程只读取已安装游戏和 KK 的程序集。修改 Fixtures.csv 后要重新编译，调整 Settings.cfg 后只需重启游戏。

# Building the plugins

Players can use the three compiled libraries in GameData. Rebuilding is optional.

On Windows with .NET Framework 4.x and KSP 1.12.5 x64, run the following in PowerShell from the extracted release root. Replace the example path with your game root. The build reads the installed KSP and Kerbal Konstructs 1.12.2.0 and Kopernicus 246 assemblies. It writes the three outputs to Source/bin and leaves the game unchanged.

```powershell
.\Source\Build.ps1 -Ksp 'D:\Games\KSP'
```

- JiuquanNight.dll uses JiuquanNight.cs with the embedded resource Jiuquan.Fixtures from Fixtures.csv. The semicolon-delimited data stores the model, kind, RGB colour, power, range, cone, origin and direction in the local Unity frame. Night.cfg registers named scenery rigs and pad parts with ModuleManager.
- JiuquanVAB.dll uses JQPadController.cs. The model files hold the animation curves.
- Restart KSP after installing a replacement assembly in its original Plugins subfolder. Keep one copy per assembly. Compiled binaries may have different identifiers and timestamps.

For a lighting check, set diagnostics to True in GameData/JiuquanNight/Settings.cfg and restart. Look for [JiuquanNight] Ready in KSP.log when nearby scenery loads. The two added fixture models contain no colliders. The light selection follows the camera and active craft. maxLights limits simultaneous live light sources. Setting it to 0 keeps emissive surfaces. The default diagnostics value is False.

此目录仅供开发者参考。编译过程只读取已安装游戏和 KK 的程序集。修改 Fixtures.csv 后要重新编译，调整 Settings.cfg 后只需重启游戏。


## Legacy Earth

JiuquanLegacySurface.dll uses Kopernicus and its parser. The assembly dependencies ensure KSP loads them before the terrain extension. Keep this DLL in GameData/JiuquanHD/Plugins for the RSS-legacy edition only. ModuleManager selects the legacy Kerbin body with cbNameLater set to Earth.

The local colour layer samples a 6144 × 4992 raster with north in row zero. Its outer band fades into the current RSS surface. The three local height adjustments match the static groups on Earth. The two recesses below 921 and 603 leave their flame channels visible. The KSC Switcher site definition and the selected space centre are unchanged.

Use the full release archive for a ready-to-build Source directory. From the repository, overlay Compatibility/RSS-legacy/Source onto a copy of the root Source before compiling. The SOL directory at the repository root by itself does not build the RSS plugin.

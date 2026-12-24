发行包是一个 ZIP 文件，里面有程序、使用说明和 Apple 的 VoiceOver 运行时。它没有安装程序：解压文件夹，启动 `iPodManager.exe` 即可，程序产生的所有内容都留在这个文件夹里。只有想修改程序时才需要编译器。

## 系统要求

| 项目 | 要求 |
|---|---|
| Windows | Windows 10 或 11，64 位（x64），带有 Media Foundation |
| 设备 | 第四代 iPod shuffle（2010）和它的 USB 线 |
| 音乐 | MP3 或 AAC 文件，或现有的 iTunes 资料库 |
| iTunes | 不需要。发行包自带 VoiceOver 运行时 |
| 管理员权限 | 不需要。只有运行可选的 Apple VoiceOver 安装程序时才会要求 |

## 下载与校验

1. 打开 [v1.1.0 发布页](https://github.com/LOVE4KIMCHAEWON/ipod-shuffle-manager/releases/tag/v1.1.0)，下载 `iPodManager-v1.1.zip`（74,066,924 字节）。
2. 在下载文件夹中打开 PowerShell，计算校验值：

   ```powershell
   Get-FileHash .\iPodManager-v1.1.zip -Algorithm SHA256
   ```

3. 把 `Hash` 一栏的值与公布的值对比，字母大小写不影响结果：

   ```text title="iPodManager-v1.1.zip 的 SHA-256"
   5751fd34603f6f3422abfb71aac7af370b2ab1771aed4b9eec6a71caf6f8d92a
   ```

如果两者不同，请删除文件后重新下载，不要运行校验不一致的副本。

> [!editor] 本站补充的步骤
> 仓库里的使用说明没有提到这一步，但值得做：打包脚本没有给 `iPodManager.exe` 做数字签名，Windows 无法告诉你文件由谁发布，还可能提示“未知发布者”。

## 解压与启动

1. 把整个 ZIP 解压到一个可写的文件夹，放在电脑上或 U 盘里都可以。不要解压到 shuffle 上：程序拒绝使用放在 shuffle 里的资料库。
2. 打开解压得到的 `iPodManager` 文件夹，启动 `iPodManager.exe`。
3. 在中文版 Windows 上界面显示中文，其他情况显示英文。可以在 **View（视图）** 菜单中切换英文和简体中文。
4. 资料库为空时会显示起始页：
   - 如果程序在“音乐”文件夹中找到了 iTunes 资料库，点击 **Choose playlists to import（选择要导入的歌单）** 会列出其中的歌单。iTunes 及其文件不会被修改。
   - 如果没有找到，用 **Choose iTunes library…（选择 iTunes 资料库…）** 打开 `.itl` 或 XML 文件。
   - **Import songs…（导入音乐…）** 可以直接导入 MP3 和 AAC 文件。

后续步骤见[使用方法](project:ipod-shuffle-manager/user-guide)。

## 文件夹里有什么

| 路径 | 内容 |
|---|---|
| `iPodManager.exe` | 程序本体 |
| `README.md`、`THIRD_PARTY_NOTICES.txt` | 发行包自带的使用说明（英文）和所用组件的版权声明 |
| `VoiceOver` | Apple 的语音引擎，约 79 MB。`VoiceOver\Installer` 中是 Apple 官方安装程序 |
| `Library\Music` | 你的歌曲，按 `艺人\专辑\曲目` 存放 |
| `Library\Playlists` | 你的歌单，使用相对路径的 UTF-8 `.m3u8` 文件 |
| `Library\VoiceOver` | 已生成的语音播报，文字或语音改变之前会一直复用 |
| `Cache` | 转换后的歌曲、歌曲信息、导入报告、每台 shuffle 的内容记录，以及恢复中断的同步所需的文件 |
| `Backups` | 早期版本做的设备备份。当前版本不再写入 |
| `settings.json` | 语言、窗口和同步设置，首次启动时创建 |

> [!warning] 有同步等待恢复时不要删除 `Cache`
> 恢复所需的文件就在 `Cache` 里。只有在程序已关闭、并且没有中断的同步等待恢复时才能删除它。删除后，下次同步会重新读取歌曲信息并重新转换歌曲。

## 搬到另一台电脑

关闭程序，复制整个文件夹。音乐、歌单、歌曲信息、语音播报、转换后的歌曲、设备记录和设置都会一起带走。文件夹内部使用相对路径，所以盘符和用户名可以不同。

- 如果用 **File → Library location…（文件 → 资料库位置…）** 把资料库放到了别处，需要另外复制它。
- 搬迁后的第一次同步可能会重新传输部分歌曲。对于没有记录校验值的歌曲，程序靠文件时间和文件 ID 来识别，而复制会改变这些信息。

## 从源码构建

文档给出的工具链是 CMake 3.20 或更高版本、Ninja 和 LLVM-MinGW（x86_64，msvcrt）。在 PowerShell 中，把 `$llvm` 设为 LLVM-MinGW 的 `bin` 目录，把 `$ninja` 设为 Ninja 程序，把 `$cmake` 设为 CMake 的 `bin` 目录。编译器路径要使用正斜杠。然后在仓库目录中运行：

```powershell
& "$cmake/cmake.exe" -S . -B build -G Ninja "-DCMAKE_MAKE_PROGRAM=$ninja" `
  "-DCMAKE_C_COMPILER=$llvm/clang.exe" "-DCMAKE_CXX_COMPILER=$llvm/clang++.exe" `
  "-DCMAKE_RC_COMPILER=$llvm/windres.exe" -DCMAKE_BUILD_TYPE=Release
& "$cmake/cmake.exe" --build build
& "$cmake/ctest.exe" --test-dir build --output-on-failure
```

最后一条命令运行测试。测试使用生成的音频和隔离的模拟 shuffle，其中的集成测试还会用到电脑上已安装的 Apple 语音引擎。自己编译的程序要生成语音播报，需要把发行包中的 `VoiceOver` 文件夹放在它旁边，或者使用 iTunes 安装的语音组件。

> [!editor] 旧文档里的编译器
> 仓库中的需求规格写的是 MSVC，`CMakeLists.txt` 里也还保留着对应的分支。README 和有记录的构建用的都是 LLVM-MinGW，所以本页以它为准。

### 没有 shuffle 也能试用

下面两个参数让程序使用独立的资料库，并用一个文件夹代替设备：

```text
iPodManager.exe --root <library-directory> --simulate <existing-simulation-directory>
```

`--root` 还会让 `settings.json` 和 `Cache` 也放到该目录。模拟目录必须已经存在，位于本地固定磁盘上，并且不能是盘符根目录。

### 制作发行包

```powershell
powershell -NoProfile -File tools/package.ps1
```

脚本会生成 `dist/iPodManager` 和 `dist/iPodManager-v1.1.zip`，并在过程中检查 Apple 和 Microsoft 文件的签名，以及 Apple 安装程序的哈希。

> [!editor] 刚克隆的仓库里不能直接运行
> 脚本要求 LLVM-MinGW、CMake 和 Ninja 位于几个固定的文件夹，而这些文件夹被 Git 忽略；它还需要从装有 VoiceOver Kit 的电脑上取得 VoiceOver 运行时。运行之前，请先准备好这两样，或者修改脚本开头的路径。

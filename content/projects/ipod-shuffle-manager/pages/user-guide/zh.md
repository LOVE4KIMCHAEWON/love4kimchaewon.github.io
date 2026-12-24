程序把你的音乐放在电脑上的资料库里。同步会让 shuffle 与你在资料库中勾选的歌单完全一致，并删除 shuffle 上的其他内容。第一次使用时，请从上到下按本页操作；以后只需要连接、点击 **Apply & Sync（应用并同步）** 和 **Eject（弹出）**。本页在英文名称后面的括号里给出中文界面中的对应文字。

> [!warning] 第一次同步之前
> - 点击 **Apply & Sync（应用并同步）** 后立即开始，没有确认窗口；同步完成后不能撤销。
> - 同步后，shuffle 上只有勾选的歌单。其他歌曲都会从 shuffle 上删除，包括 iTunes 放进去的歌曲。1.1 版不会完整备份 shuffle。
> - 如果 shuffle 上有这台电脑没有的歌曲，请先用 **Device → Import from shuffle…（设备 → 从 shuffle 导入…）** 复制出来（见第 2 步）。

> [!editor] 本页与 README 不同的地方
> 仓库的 README 说可以先检查同步计划再确认。1.1.0 版的代码里没有这一步：README 截图中的检查窗口只存在于开发用的构建里。第 4 步的容量预估是唯一的预览。

## 1. 连接 shuffle

1. 关闭 iTunes 和 Apple Devices。它们运行时，程序不会访问 shuffle。
2. 用 USB 线连接 shuffle。每次只连接一台。
3. 在侧边栏的 **Devices（设备）** 下选择 **iPod shuffle**。页面会显示 **Connected（已连接）** 和当前占用的空间。如果没有显示，选择 **Device → Check for shuffle（设备 → 检测 shuffle）**。

## 2. 导入音乐和歌单

| 来源 | 操作 | 结果 |
|---|---|---|
| 文件和文件夹 | **Import songs（导入音乐）**、**Import folder（导入文件夹）**，或直接拖到窗口上 | 接受 `.mp3`、`.m4a` 和 `.mp4` 文件 |
| iTunes | **Import from iTunes（从 iTunes 导入）**，勾选歌单后点击 **Import selected（导入所选歌单）**；也可以选择 **Import entire library（导入整个资料库）** | 读取 `.itl` 或 XML 文件，不做任何修改。智能歌单会变成内容固定的歌单 |
| M3U 歌单 | **File → Import M3U playlist…（文件 → 导入 M3U 歌单…）** | 新建一个与文件同名的歌单 |
| shuffle | **Device → Import from shuffle…（设备 → 从 shuffle 导入…）** | 把 shuffle 上的歌曲和歌单复制到资料库 |

歌曲以复制方式导入，原文件保持不变；资料库里已有的歌曲会直接复用。导入时不转换音频，所以 FLAC、WAV 等格式需要先转换成 MP3 或 AAC。受 DRM 保护的、只在云端的、缺失的和不支持的歌曲会被跳过，并记录在 `Cache\last-import.txt` 中。

## 3. 新建和编辑歌单

![名为 K-pop 的歌单页面，按歌单顺序列出 64 首歌曲，上方有 Add music、Add from library 和 Manage playlist 按钮](assets/playlist.png "歌单页面。界面为真实界面，其中的音乐库是合成的测试资料库 | 图源：项目仓库")

1. 点击 **Playlists（歌单）** 旁边的 **+**，选择 **New playlist…（新建歌单…）** 或 **New playlist folder…（新建歌单文件夹…）**。
2. 打开歌单。**Add music（添加音乐）** 添加电脑上的文件，**Add from library（从资料库添加）** 添加已经导入的歌曲。也可以把歌曲拖到侧边栏的歌单上。
3. 拖动行可以调整顺序，也可以按 Alt+Up 和 Alt+Down。只有在按歌单顺序显示时才能调整：如果正在搜索或按某一列排序，请清除搜索并重新打开歌单。
4. **Manage playlist（管理歌单）** 中有重命名、移动到文件夹和删除。

**删除**时默认保留音乐文件。预先选中的 **Remove only from this playlist（仅从歌单移除）** 和 **Delete playlists only（仅删除歌单）** 都会把文件留在资料库里；其他选项会把文件送进回收站。如果别的歌单也在用这些文件，会再弹出一个窗口询问如何处理。

**Edit → Track info…（编辑 → 曲目信息…）** 可以修改一首歌的曲名、艺人、专辑、曲序和碟号。修改保存在资料库中这首歌的旁边，音频文件内部的标签不会改变。

## 4. 选择同步内容并查看容量预估

在 shuffle 的页面上：

1. 在 **Sync selected playlists（同步所选歌单）** 下勾选歌单。同一首歌出现在多个歌单里时只存一份。
2. 需要语音播报时，勾选 **Enable VoiceOver（启用 VoiceOver）** 并选择语言。选择 **Automatic language（自动识别语言）** 时，由 Apple 的引擎为每条播报选择语言。
3. 可以勾选 **Convert higher bit rate songs to（将较高比特率的歌曲转换为）**，并选择 128、192 或 256 kbps AAC。高于该比特率的歌曲只在写入 shuffle 时转换。新转换的文件最高为 192 kbps，因为 Windows 的编码器最高只到这个值。
4. 查看 **Storage after sync（预计同步后占用）**，它会随勾选实时变化。如果容量条下方出现 **Short by（预计还差）**，说明放不下：请取消勾选某个歌单，或选择更低的比特率。否则同步会在写入之前停止。

> [!warning] 什么都不勾选会清空 shuffle
> 如果资料库里有歌单，但一个都没有勾选，**Apply & Sync（应用并同步）** 仍然可以点击，并会删除 shuffle 上的所有歌曲。仓库的文档没有提到这一点，这是从源代码得出的结论。点击之前请先看一眼勾选情况。

## 5. 应用并同步

点击 **Apply & Sync（应用并同步）**，并保持 shuffle 连接。状态栏会显示每个阶段，没有工作要做的阶段会跳过。

| 状态栏 | 正在做什么 |
|---|---|
| **Converting songs to AAC（正在转换为 AAC）** | 在电脑上生成转换后的文件。只有在这个阶段，按钮会变成 **Cancel（取消）**。取消时不会向 shuffle 写入任何内容，已转换好的文件留给下次同步使用 |
| **Generating VoiceOver（正在生成 VoiceOver）** | 在电脑上生成缺少的语音播报 |
| **Saving transaction originals（正在准备事务恢复数据）** | 把即将被替换的文件保存到电脑上，用于恢复 |
| **Transferring files（正在传输文件）**、**Updating device databases（正在更新设备数据库）**、**Removing files（正在移除文件）** | 写入 shuffle。如果空间快满了，会先删除旧文件 |
| **Sync complete（同步完成）** | 可以弹出 shuffle |

转换阶段结束后就不能再取消。请不要拔掉 shuffle，等同步完成。在此之前，程序窗口也不会关闭。

## 6. 弹出

点击 **Eject（弹出）**，等状态栏显示 **Shuffle ejected（shuffle 已弹出）** 后再拔掉 shuffle。

> [!warning] iTunes 可能会覆盖同步结果
> 如果 iTunes 设置了自动同步这台 shuffle，在 shuffle 已连接时打开 iTunes，会替换掉本程序写入的内容。开发过程中发生过这种情况。shuffle 连接期间请保持 iTunes 关闭。

## 不做完整同步，只添加几首歌

选中歌曲后选择 **Device → Add selected songs to shuffle…（设备 → 将所选曲目添加到 shuffle…）**，或者把它们拖到侧边栏的 shuffle 上。这个操作同样会立即开始。歌曲会出现在 shuffle 的 All Songs（所有歌曲）列表中，设备上的歌单保持不变。如果这些歌曲不在勾选的歌单里，下一次 **Apply & Sync（应用并同步）** 会把它们删除。

## 恢复中断的同步

如果同步过程中数据线被拔掉或电脑断电，请重新连接 shuffle，选择 **Device → Recover interrupted sync…（设备 → 恢复中断的同步…）**，再点击 **Recover（恢复）**。程序会把旧文件放回去；如果新的数据库已经写完，则会补完剩下的删除。在恢复之前，程序拒绝开始新的同步。请保留 `Cache` 文件夹，恢复所需的文件就在里面。各种提示信息见[故障排查](project:ipod-shuffle-manager/troubleshooting)。

## 键盘快捷键

| 按键 | 作用 |
|---|---|
| Ctrl+O | 导入音乐；在歌单页面则向该歌单添加音乐 |
| Ctrl+Shift+N | 新建歌单 |
| Ctrl+F | 搜索 |
| Ctrl+I | 查看所选歌曲的曲目信息 |
| Alt+Up、Alt+Down | 在歌单中移动所选歌曲 |
| Enter 或双击 | 在电脑上播放歌曲 |
| F2 | 重命名侧边栏中选中的歌单 |
| Del | 删除所选歌曲，或侧边栏中选中的歌单 |

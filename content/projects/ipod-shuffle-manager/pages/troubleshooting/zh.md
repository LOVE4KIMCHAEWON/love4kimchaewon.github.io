本页列出最可能遇到的提示信息、它们的含义和处理办法。无论界面使用哪种语言，大多数错误详情都以英文显示，所以下面保留英文原文。

前两节中的提示都出现在写入 shuffle 之前。

## shuffle 无法使用

| 看到的现象 | 原因 | 处理办法 |
|---|---|---|
| shuffle 已插上，却显示 **Not connected（未连接）** | 程序只查找带有盘符的第四代 shuffle，并且在执行其他任务时不会检测 | 先确认资源管理器中能看到这个磁盘，再选择 **Device → Check for shuffle（设备 → 检测 shuffle）** |
| `Disconnect additional shuffles before managing a device`（请先断开其他 shuffle） | 连接了不止一台 shuffle | 只保留一台，重新检测 |
| `Close iTunes and Apple Devices before accessing the shuffle` | 两者之一正在运行 | 关闭它，再选择 **Device → Check for shuffle（设备 → 检测 shuffle）** |
| `The shuffle needs both supported Apple databases` | 缺少 `iTunesSD` 或 `iTunesDB`，空白或刚恢复出厂的 shuffle 就是这样 | 先用 iTunes 设置好 shuffle，本程序做不到这一点 |
| `Physical sync requires a Windows FAT32 shuffle volume` | 磁盘使用了其他文件系统 | 见[设备兼容性](project:ipod-shuffle-manager/device-compatibility) |
| **Apply & Sync（应用并同步）** 是灰色的 | 正在执行任务、无法读取 shuffle，或者资料库里没有歌单 | 查看容量条下方的文字，那里会说明原因 |

## 同步在写入之前停止

| 提示信息 | 原因 | 处理办法 |
|---|---|---|
| `…: source missing or unsupported` | 勾选的歌单里有一首歌已经不在 `Library\Music` 中 | 把文件放回原处，或按下文的方法移除这个条目 |
| `Estimated device space short by … bytes` 或 `Device space short by … bytes` | 歌曲放不下 | 取消勾选某个歌单，或选择更低的比特率 |
| `An interrupted transaction needs recovery before the next sync` | 之前的一次同步没有完成 | 选择 **Device → Recover interrupted sync…（设备 → 恢复中断的同步…）** |
| `The shuffle databases changed. Refresh the device and sync again.` | 其他程序在此期间写入了 shuffle | 选择 **Device → Check for shuffle（设备 → 检测 shuffle）**，然后重新同步 |
| `Could not convert … to AAC: …` | Windows 无法解码或编码这首歌 | 检查这首歌能否在电脑上播放；取消勾选它所在的歌单，或关闭转换 |

### 从歌单中移除缺失的歌曲

歌单页面不显示文件已缺失的条目，所以无法在那里删除它；但只要有一个这样的条目，同步就会停止。移除方法如下：

1. 记下提示信息中的路径，关闭程序。
2. 用文本编辑器打开 `Library\Playlists` 中的歌单。它是 UTF-8 文本文件，每行一个路径。
3. 删除该路径所在的行，以 UTF-8 保存文件，再重新启动程序。

在处理之前，可以先取消勾选这个歌单，同步其他歌单。请注意，取消勾选会把它的歌曲从 shuffle 上删除。

## 同步被中断

把 shuffle 连接到同一台电脑，选择 **Device → Recover interrupted sync…（设备 → 恢复中断的同步…）**，再点击 **Recover（恢复）**。同步失败时或失败之后，可能会看到以下信息：

| 提示信息 | 含义 |
|---|---|
| `The affected device files were restored.` | 程序已经把旧文件放回去了。这一行上方的文字说明了原因，解决后重新同步即可 |
| `Recovery pending on this PC: …` | 暂时无法放回文件，例如 shuffle 已被拔掉。请重新连接并开始恢复 |
| `Recovery stopped at an externally changed file: …` | 中断之后其他程序改动了这个文件，恢复时不会覆盖它。仓库没有说明在这种情况下如何继续 |
| `Missing transaction original: …` | 保存的原文件不见了，例如 `Cache` 被删除 |
| **No interrupted sync for this shuffle（这台 shuffle 没有中断的同步）** | 这份程序没有需要为当前 shuffle 恢复的内容。恢复所需的文件在当时执行同步的那份程序的 `Cache` 文件夹里，请启动那一份 |

## 歌曲无法播放

| 现象 | 原因 | 处理办法 |
|---|---|---|
| 转换后的歌曲被跳过，或者进不了由它们组成的歌单 | 1.1.0 之前的版本写入了错误的歌曲长度，见[技术架构](project:ipod-shuffle-manager/architecture) | 用 1.1.0 版勾选同样的歌单，点击一次 **Apply & Sync（应用并同步）**。它会修正记录，不需要重新复制歌曲；2026 年 12 月 17 日之前生成的转换文件会重新转换并替换 |
| 本程序写入的歌单从 shuffle 上消失了 | 有人打开了 iTunes，它按自己的选择同步了 shuffle | 关闭 iTunes 后重新同步。shuffle 连接期间请保持 iTunes 关闭 |

## VoiceOver 不可用

同步需要新的语音播报、但找不到可用的语音引擎时，会停止并显示 **Apple VoiceOver Kit is not installed or is incomplete（Apple VoiceOver Kit 未安装或组件缺失）**。此时没有向 shuffle 写入任何内容。有四种选择：

1. 把发行包中的 `VoiceOver` 文件夹复制到 `iPodManager.exe` 旁边，然后重新同步。对于没有 iTunes 的电脑，这是文档给出的办法。
2. 在装有 iTunes 的电脑上，如果窗口中有 **Install now（立即安装）**，可以点击它。Windows 会请求管理员权限。
3. 如果组件在其他文件夹里，用 **Device → Apple VoiceOver Kit location…（设备 → Apple VoiceOver Kit 位置…）** 选择其中的 `iPodVoiceOver.dll`。只有在便携组件和已安装的组件都不可用时，才会使用它。
4. 取消勾选 **Enable VoiceOver（启用 VoiceOver）**，不带语音播报进行同步。

## 导入时跳过了歌曲

导入结束时的窗口会显示前八个问题，完整列表在 `Cache\last-import.txt` 中。

| 条目 | 含义 |
|---|---|
| `DRM-protected track` | 受 DRM 保护的歌曲不能导入 |
| `No local source (cloud-only or missing location)` | 歌曲只在云端，或者 iTunes 不知道文件在哪里 |
| `Source file is missing` | iTunes 记录的文件已经不存在 |
| `Unsupported format. Choose MP3 or AAC in an MP4 container.` | 请先把文件转换为 MP3 或 AAC |
| `Audio settings exceed the tested shuffle format limits` | 声道数、采样率或比特率超出范围，见[设备兼容性](project:ipod-shuffle-manager/device-compatibility) |
| `Windows could not open this audio. It may be damaged, unsupported or protected.` | 检查文件能否在电脑上播放 |
| `…: imported as a static snapshot` | 不是错误：智能歌单变成了内容固定的歌单 |

## 无法弹出

`Windows could not eject the shuffle (status …, veto …)` 表示 Windows 拒绝了请求，其他程序正在使用这个磁盘时就会这样。请关闭打开了该磁盘的资源管理器窗口和其他程序，然后再次点击 **Eject（弹出）**。

## 有助于诊断的文件

| 文件 | 内容 |
|---|---|
| `Cache\last-import.txt` | 最近一次导入的结果和所有被跳过的条目 |
| `Cache\last-delete.txt` | 删除时未能移除的条目 |
| `Cache\voiceover.txt` | 程序查找语音引擎时检查过的所有位置 |

> [!note] 分享这些文件之前
> 它们可能包含歌曲名和电脑上的文件夹路径。请先删去不想公开的内容。

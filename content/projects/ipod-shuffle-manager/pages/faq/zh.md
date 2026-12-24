这些常见问题涉及第四代 iPod shuffle 的使用条件、同步行为以及资料库迁移。遇到设备连接或同步错误时，可结合故障排查指南检查。

## 必须安装 iTunes 吗？

Windows 应用可独立管理已经初始化且受支持的第四代 shuffle。它能读取 iTunes 资料库，也可以直接导入普通 MP3 或 AAC，执行同步不要求 iTunes。新还原或空白的 shuffle 需要先建立必要的 Apple 数据库。详见[设备兼容性](project:ipod-shuffle-manager/device-compatibility)。

## 同步会保留 shuffle 上已有的全部音乐吗？

PC 中勾选的播放列表构成期望的设备内容。同步会移除不在所选范围的歌曲。若有需要保留的设备音乐，先导入再同步。1.1.0 不会创建完整设备备份。事务日志用于恢复中断的同步，不能撤销一次完成的同步。具体顺序见[使用方法](project:ipod-shuffle-manager/user-guide)。

## 为什么旧版本同步的部分 AAC 歌曲无法播放？

项目修复了设备数据库中的样本计数字段。早期输出可能声明超过最后一个 AAC 帧的时长，导致设备跳过歌曲。[技术架构](project:ipod-shuffle-manager/architecture)介绍实测得到的设备行为和 1.1.0 的修复。

## 可以将应用和资料库复制到另一台电脑吗？

退出应用后将整个便携目录复制到新电脑。如果资料库被移动到独立目录，也需要复制它，并在应用中选择资料库位置。若当前有待恢复的同步事务，保留缓存文件。

## 能管理其他 iPod 型号吗？

仓库针对 USB ID `05AC:1303`（第四代 shuffle），实机验收也是针对该型号。其他 iPod 需要独立的设备通信与数据库支持。

## 从哪里获得源码与发布包？

请访问[仓库](https://github.com/LOVE4KIMCHAEWON/ipod-shuffle-manager)和[安装指南](project:ipod-shuffle-manager/installation)。安装页给出发布 ZIP、SHA-256 校验值以及源码构建工具链。

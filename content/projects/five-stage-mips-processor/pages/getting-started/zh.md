一个脚本就能编译并运行全部四个测试平台。装好仿真器之后，只需一条命令即可检查整个处理器；看到四行以 `PASS` 开头的输出，就说明检查通过。

## 环境要求

需要一个 POSIX shell，以及两种仿真器中的任意一种。仓库文档给出的运行环境是 Linux、macOS 和 WSL。

| 项目 | 用途 | 说明 |
|---|---|---|
| Icarus Verilog（`iverilog` 和 `vvp`） | 仿真器，脚本优先选用 | 两个命令都必须在 `PATH` 中 |
| Verilator 5、Make 和 C++ 编译器 | 仿真器，找不到 Icarus Verilog 时使用 | 脚本接受的命令名是 `verilator` 或 `verilator-cli` |
| GTKWave（`gtkwave`） | 查看波形 | 可选，不影响测试平台运行 |

## 运行测试平台

```bash
git clone https://github.com/LOVE4KIMCHAEWON/ddca-mips-pipeline.git
cd ddca-mips-pipeline
sh run.sh
```

请像上面那样通过 `sh` 启动脚本。它在仓库中没有可执行权限，刚克隆下来时直接运行 `./run.sh` 会被拒绝。

运行成功时，输出中会包含下面这些行（引自仓库记录的结果 `sim/results.txt`）：

```text title="sim/results.txt（节选）"
PASS decode | 4096 Op/Funct pairs, 133 RF writes, 64 stores, 64 branches
PASS data | 18 registers checked, 4 stalls, 4 stores
RAM words 4, 5, 6, 9 = 15 16 16 1
PASS branch | 8 held cycles, 5 taken, 4 not taken, 2 stores
PASS reset | cold start, stalled warm reset, suppressed W/M writes, restart
Restart RAM words 1, 2 = 12 55
```

实际的终端输出会更多。只要 `beq` 处于译码级，`tb_branch` 每个周期都会打印一行；仿真器自己也会输出信息，例如波形文件名。分支信息的读法见[使用方法](project:five-stage-mips-processor/usage)。

## 脚本做了什么

1. 切换到脚本所在目录，因为测试平台通过相对路径打开程序文件和波形文件。
2. 如果 `build/` 和 `sim/` 不存在，就创建它们。
3. 按上表的顺序选择仿真器；一个都找不到时给出提示并退出。
4. 依次编译并运行 `tb_decode`、`tb_data`、`tb_branch`、`tb_reset`。

脚本开头使用了 `set -eu`，任何一条命令失败都会立即结束。测试平台发现不一致时会调用 `$fatal`，因此一项检查失败也会让脚本停下，后面的测试平台不再启动。

| 路径 | 运行后的内容 | 是否由 Git 跟踪 |
|---|---|---|
| `build/` | 编译得到的仿真程序 | 否，已写入 `.gitignore` |
| `sim/data.vcd`、`sim/branch.vcd`、`sim/reset.vcd` | 本次运行的波形 | 是，仓库中记录的版本会被覆盖 |
| `sim/results.txt` | 仓库记录的终端结果 | 是，脚本不会写这个文件 |

> [!note] 运行会覆盖仓库中的波形
> 运行之后，`git status` 会把三个 VCD 文件列为已修改。执行 `git checkout -- sim` 会丢弃你生成的版本，恢复仓库记录的波形。

## 运行失败时

| 现象 | 原因 | 处理方法 |
|---|---|---|
| `Install Icarus Verilog (iverilog and vvp) or Verilator 5 with a C++ toolchain.` | `PATH` 中没有可用的仿真器 | 安装其中一种。只有 `iverilog` 而没有 `vvp` 时，脚本同样不会选用 Icarus Verilog |
| `./run.sh` 被拒绝执行 | 文件没有可执行权限 | 改用 `sh run.sh` |
| shell 停在 `set -eu` 这一行，例如在 WSL 中 | Git for Windows 检出文件时把行尾换成了 CRLF。仓库保存的是 LF，但没有用 `.gitattributes` 强制约定 | 在 WSL 内部克隆仓库，让文件保持 LF |
| 测试平台输出错误信息，没有出现 `PASS` | 某项检查失败。仓库记录的运行全部通过，应先检查自己对 RTL 或测试平台的改动 | 错误信息说明了失败的是哪项检查。打开对应的波形排查，方法见[使用方法](project:five-stage-mips-processor/usage) |

## 下一步

想看处理器实际如何工作，可以用 `gtkwave sim/branch.vcd` 打开分支测试的波形，或者手工推演[使用方法](project:five-stage-mips-processor/usage)中那个很短的倒计数循环。四行 `PASS` 各代表什么，见[仿真与验证](project:five-stage-mips-processor/verification)。

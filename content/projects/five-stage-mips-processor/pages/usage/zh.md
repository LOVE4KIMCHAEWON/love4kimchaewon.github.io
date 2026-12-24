`run.sh` 会一次检查整个仓库。如果你修改了 RTL，或者只想研究某一个机制，单独运行一个测试平台、阅读它的跟踪输出并打开波形会更方便。处理器也可以运行你自己写的程序，前提是只使用它支持的九条指令。

## 单独运行一个测试平台

所有命令都要在仓库根目录执行，因为测试平台通过相对路径打开 `tb/*.hex` 和 `sim/*.vcd`。下面的命令就是 `run.sh` 实际执行的命令，只是填入了测试平台的名字。使用 Icarus Verilog：

```bash
mkdir -p build sim
iverilog -g2012 -s tb_branch -o build/tb_branch.vvp tb/tb_branch.sv rtl/*.sv
vvp build/tb_branch.vvp
```

使用 Verilator 5：

```bash
mkdir -p build sim
verilator --binary --timing --trace --timescale 1ns/1ps \
    --top-module tb_branch --Mdir build/tb_branch tb/tb_branch.sv rtl/*.sv
build/tb_branch/Vtb_branch
```

脚本没有选择仿真器的参数。两种都安装时，它总是使用 Icarus Verilog；想用 Verilator，就执行第二组命令。

| 测试平台 | 被测电路 | 程序 | 检查的周期数 | 波形 |
|---|---|---|---|---|
| `tb_decode` | 只有 `controller` | 无，直接驱动 `Op` 和 `Funct` | 没有时钟 | 无 |
| `tb_data` | `top` | `tb/data.hex`，25 个字 | 34 | `sim/data.vcd` |
| `tb_branch` | `top` | `tb/branch.hex`，30 个字 | 45 | `sim/branch.vcd` |
| `tb_reset` | `top` | `tb/reset.hex`，8 个字，先后启动两次 | 选定的时刻 | `sim/reset.vcd` |

## 阅读终端输出

只有某个测试平台的全部检查都成立，才会出现它的 `PASS` 行。一旦发现不一致，`$fatal` 会打印说明失败检查项的信息，并结束仿真。

`tb_branch` 还会在 `beq` 处于译码级的每个周期打印一行。下面三行来自仓库记录的 Icarus Verilog 运行结果：

```text title="sim/results.txt（节选）"
C16 D_PC=52 StallD=1 ForwardAD=0 ForwardBD=1 PCSrcD=1
C17 D_PC=52 StallD=1 ForwardAD=1 ForwardBD=0 PCSrcD=1
C18 D_PC=52 StallD=0 ForwardAD=0 ForwardBD=0 PCSrcD=0
```

| 字段 | 含义 |
|---|---|
| `C16` | 周期编号。第 1 个周期时，程序的第一条指令处于译码级 |
| `D_PC` | 分支指令的字节地址，由 `PCPlus4D - 4` 算出 |
| `StallD` | 分支等待操作数时为 1 |
| `ForwardAD`、`ForwardBD` | 比较器的 A 或 B 输入取自 `ALUOutM` 而不是寄存器堆输出时为 1 |
| `PCSrcD` | 原始的分支判定，只有 `StallD` 为 0 时才生效 |

由此可以看出，地址 52 处的分支停顿了两个周期，然后继续顺序执行，尽管停顿的两个周期里原始判定都是 1。记录中的 C11 和 C21 显示 `PCSrcD=x`：当时分支读取的寄存器还没有被任何指令写过。分支在这两个周期同样处于停顿状态，所以未知值不会产生影响。

要在波形中找到某个打印出来的周期，可以利用 `tb_data` 和 `tb_branch` 的采样规则：时钟周期为 10 ns，第 N 个周期在 (N + 1) × 10 + 1 ns 处采样。因此 C16 对应 171 ns 时的状态。

## 打开波形

```bash
gtkwave sim/branch.vcd
```

| 想观察 | 打开的作用域 | 添加的信号 |
|---|---|---|
| 分支等待加载数据 | `sim/branch.vcd` 中的 `tb_branch.dut.core.dp` | `PCF`、`InstrD`、`ForwardAD`、`StallD`、`FlushE`、`PCSrcD`、`decode_stage.EqualD` |
| 到执行级的转发 | `sim/data.vcd` 中的 `tb_data.dut.core.dp` | `ForwardAE`、`ForwardBE`、`ALUOutM`、`ResultW`、`ALUOutE` |
| 寄存器写入 | 任一文件中测试平台下的 `dut.core.dp` | `RegWriteW`、`WriteRegW`、`ResultW` |
| 存储写入 | 任一文件中测试平台下的 `dut.core.dp` | `MemWriteM`、`ALUOutM`、`WriteDataM` |

仓库中的波形文件只记录了信号，没有记录 `rf` 和 `RAM` 这两类数组。要了解寄存器和存储器的内容，请观察最后两行列出的写入信号。

## 核对手工推演

`tb/branch.hex` 的末尾是一个很短的循环，适合在纸上推演。它先把 `$10` 设为 2，再递减到零，最后把结果存到字节地址 20。

```text title="tb/branch.hex（节选）"
200a0002  //  72  addi $10,$0,2
214affff  //  76  addi $10,$10,-1
11400002  //  80  beq $10,$0,2      exit on the second iteration
1000fffd  //  84  beq $0,$0,-3      back to byte PC 76
2014ffff  //  88  addi $20,$0,-1    wrong path on both iterations
ac0a0014  //  92  sw $10,20($0)
```

下表是波形 `sim/branch.vcd` 中 C26 到 C34 的记录。数字是字节地址，短横线表示气泡；地址 64 属于循环之前的代码。

| 周期 | F | D | E | M | W | 发生了什么 |
|---|---|---|---|---|---|---|
| C26 | 80 | 76 | 72 | – | 64 | 执行级算出计数初值 2 |
| C27 | 84 | 80 | 76 | 72 | – | `beq` 需要 76 的结果，而它还在执行级：停顿 |
| C28 | 84 | 80 | – | 76 | 72 | `ForwardAD` 从存储级送来 1：分支不成立 |
| C29 | 88 | 84 | 80 | – | 76 | `beq $0,$0,-3` 成立，下一个 PC 是 76 |
| C30 | 76 | – | 84 | 80 | – | 地址 88 的指令已被丢弃 |
| C31 | 80 | 76 | – | 84 | 80 | 第二次循环 |
| C32 | 84 | 80 | 76 | – | 84 | 与 C27 相同的停顿 |
| C33 | 84 | 80 | – | 76 | – | `ForwardAD` 送来 0：分支成立，下一个 PC 是 92 |
| C34 | 92 | – | 80 | – | 76 | 地址 84 的指令已被丢弃 |

地址 92 的存储指令在 C37 到达存储级，把 0 写入字节地址 20。

## 加载自己的程序

程序是一个文本文件，每行一个十六进制的 32 位字，`//` 之后可以写注释。仓库不包含汇编器，需要自己编码。操作码见[技术架构](project:five-stage-mips-processor/architecture)，字段划分如下：

```text
R-type               Op[31:26]  rs[25:21]  rt[20:16]  rd[15:11]  0[10:6]  Funct[5:0]
addi, lw, sw, beq    Op[31:26]  rs[25:21]  rt[20:16]  imm16[15:0]
```

例如，`add $2,$1,$1` 的编码是 `00211020`，`addi $1,$0,3` 的编码是 `20010003`。`beq` 的偏移量从分支的下一条指令开始计数，单位是指令条数：地址 84 处的 `1000fffd` 会跳到 88 − 3 × 4 = 76。

程序由测试平台加载，所以新程序需要一个新的测试平台：

1. 把程序保存为 `tb/<name>.hex`。
2. 把 `tb/tb_data.sv` 复制为 `tb/tb_<name>.sv`，将模块名改为 `tb_<name>`，`$dumpvars` 调用中的名字也要一起改。`tb_data` 要求分支从不成立，所以如果程序中有 `beq`，请改用 `tb/tb_branch.sv` 作为起点。
3. 修改复制得到的文件：

   | 测试平台中的内容 | 改成 |
   |---|---|
   | `$readmemh("tb/data.hex", dut.im.RAM, 0, 24);` | 你的文件名，以及最后一个字的序号 |
   | `dut.dm.RAM[7]` 和 `dut.dm.RAM[8]` | 程序要加载的数据字 |
   | `$dumpfile("sim/data.vcd");` | `sim/<name>.vcd` |
   | `cycle <= 34` | 足够程序执行完的周期数，算法见下文 |
   | 预期停顿、`case (cycle)` 中的检查，以及最后的寄存器和存储器检查 | 你手工推算出的结果 |

4. 用本页开头的命令运行它，或者把 `<name>` 加到 `run.sh` 中 `decode data branch reset` 那个列表里。

周期数可以这样计算：*执行的指令数 + 3 + 停顿周期数 + 成立的分支数*。到这个周期，最后一条指令处于写回级。仓库记录的两次运行都符合这个规律：`data.hex` 执行 25 条指令，停顿 4 个周期，最后一条指令在 C32 处于写回级；`branch.hex` 执行 28 条指令，停顿 8 个周期，有 5 次分支成立，在 C44 结束。

> [!important] 保留清零指令存储器的循环
> 处理器没有停机指令，执行完最后一个字之后，PC 会继续在指令存储器中前进。现有的测试平台会先把 256 个字全部填零，而全零的字不会产生任何影响。去掉这个循环，四值仿真器就会执行到未知的指令字。指令存储器用 `A[9:2]` 索引，所以走过 256 个字之后，程序会从第一个字重新开始。

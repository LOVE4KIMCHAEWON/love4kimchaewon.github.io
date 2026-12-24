整个设计有两层边界。`top` 把处理器核心与两个独立的存储器连接起来。在核心内部，`mips` 连接控制器和数据通路：控制器对每条指令只译码一次，数据通路则让数据和控制信号依次经过五个流水级。所有冒险逻辑都集中在数据通路中的一个组合逻辑模块里。

本页用于查阅模块、指令编码和控制信号。数据如何在各级之间流动，见[流水线数据通路](project:five-stage-mips-processor/pipeline-datapath)。

## 模块层次

每个模块在 `rtl/` 中各占一个文件。下面的树形图中，第一个词是模块名，第二个词是实例名，右侧列出各级内部的基本部件。在波形里查找信号时要用到实例名：例如分支测试中比较器的结果是 `tb_branch.dut.core.dp.decode_stage.EqualD`。

```text title="模块与实例"
top dut
├── mips core
│   ├── controller control
│   │   ├── maindec main_decoder
│   │   └── aludec alu_decoder
│   └── datapath dp
│       ├── fetch fetch_stage        adder, mux2, flopenrc
│       ├── if_id fd                 2 x flopenrc
│       ├── decode decode_stage      regfile regs, signext, sl2, adder, 2 x mux2, eqcmp
│       ├── id_ex de                 12 x flopenrc
│       ├── execute execute_stage    2 x mux3, 2 x mux2, alu
│       ├── ex_mem em                6 x flopenrc
│       ├── mem_wb mw                5 x flopenrc
│       ├── mux2 writeback
│       └── hazard hazards
├── imem im
└── dmem dm
```

| 模块 | 职责 |
|---|---|
| `top` | 连接核心与存储器，并向测试平台引出 `PCF`、`ALUOutM`、`WriteDataM` 和 `MemWriteM` |
| `mips` | 通过 `Op`、`Funct` 和译码级控制信号连接控制器与数据通路 |
| `controller` | 在译码级对操作码和功能码字段译码 |
| `datapath` | 把各流水级、四组流水线寄存器和冒险单元连接在一起 |
| `fetch` | PC 寄存器、PC + 4 以及下一个 PC 的选择 |
| `decode` | 拆分指令字段、寄存器堆、符号扩展、分支目标计算和分支比较 |
| `execute` | 转发多路选择器、ALU，以及目的寄存器的选择 |
| `if_id`、`id_ex`、`ex_mem`、`mem_wb` | 四组流水线寄存器 |
| `hazard` | 产生转发选择、停顿和执行级清零信号，内部没有寄存器 |
| `flopenrc` | 带复位、使能和清零的寄存器，用于 PC 和流水线寄存器的每个字段 |

存储级没有单独的模块。数据通路把这一级的信号引到核心的端口上，`dmem` 位于核心之外。

## 核心与存储器

| `mips` 的端口 | 方向 | 含义 |
|---|---|---|
| `clk`、`reset` | 输入 | 公共时钟，以及高电平有效的同步复位 |
| `PCF` | 输出 | 正在取指的指令的字节地址 |
| `InstrF` | 输入 | 该地址处的指令字 |
| `ALUOutM` | 输出 | 数据地址 |
| `WriteDataM`、`MemWriteM` | 输出 | 存储数据和存储使能 |
| `ReadDataM` | 输入 | 从数据存储器读出的字 |

指令存储器和数据存储器各有 256 个字，都用 `A[9:2]` 索引。两者都是组合逻辑读取；数据存储器在上升沿写入。程序应使用 0 到 1020 之间按字对齐的字节地址。其余地址位不参与译码，超出范围的地址会落到范围内的某个字上。

[多周期处理器](article:ddca-lec-11)可以让一条指令在不同周期里重复使用同一个存储器和同一个 ALU。这里的五个流水级可能在同一个周期内同时工作，所以取指级和存储级使用各自的存储器，取指级和译码级也各有一个加法器，分别计算 PC + 4 和分支目标。

## 指令集

`Op` 和 `Funct` 均为十六进制。

| 指令 | `Op` | `Funct` | 操作 |
|---|---|---|---|
| `add rd, rs, rt` | 00 | 20 | `rd = rs + rt` |
| `sub rd, rs, rt` | 00 | 22 | `rd = rs - rt` |
| `and rd, rs, rt` | 00 | 24 | `rd = rs & rt` |
| `or rd, rs, rt` | 00 | 25 | `rd = rs \| rt` |
| `slt rd, rs, rt` | 00 | 2A | 按有符号数比较，`rs < rt` 时 `rd = 1`，否则为 0 |
| `addi rt, rs, imm16` | 08 | – | `rt = rs + sign_ext(imm16)` |
| `lw rt, imm16(rs)` | 23 | – | 把地址 `rs + sign_ext(imm16)` 处的字加载到 `rt` |
| `sw rt, imm16(rs)` | 2B | – | 把 `rt` 存储到地址 `rs + sign_ext(imm16)` |
| `beq rs, rt, imm16` | 04 | – | `rs` 等于 `rt` 时，转到 `PCPlus4D + (SignImmD << 2)` 继续执行 |

加减法的结果按 32 位回绕，没有溢出异常。这个子集由课程第 6、54、65、72 和 80–82 页幻灯片的示例所用到的指令组成。

## 控制信号

主译码器把操作码转换成控制信号。所有输出的默认值都是 0，因此某条指令用不到的信号是 0，而不是未知值。

| 指令 | `RegWrite` | `RegDst` | `ALUSrc` | `Branch` | `MemWrite` | `MemtoReg` | `ALUOp` |
|---|---|---|---|---|---|---|---|
| R 型 | 1 | 1 | 0 | 0 | 0 | 0 | 10 |
| `addi` | 1 | 0 | 1 | 0 | 0 | 0 | 00 |
| `lw` | 1 | 0 | 1 | 0 | 0 | 1 | 00 |
| `sw` | 0 | 0 | 1 | 0 | 1 | 0 | 00 |
| `beq` | 0 | 0 | 0 | 1 | 0 | 0 | 01 |
| 其他 | 0 | 0 | 0 | 0 | 0 | 0 | 00 |

ALU 译码器再结合 `ALUOp` 与功能码字段：

| `ALUOp` | `Funct` | `ALUControl` | ALU 运算 |
|---|---|---|---|
| 00 | 忽略 | 010 | 加 |
| 01 | 忽略 | 110 | 减。`beq` 在译码级比较，不使用这个结果 |
| 10 | 20 | 010 | 加 |
| 10 | 22 | 110 | 减 |
| 10 | 24 | 000 | 与 |
| 10 | 25 | 001 | 或 |
| 10 | 2A | 111 | 有符号小于则置 1 |
| 10 | 其他 | 010 | 结果不使用，`ALUValid` 为 0 |

`ALUValid` 用来弥补两个译码器之间的空隙。主译码器只看操作码，会允许所有 R 型指令字写寄存器，所以控制器要把两边的结果合并起来：

```systemverilog title="rtl/controller.sv"
// An unsupported R function, including a cleared instruction word, cannot write.
assign RegWriteD = RegWrite && ALUValid;
```

全零的指令字就属于这种情况：它不写寄存器，不写存储器，也不引发分支。正因为如此，流水线只要把 IF/ID 清零，就能把一条指令变成气泡。

控制信号全部在译码级产生，分别在不同的流水级使用：

| 信号 | 使用位置 | 为 1 时的作用 |
|---|---|---|
| `BranchD` | 译码级、冒险单元 | 当前指令是 `beq` |
| `RegDstE` | 执行级 | 目的寄存器是 `rd`，而不是 `rt` |
| `ALUSrcE` | 执行级 | ALU 的第二个操作数是 `SignImmE`，而不是寄存器的值 |
| `ALUControlE` | 执行级 | 3 位运算编码，见上表 |
| `MemWriteM` | 存储级 | 数据存储器写入 `WriteDataM` |
| `MemtoRegW` | 写回级 | `ResultW` 取加载的字，而不是 ALU 结果 |
| `RegWriteW` | 写回级 | 寄存器堆把 `ResultW` 写入 `WriteRegW` |

冒险单元还会读取 `RegWriteE`、`RegWriteM`、`RegWriteW`、`MemtoRegE` 和 `MemtoRegM`。如果想先了解没有流水线时这些控制信号的作用，可以看[单周期数据通路](article:ddca-lec-10)一文。

## RTL 与插图的命名对照

流水线信号名的最后一个字母表示该值在哪一级有效：F、D、E、M 或 W。对照图 7.58 阅读 RTL 时，请注意以下三处命名差异：

| 图中 | RTL 中 |
|---|---|
| ID/EX 两侧都标为 `RdE` | 寄存器之前是 `RdD`，之后是 `RdE` |
| `PC'` | `PCNextF` |
| IF/ID 的清零引脚 | `FlushD`，连接到 `PCSrcD` |

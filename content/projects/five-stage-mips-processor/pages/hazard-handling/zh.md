流水线在前面的指令尚未完成时，就会开始执行后面的指令。因此，一条指令可能需要还没有写入寄存器堆的值，也可能是从错误的地址取来的。这个处理器用三种办法应对：结果已经产生，就直接转发；结果还没有产生，就停顿等待；分支成立，就丢弃紧随其后取到的指令。

[数据冒险](article:ddca-lec-12)和[控制冒险](article:ddca-lec-12)两篇文章介绍了相关理论，本页说明 RTL 的具体做法。文中 C16 这样的周期编号对应 `sim/` 中仓库记录的波形。

## 不同间隔下的停顿周期

一次依赖的代价取决于三点：由哪类指令产生结果，由哪类指令使用结果，以及两者之间隔了几条指令。

| 产生结果的指令 | 使用结果的位置 | 间隔的指令数 | 停顿周期 | 数据来源 | 记录中的例子 |
|---|---|---|---|---|---|
| ALU 类指令 | ALU 操作数或存储数据 | 0 | 0 | `ALUOutM`，选择码 10 | `tb_data`，C4 |
| ALU 类指令 | ALU 操作数或存储数据 | 1 | 0 | `ResultW`，选择码 01 | `tb_data`，C5 |
| `lw` | ALU 操作数或存储数据 | 0 | 1 | `ResultW`，选择码 01 | `tb_data`，C13 至 C15 |
| `lw` | ALU 操作数或存储数据 | 1 | 0 | `ResultW`，选择码 01 | 无 |
| ALU 类指令 | `beq` | 0 | 1 | `ALUOutM` | `tb_branch`，C7 和 C8 |
| ALU 类指令 | `beq` | 1 | 0 | `ALUOutM` | `tb_branch`，C39 |
| `lw` | `beq` | 0 | 2 | 寄存器堆 | `tb_branch`，C16 至 C18 |
| `lw` | `beq` | 1 | 1 | 寄存器堆 | 无 |
| 以上任一 | 以上任一 | 2 条或更多 | 0 | 寄存器堆 | `tb_data`，C6 |

没有记录例子的两行由 `rtl/hazard.sv` 中的逻辑表达式推出。分支成立时，还要为被丢弃的指令多付出一个周期。计算 CPI 时用到的正是这些代价，方法可以参考[流水线性能分析](article:ddca-lec-12-supplement)；仓库本身没有给出 CPI 数据。

## 到执行级的转发

![执行级的操作数选择。由 ForwardAE 控制的三选一多路选择器从 RD1E、ResultW、ALUOutM 中选出 SrcAE。由 ForwardBE 控制的另一个多路选择器从 RD2E、ResultW、ALUOutM 中选出 WriteDataE，它既作为存储数据进入 EX/MEM，也送往 ALU 之前由 ALUSrcE 控制的多路选择器。](assets/execute-forwarding.svg "执行级的每个操作数各有一个转发多路选择器；存储数据在选择立即数之前引出 | 据仓库文档重绘")

`ForwardAE` 把 `RsE` 与存储级、写回级的目的寄存器作比较，`ForwardBE` 对 `RtE` 作同样的比较。

```systemverilog title="rtl/hazard.sv"
if (RsE != 5'd0 && RsE == WriteRegM && RegWriteM)
    ForwardAE = 2'b10;
else if (RsE != 5'd0 && RsE == WriteRegW && RegWriteW)
    ForwardAE = 2'b01;
else
    ForwardAE = 2'b00;
```

先检查存储级，是因为那里的指令更新。在 `tb_data` 的 C4，`add $2,$1,$1` 处于执行级，它前面的两条指令都要写 `$1`：较旧的值 3 在写回级，较新的值 7 在存储级。相加的结果是 14，说明两个操作数都来自存储级。

0 号寄存器从不参与匹配。对 `$0` 的写入最终会被忽略，如果把这个值转发出去就错了。`tb_data` 的 C24 检查了这种情况。

## 加载-使用互锁

加载指令处于存储级时，`ALUOutM` 上是它的地址；再过一个周期，加载到的字才出现在 `ResultW` 上。紧跟其后的指令会过早到达执行级，所以当加载指令在执行级、下一条指令在译码级时，冒险单元就要识别出这对指令：

```systemverilog title="rtl/hazard.sv"
// Keep the lecture's field comparisons, including their conservative stalls.
assign lwstall = MemtoRegE && ((RsD == RtE) || (RtD == RtE));
```

停顿一个周期之后，使用数据的指令进入执行级，加载指令恰好进入写回级，再由选择码 01 的转发送来数据。

这个条件是保守的：它同时比较译码级指令的两个寄存器字段，却不管这条指令是否真的要读它们。在 `tb_data` 的 C20，`lw $13,4($9)` 后面是 `addi $13,$0,21`。`addi` 只写 `$13`，流水线仍然停顿。这个表达式来自课程第 86 页幻灯片，测试平台也要求出现这次停顿。另外，停顿条件没有排除 0 号寄存器。这两点只会多花时间，不会改变任何结果。

## 译码级的分支

![译码级的分支电路。ForwardAD 在 RD1D 与 ALUOutM 之间选择，ForwardBD 在 RD2D 与 ALUOutM 之间选择。相等比较器输出 EqualD，BranchD 与 EqualD 相与得到 PCSrcD，用来控制 PC 多路选择器和 IF/ID 的清零。](assets/branch-resolution.svg "比较器有自己的转发多路选择器，分支目标并行计算 | 图源：项目仓库")

`beq` 在译码级判定。比较器的每个输入要么取寄存器堆的输出，要么取 `ALUOutM`：

```systemverilog title="rtl/hazard.sv"
// Slide 86. Only ALUOutM is wired back to the D comparator.
assign ForwardAD = (RsD != 5'd0) && (RsD == WriteRegM) && RegWriteM;
assign ForwardBD = (RtD != 5'd0) && (RtD == WriteRegM) && RegWriteM;
```

有两种情况这条通路帮不上忙：产生结果的指令还在执行级，结果尚未存入流水线寄存器；或者加载指令在存储级，`ALUOutM` 上只有地址。这两种情况下分支都必须等待：

```systemverilog title="rtl/hazard.sv"
// An E result is too early for D. A load in M still has only its address on ALUOutM.
assign branchstall =
    (BranchD && RegWriteE && ((RsD == WriteRegE) || (RtD == WriteRegE))) ||
    (BranchD && MemtoRegM && ((RsD == WriteRegM) || (RtD == WriteRegM)));
```

紧挨在分支前面的加载指令会两次满足这个条件，先是在执行级，然后是在存储级。到第三个周期，加载指令进入写回级，比较器在下降沿之后就能从寄存器堆读到新值。

分支成立时，PC 装入 `PCBranchD`，IF/ID 被清零，损失一条指令。这里没有延迟槽：分支成立时，紧随其后的指令不会执行。

## 停顿与冲刷的优先级

`StallF`、`StallD` 和 `FlushE` 都等于 `lwstall || branchstall`。它们与 `PCSrcD`、`reset` 一起，决定各寄存器在下一个上升沿的动作：

| 情况 | PC | IF/ID | ID/EX | EX/MEM 与 MEM/WB |
|---|---|---|---|---|
| 不停顿，`PCSrcD` = 0 | 装入 `PCPlus4F` | 装入取到的指令 | 装入 | 装入 |
| 停顿，`PCSrcD` 为任意值 | 保持 | 保持 | 清零，形成气泡 | 装入 |
| 不停顿，`PCSrcD` = 1 | 装入 `PCBranchD` | 清零，形成气泡 | 装入分支指令 | 装入 |
| `reset` = 1 | 0 | 0 | 0 | 0 |

最需要留意的是第二行。停顿期间 `PCSrcD` 没有被屏蔽，它可能是 0，可能是 1，在四值仿真中还可能是未知值。之所以仍然安全，只是因为流水线寄存器先检查使能，再检查清零。如果顺序相反，一个临时出现的 1 就会在操作数到达之前，把等待中的分支从 IF/ID 中抹掉。

## 等待加载数据的分支

分支测试程序中的这一段，正是用来检验上述优先级的：

```text title="tb/branch.hex（节选）"
20070004  //  44  addi $7,$0,4
8c080004  //  48  lw $8,4($0)       address 4 holds the value 9
11070002  //  52  beq $8,$7,2       address equals $7, load value differs
ac05000c  //  56  sw $5,12($0)      must store after the comparison resolves
```

所有过早出现的值都是 4：由更早的指令写入的 `$8` 旧值是 4，加载的地址也是 4，而 `$7` 同样是 4。只有加载到的字不同，它是 9。如果按提前得到的比较结果行动，处理器就会错误地执行一次分支转移。

![165 到 195 ns 的记录波形，依次为 clk、CmpAD、CmpBD、ForwardAD、StallD / FlushE 和 PCSrcD。CmpAD 在 190 ns 从 4 变为 9，PCSrcD 同时从 1 变为 0。CmpBD 和 PCSrcD 在 175 到 180 ns 之间为未知值。](assets/load-branch-trace.svg "由 Icarus Verilog 记录的波形：分支停顿期间 PCSrcD 为高，加载数据到达后变低 | 图源：项目仓库")

| 采样点 | 加载指令所在级 | 比较器 A | 比较器 B | `StallD` | `PCSrcD` | 下一个上升沿 |
|---|---|---|---|---|---|---|
| C16，171 ns | 执行级 | 4，`$8` 的旧值 | 4，转发自存储级 | 1 | 1 | PC 和 IF/ID 保持，ID/EX 清零 |
| C17，181 ns | 存储级 | 4，加载的地址 | 4，来自寄存器堆 | 1 | 1 | 与上一行相同 |
| C18，191 ns | 写回级 | 9，来自寄存器堆 | 4，来自寄存器堆 | 0 | 0 | 地址 56 的存储指令进入译码级 |

在 175 到 180 ns 之间，比较器 B 的输入是未知值，因为 `$7` 正处于写回级，要等到下降沿才会写入。这段时间 IF/ID 保持不变，所以未知值没有影响。最终分支不成立，程序顺序执行，存储指令把 33 写入字节地址 12，测试平台会检查这个结果。

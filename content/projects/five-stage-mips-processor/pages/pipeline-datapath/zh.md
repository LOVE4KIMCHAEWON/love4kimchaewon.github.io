处理器中最多同时有五条指令。一条指令之后还要用到的每个值都必须跟着它一起前进，所以数据通路在每个级间边界上用寄存器保存这些值。这些寄存器全部在时钟上升沿装入新值。

寄存器堆是个例外：它在下降沿写入，也就是在周期的中间。写回级和译码级如何配合，就取决于这一个决定。

![五个流水级的框图。PCSrcD 和 PCBranchD 从译码级回到取指级；ALUOutM 从存储级回到译码级的比较器和执行级的操作数；ResultW 从写回级回到译码级的寄存器堆和执行级的操作数。](assets/datapath.svg "数据从左向右经过各组寄存器；三条向左的连线是分支判定、ALUOutM 和 ResultW | 图源：项目仓库")

## 各级的工作

| 流水级 | 模块 | 一个周期内的工作 |
|---|---|---|
| 取指（F） | `fetch`、`imem` | 读取 `PCF` 处的指令，计算 `PCPlus4F`，选择下一个 PC |
| 译码（D） | `decode`、`controller` | 读两个寄存器，扩展立即数，产生控制信号，计算 `PCBranchD`，比较 `beq` 的操作数 |
| 执行（E） | `execute` | 选择转发后的操作数，执行 ALU 运算，选择目的寄存器 |
| 存储（M） | `dmem` | 读取 `ALUOutM` 处的字；存储指令在结束本周期的时钟沿把 `WriteDataM` 写到该地址 |
| 写回（W） | `mux2`、`regfile` | 从 ALU 结果和加载的字中选出 `ResultW`，写入寄存器堆 |

加载指令会用到全部五级。在仓库记录的 `tb_data` 运行中，字节地址 44 处的 `lw $10,-4($9)` 是这样前进的：

| 周期 | 流水级 | 记录的值 |
|---|---|---|
| C11 | F | `PCF` 为 44 |
| C12 | D | 基址寄存器编号为 9，偏移量为 −4 |
| C13 | E | ALU 把偏移量与基址 20 相加，基址转发自写回级；`ALUOutE` 为 16 |
| C14 | M | `ALUOutM` 为 16。这是加载的**地址**，不是数据 |
| C15 | W | `ResultW` 为 15，即加载到的字，写入 `$10` |

C14 这一行解释了冒险逻辑中的很多设计：从存储级回到译码级和执行级的通路传送的是 `ALUOutM`，所以加载指令处于存储级时，这条通路上还没有加载到的数据。

## 流水线寄存器

| 寄存器组 | 数据字段 | 控制字段 | 宽度 | 上升沿的行为（未复位时） |
|---|---|---|---|---|
| IF/ID | `InstrF`、`PCPlus4F` | 无 | 64 位 | `StallD` 为 1 时保持；否则 `PCSrcD` 为 1 时清零；否则装入新值 |
| ID/EX | `RD1D`、`RD2D`、`SignImmD`、`RsD`、`RtD`、`RdD` | `RegWriteD`、`MemtoRegD`、`MemWriteD`、`ALUControlD`、`ALUSrcD`、`RegDstD` | 119 位 | `FlushE` 为 1 时所有字段清零；否则装入新值 |
| EX/MEM | `ALUOutE`、`WriteDataE`、`WriteRegE` | `RegWriteE`、`MemtoRegE`、`MemWriteE` | 72 位 | 总是装入新值 |
| MEM/WB | `ReadDataM`、`ALUOutM`、`WriteRegM` | `RegWriteM`、`MemtoRegM` | 71 位 | 总是装入新值 |

每个字段都是同一种寄存器 `flopenrc` 的一个实例，PC 也是如此。

```systemverilog title="rtl/flopenrc.sv"
always_ff @(posedge clk) begin
    if (reset)
        q <= '0;
    else if (en) begin
        // A disabled IF/ID bank holds a waiting branch, even if clear is high.
        if (clear)
            q <= '0;
        else
            q <= d;
    end
end
```

条件的先后顺序本身就是设计的一部分：先看复位，再看使能，最后看清零。[冒险处理](project:five-stage-mips-processor/hazard-handling)中有一个实际记录的例子：如果先检查清零再检查使能，一条正在等待的分支就会被丢弃。复位排在最前面，所以流水线停顿时复位同样有效。

ID/EX 保存的是寄存器堆原始的读出值 `RD1D` 和 `RD2D`，而不是分支比较器看到的转发值。执行级会自己完成转发；`RsE` 和 `RtE` 随指令一起前进，供冒险单元比较。

## 一个周期内的两个时钟沿

写回级和译码级在每个周期都共用寄存器堆。写回级在下降沿写入，译码级以组合逻辑方式读取，所以周期中间写入的值能赶上下一个上升沿，进入 ID/EX 寄存器。

```systemverilog title="rtl/regfile.sv"
always_ff @(negedge clk) begin
    if (!reset && WE3 && A3 != 5'd0)
        rf[A3] <= WD3;
end

assign RD1 = (A1 == 5'd0) ? 32'd0 : rf[A1];
assign RD2 = (A2 == 5'd0) ? 32'd0 : rf[A2];
```

![60 到 85 ns 的时序图。在 C6 周期，ResultW 为 14，目的寄存器是 2 号。RD1D 在 70 ns 的下降沿之前未知，之后变为 14。RD1E 从 75 ns 的上升沿开始保持 14。](assets/register-file-half-cycle.svg "tb_data 的 C6 周期：2 号寄存器在下降沿写入，并在同一周期内被读出；X 表示该寄存器还没有被写过 | 据仓库文档重绘")

图中的数值取自 `tb_data` 的记录波形。在 C6，`add $2,$1,$1` 处于写回级，`or $5,$2,$3` 处于译码级。在此之前 `$2` 从未被写过，所以读到的 14 只可能来自同一周期内的写入。测试平台检查的正是这一点。

因此，这个设计不需要从写回级到译码级的旁路。代价是新值在后半个周期才到达译码级，分支比较必须在剩下的时间内完成。这对时钟周期有多大影响，仓库没有给出测量结果。

0 号寄存器由硬件固定为 0：对它的写入会被忽略，读取总是返回 0。

## 选择下一个 PC

默认情况下，取指级继续取顺序的下一条指令，下一个 PC 是 `PCPlus4F`。如果译码级通过 `PCSrcD` 报告分支成立，下一个 PC 就是 `PCBranchD`，由译码级中单独的加法器按 `PCPlus4D + (SignImmD << 2)` 算出。`StallF` 为 1 时，无论 `PCSrcD` 是什么，PC 都保持不变。

## 复位

`reset` 高电平有效，是同步复位。它会清空流水线，但不会抹掉已经写入的结果。

| 状态 | `reset` 为 1 时 |
|---|---|
| PC 和全部四组流水线寄存器 | 在上升沿清零，停顿期间也不例外 |
| 寄存器堆 | 保留内容；在写回级等待的写入会在下降沿被阻止 |
| 数据存储器 | 保留内容；在存储级等待的写入会在上升沿被阻止 |
| 指令存储器 | 不受影响 |

复位之后从地址 0 开始执行。除 `$0` 以外，寄存器在被指令写入之前没有确定的值，所以程序不能假定它们是 0。

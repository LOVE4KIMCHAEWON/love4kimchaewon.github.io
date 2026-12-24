这个项目用 SystemVerilog 实现了一个 32 位、按序执行的五级流水线 MIPS 处理器。设计依据是 Harris & Harris《Digital Design and Computer Architecture》的图 7.58，也就是 [DDCA 课程](column:ddca)第 12 讲第 87 页幻灯片上的流水线处理器。

教材插图说明了有哪些模块和连线，却没有回答一个能工作的电路必须面对的全部问题：寄存器堆在哪个时钟沿写入？停顿和冲刷出现在同一周期时谁优先？复位到来时，已经走到流水线中途的存储指令怎么处理？本项目的 RTL 对这些问题给出了明确的答案，并用四个自检测试平台（testbench）在仿真中逐一核对。

![五个流水级 Fetch、Decode、Execute、Memory、Writeback 的框图，级间是 IF/ID、ID/EX、EX/MEM、MEM/WB 四组寄存器。PCSrcD 与 PCBranchD 从译码级回到取指级，ALUOutM 从存储级回到译码级和执行级，ResultW 从写回级回到译码级和执行级。](assets/datapath.svg "五个流水级、四组流水线寄存器和三条回送路径 | 图源：项目仓库")

## 实现了什么

源文件位于 `rtl/`，测试平台位于 `tb/`。

| 方面 | RTL 的行为 | 源文件 | 由谁检查 |
|---|---|---|---|
| 指令集 | `add`、`sub`、`and`、`or`、`slt`、`addi`、`lw`、`sw`、`beq` | `maindec.sv`、`aludec.sv`、`alu.sv` | `tb_decode`、`tb_data`、`tb_branch` |
| 五个流水级 | 取指（F）、译码（D）、执行（E）、存储（M）、写回（W），级间用四组上升沿寄存器隔开 | `datapath.sv`、`if_id.sv`、`id_ex.sv`、`ex_mem.sv`、`mem_wb.sv` | `tb_data`、`tb_branch`、`tb_reset` |
| 到执行级的转发 | 译码时读到的寄存器值已经过时，就改用 M 级或 W 级的结果作为 ALU 操作数和存储数据；两级都匹配时取较新的 M 级结果 | `hazard.sv`、`execute.sv` | `tb_data` |
| 加载-使用互锁 | 加载指令后面紧跟着需要该数据的指令时，停顿一个周期 | `hazard.sv` | `tb_data` |
| 分支判定 | `beq` 在译码级比较操作数并计算目标地址，两个操作数都可以从 M 级转发 | `decode.sv` | `tb_branch` |
| 分支互锁 | 分支紧跟在 ALU 类指令之后停顿一个周期，紧跟在加载指令之后停顿两个周期 | `hazard.sv` | `tb_branch` |
| 丢弃错误路径 | 分支成立时，清除紧随其后取到的那一条指令 | `if_id.sv`、`flopenrc.sv` | `tb_branch` |
| 复位 | 同步复位，高电平有效；清空流水线，并阻止尚未完成的寄存器写入和存储器写入 | `flopenrc.sv`、`regfile.sv`、`dmem.sv` | `tb_reset` |

## 值得关注的地方

- **提前判定分支会带来新的数据冒险。** 在译码级决定分支，可以把分支成立的代价压到只丢弃一条指令。但比较器需要操作数的时间也比 ALU 早了一级，所以译码级有一对独立的转发多路选择器，还有一套独立的互锁条件。
- **等待中的分支可能给出错误的判定。** 分支停在译码级时，比较器已经在用尚未就绪的操作数输出结果。设计没有屏蔽这个原始的 `PCSrcD`，而是依靠寄存器的优先级：PC 和 IF/ID 先检查使能，处于保持状态的寄存器既不接收新值，也不响应清零。[冒险处理](project:five-stage-mips-processor/hazard-handling)一页跟踪了一个有波形记录的例子：`PCSrcD` 在连续两个采样点都是 1，而最终答案是 0。
- **同一个周期内先写后读同一个寄存器。** 写回级在时钟下降沿写入，译码级在下一个上升沿到来之前读到新值，因此不需要从写回级到译码级的旁路。实际记录的时序见[流水线数据通路](project:five-stage-mips-processor/pipeline-datapath)。
- **RTL 可以对照插图阅读。** 25 个模块各占一个文件，流水线寄存器的每个字段都是单独的寄存器实例，信号名的后缀表示所在流水级：译码级的 `RsD`、执行级的 `RsE`、存储级的 `ALUOutM`。

## 范围与状态

本文档描述的版本是 2026 年 12 月 7 日的提交 `7c11063`。

- **已实现：** 上表中的九条指令和各项机制。取指级总是继续取顺序的下一条指令。
- **已测试：** 仅限仿真。仓库记录了四个测试平台在 Icarus Verilog（WebAssembly 构建）和 Verilator 上全部通过的结果，并附有 Icarus 生成的波形。
- **不支持：** 跳转指令、异常、中断和高速缓存。图 7.58 的下一个 PC 只有 `PCPlus4F` 和 `PCBranchD` 两个来源，所以这个设计本来就不包含跳转。列表之外的操作码或 R 型功能码既不写寄存器和存储器，也不会引发分支。
- **仓库中没有：** 综合脚本、时序报告、FPGA 工程和许可证文件。仓库没有给出任何时钟频率。

## 接下来读什么

| 如果你想 | 请看 |
|---|---|
| 运行测试平台，看到四行 `PASS` | [快速开始](project:five-stage-mips-processor/getting-started) |
| 单独运行一个测试平台、看懂输出和波形，或加载自己的程序 | [使用方法](project:five-stage-mips-processor/usage) |
| 查找模块、指令编码或控制信号 | [技术架构](project:five-stage-mips-processor/architecture) |
| 跟踪数据如何经过各级和流水线寄存器 | [流水线数据通路](project:five-stage-mips-processor/pipeline-datapath) |
| 理解转发、停顿和分支时序 | [冒险处理](project:five-stage-mips-processor/hazard-handling) |
| 了解测试了什么、没有测试什么 | [仿真与验证](project:five-stage-mips-processor/verification) |
| 查看限制、容易误解的现象和复用条件 | [常见问题](project:five-stage-mips-processor/faq) |

想先了解背后的理论，可以从[流水线基础](article:ddca-lec-12)读起，再看[数据冒险](article:ddca-lec-12)和[控制冒险](article:ddca-lec-12)。

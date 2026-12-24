## 一、实际的流水线
### 1、吞吐量
由于寄存器存在时序延迟
#### （1）非流水线
非流水线的实际消耗的总时间为 $T + S$ ，从而实际的吞吐量为 $Throughput = \frac{1}{T + S}$

![非流水线：Tput = 1 / (T + S)，两个寄存器之间是延迟 T ps 的逻辑](assets/20261206202354.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

#### （2）流水线
当存在流水线设计的是时候，这里首先取理想情况，所有的阶段延迟均相同的流水线设计，$T$ 取 $\frac{T}{k}$ ，当延迟不一样的时候，$T$ 为阶段延迟的最大值，即 $max(T_1, T_2,..., T_n)$ ，此时的
$$
Throughput = \frac{1}{T_{max} + S}
$$

![k 级流水线：Tput = 1 / (T/k + S)，每级逻辑延迟 T/k ps](assets/20261206202407.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

## 二、流水线设计
### 1、数据通路设计
#### （1）从单周期数据通路开始
#### （2）决定怎么拆分不同阶段
#### （3）加入流水线处理器从而拆分不同阶段
#### （4）设计如何在多阶段里传播数据信号
- 数据信号应该被存储在流水线寄存器
#### （5）确保每个阶段准确完成自己的行为
- 跨越不同阶段的控制线必须被正确处理
### 2、控制逻辑设计
#### （1）从单周期控制逻辑开始
#### （2）设计控制信号在多阶段里是如何被传播的
- 控制信号应该被存储在流水线寄存器
### 3、流水线寄存器
参考上一节内容的详细讲解，这里不重复赘述
#### （1）数据通路内部结构
所有流水线寄存器的资源只在某一阶段作用，不会重复使用

![数据通路分段与级间寄存器](assets/20261206203602.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

#### （2）控制信号

![五级流水线数据通路，控制信号 WB、M、EX 沿流水线寄存器传递](assets/20261206203727.png " | 图源：据 Patterson & Hennessy《Computer Organization and Design》（© 2004 Elsevier）改绘，经 ETH DDCA 幻灯片引用")

## 三、流水线设计里的问题
### 1、非理想的流水线
#### （1）操作是不相同的 not identical operation
所有的指令不会都使用相同的阶段，存在差异，有的指令会使某些阶段空闲出来

**解决方案：** 强制所有指令经过统一的流水线阶段，即使某些阶段不执行有效操作，也需要经过该阶段。
#### （2）子操作是不相同的 not uniform suboperation
不同阶段的需要的时间 / 延迟不同

**解决方案：** 所有流水线阶段使用统一的时钟，由最慢的流水线阶段决定时钟周期。
#### （3）操作不是独立的 not independent operation
指令不是互相独立的

**eg.**
```text
ADD x3, x1, x2
SUB x5, x3, x4
```
第二条指令需要第一条指令的计算结果 `x3`

**解决方案：** 正确处理指令间依赖（Inter-instruction Dependencies），例如使用：
- Forwarding / Bypassing（数据转发）
- Stall（流水线停顿）
- Branch Prediction（分支预测，针对控制依赖）
- Flush（流水线冲刷）
### **2、流水线设计的主要问题（Issues in Pipeline Design）**
#### **（1）平衡流水线各阶段的工作量（Balancing Work）**
决定流水线的级数（Pipeline Depth）\
决定每个阶段执行的操作\
尽可能均衡各阶段的延迟，提高吞吐量
#### **（2）保持流水线正确、连续、满载运行（Correct, Moving and Full）**
处理可能扰乱流水线正常运行的情况：

**处理指令依赖（Dependencies）：**\
数据依赖（Data Dependency）\
控制依赖（Control Dependency）

**处理硬件资源竞争（Resource Contention）：** 多条指令同时需要使用同一个硬件资源。\
**处理长延迟操作（Long-latency Operations）：** 某些操作需要多个时钟周期才能完成。
#### **（3）处理异常与中断（Exceptions and Interrupts）**
异常（Exception）：由指令执行引起的异常事件。\
中断（Interrupt）：通常由外部事件引起。

确保处理异常和中断时，处理器仍能维持正确的架构状态（Architectural State）。
#### **（4）进一步提高流水线吞吐量（Improving Pipeline Throughput）**
尽可能减少流水线停顿（Minimizing Stalls）。

### 3、流水线停顿 Stalls
#### （1）什么是停顿？
流水线停止移动
#### （2）为什么会出现停顿？
参考上一条里的指令依赖、硬件资源竞争、延迟操作

## 四、**处理资源竞争（Handling Resource Contention）**
当一条指令在两个不同流水线阶段的时候，需要同一个资源
### 1、 **消除资源竞争（Eliminate the Cause of Contention）**
复制资源或者提升吞吐量
#### （1）方法
##### ① 把指令存储器和数据存储器分开
在上一章的内容里他们使用同一个存储器
##### ② 增加硬件端口
给存储器加入多个读写端口
#### （2）**代价：**
增加硬件面积、功耗及设计复杂度。
### 2、**检测资源竞争并暂停流水线（Detect and Stall）**
当检测到多个流水线阶段竞争同一个硬件资源时，暂停其中一个阶段（Stall），让另一个阶段优先使用该资源。
#### （1）方法
- 在经典顺序执行流水线中，通常优先让较早进入流水线的指令继续执行。
- 例如，当 IF 和 MEM 同时需要访问单端口存储器时，优先让 MEM 执行，暂停 IF。
#### （2）**代价：**
产生流水线停顿，增加 CPI，降低吞吐量。
### 3、例子：存储器的半周期设计
重新设计时钟，给他设计出来半周期，前半周期写入后半周期读取，这样就能在一个周期全部完成。\
严格来说，不是前半周期只能写、后半周期才能读，而是设计保证了后半周期可以读取到更新后的数据。

![寄存器堆在同一周期内先写后读，六条指令的流水线图用红线标出 WB 到 ID 的先后](assets/20261206211815.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

#### （1）**一种实现方法：利用时钟的两个边沿**
流水线寄存器使用上升沿周期时钟，但是使用下降沿写入

![时钟波形：0 到 100 ps 为 First Half，准备写入数据；100 ps 下降沿写入；100 到 200 ps 为 Second Half，读取更新后的数据](assets/20261206212338.png)

#### （2）**电路上可以用 D Flip-Flop实现：**

![下降沿触发的 DFF，输出 Q 经 MUX 按 Read Address 选出 Read Data](assets/20261206212537.png)

#### （3）**Verilog 实现**
写入部分：
```text
always @(negedge clk) begin
	if (write_enable)
		registers[write_addr] <= write_data;
end
```
读取部分：
```text
assign read_data1 = registers[read_addr1];
assign read_data2 = registers[read_addr2];
```

##### ④ **代价：**
要么寄存器足够快，要么周期变长

## 五、处理数据依赖
### 1、数据依赖类型
#### （1） **流依赖（Flow Dependence / RAW）**
Read After Write，写后读，和上一条的存储器的半周期设计类似。
$$
\begin{aligned} \textcolor{#D97706}{r_3}&\leftarrow r_1+r_2\\ r_5&\leftarrow\textcolor{#D97706}{r_3}+r_4 \end{aligned}
$$

后一条指令需要读取前一条指令产生的计算结果：
- 属于真正的数据依赖（True Data Dependence）。
- 依赖的是数据的值（Value），而不是寄存器名称。
- 必须遵守这种依赖关系，后面的指令不能在所需数据尚未产生时完成相关计算。
#### （1） **反依赖（Anti Dependence / WAR）**
Write After Read，读后写。
$$
\begin{aligned} r_3&\leftarrow\textcolor{#D97706}{r_1}+r_2\\ \textcolor{#D97706}{r_1}&\leftarrow r_4+r_5 \end{aligned}
$$

后一条指令需要写入前一条指令需要读取的寄存器：
- 必须确保前一条指令读取旧值之后，后一条指令才能覆盖该值。
- 属于名称依赖（Name Dependence），不是真正的数据依赖。
- 产生原因是架构寄存器（Architectural Registers）的数量有限，需要重复使用寄存器。
#### （3） **输出依赖（Output Dependence / WAW）**
Write After Write，写后写。
$$
\begin{aligned} \textcolor{#D97706}{r_3}&\leftarrow r_1+r_2\\ \textcolor{#D97706}{r_3}&\leftarrow r_6+r_7 \end{aligned}
$$

两条指令需要写入同一个目标寄存器：
- 必须确保最终保留的是后一条指令的计算结果。
- 属于名称依赖（Name Dependence），不是真正的数据依赖。
- 同样是由于架构寄存器数量有限而产生的。
### 2、**如何检测依赖**
#### （1）互锁 Interlocking
在流水线处理器里检测指令的依赖性
#### （2） 计数板 Scoreboarding
给 Register File 中的每个寄存器增加一个 Valid Bit。
- `Valid = 1`：寄存器数据可用。
- `Valid = 0`：有尚未完成的指令需要写入该寄存器。
- ID 阶段检查当前指令的源寄存器和目标寄存器是否均为 Valid。
- 如果全部 Valid，则继续执行；否则 Stall。

**优点：** 硬件设计简单，每个寄存器只需要额外增加 1 bit。

**缺点：** 检测机制过于保守，可能因为名称依赖产生不必要的 Stall。

#### （3） **组合依赖检测逻辑 Combinational Dependence Check Logic**
通过组合逻辑电路，比较当前 ID 阶段指令的源寄存器编号与后续流水线阶段指令的目标寄存器编号。

如果匹配且后续阶段的指令需要写入该寄存器，则存在 RAW 依赖。

优点：在经典五级顺序流水线中，不需要因为 WAR 和 WAW 而 Stall。

缺点：硬件逻辑较为复杂，随着流水线深度和宽度的增加，检测电路也会变得更加复杂。

**为什么只有 RAW 存在依赖？**\
**① RAW**
```text
ADD r3, r1, r2
SUB r5, r3, r4
```

![RAW：SUB 在 C3 的 ID 读取 r3，ADD 在 C5 的 WB 才写入，先读取，后写入](assets/20261207034437.png)

程序要求先写后读，但流水线实际发生的是先读后写。

因此，如果不进行额外处理，SUB 就会读取旧的数据。

**需要 Stall 或 Forwarding**

**② WAR**
```text
ADD r3, r1, r2
SUB r1, r4, r5
```

![WAR：ADD 在 C2 的 ID 读取 r1，SUB 在 C6 的 WB 才覆盖 r1，顺序正确](assets/20261207034534.png)

程序要求先读后写，而流水线本身就保证了先读后写。

因为读取发生在 ID 阶段，写入发生在 WB 阶段。后一条指令不可能在这种顺序流水线中提前写回，覆盖前一条指令尚未读取的数据。

**不需要 Stall。**

**③ WAW**
```text
ADD r3, r1, r2
SUB r3, r4, r5
```

![WAW：ADD 在 C5 写入 r3，SUB 在 C6 写入 r3，按程序顺序写入](assets/20261207034600.png)

由于所有指令都在 WB 阶段写回，并且指令按照程序顺序经过流水线，因此写回顺序不会颠倒。

**不需要 Stall。**

### 3、检测到依赖后的方法
通常在检测到指令之间的依赖关系时，所需的数据尚未准备好。

有两种处理方案：
#### **（1） 流水线停顿（Stalling）**

检测到数据依赖后，立即暂停存在依赖的指令，使其在 Decode 阶段等待，直到所需数据被写回 Register File。

缺点：可能产生不必要的 Stall，降低流水线吞吐量。

#### **（2） 数据转发 / 旁路（Data Forwarding / Bypassing）**

**核心思想：** 数据已经产生，并不意味着必须等到数据写回 Register File 后才能使用。

通过增加额外的数据通路（Forwarding Paths）和依赖检测逻辑（Dependence Check Logic），直接将生产者指令（Producer Instruction）的计算结果传递给消费者指令（Consumer Instruction）。

![不使用 Forwarding 时要等数据写回 Register File 才能读取；使用 Forwarding 时 ALU 的结果直接提供给消费者指令](assets/20261207035802.png)

优点：
- 指令不必一直停留在 ID 阶段，可以继续推进到真正需要数据的阶段。
- 只在必要时进行 Stall。
- 减少流水线停顿，提高吞吐量。
### 4、处理数据依赖的实现方法
#### （1）流水线停顿 Stalling
让存在依赖的指令停留在 ID 阶段，直到所需数据可用。

**硬件实现：**

![流水线停顿的数据通路：Dependence Detection Logic 输出 StallF、StallD 和 FlushE](assets/20261207044055.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

##### ① 禁止 PC 更新。
##### ② 禁止 IF/ID 流水线寄存器更新。
##### ③ 向 EX 阶段插入 Bubble（无效指令）。
##### ④ 允许后续阶段的指令继续执行。

对应的硬件控制信号：

![控制信号表：StallF、StallD、FlushE、ForwardAE、ForwardBE、MemtoRegE 的位宽、方向和作用](assets/20261207044401.png)

 这些信号建议看完数据转发再来一起看；\
 后面会提到 Load-use Hazard。
#### （2）**编译时处理 Compile-time Detection and Elimination**
在软件层面通过编译器重新调度指令，在存在依赖的指令之间插入独立指令或 NOP，使所需数据在读取时已经可用

![add 与 and 之间插入两条 nop 的流水线时序图，add 在第 5 周期写回 \$s0，and 在同一周期读出](assets/20261207040646.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

#### （3）数据转发 Data Forwarding / Bypassing
不必等待数据写回 Register File，而是在计算结果产生后，直接通过额外的数据通路将结果传递给需要该数据的指令。

![五个流水线阶段的方框图，一条蓝色路径从 MEM 回到 EX，一条绿色路径从 WB 回到 EX](assets/20261207041144.png)

##### ① 实现思路：

![四条指令的流水线时序图，\$s0 在第 4 周期转发给 and，在第 5 周期转发给 or，sub 在第 5 周期从寄存器堆读出](assets/20261207041205.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

第一条 `add` 指令产生的 `$s0` 在 EX 阶段结束时就已经计算完成。后续三条指令虽然都依赖 `$s0`，但由于进入流水线的时间不同，获取数据的方式也不同。
- **第二条指令（and）：** 在第 4 个时钟周期，从 EX/MEM 流水线寄存器直接将结果转发至 ALU 的输入端。
- **第三条指令（or）：** 在第 5 个时钟周期，从 MEM/WB 流水线寄存器直接将结果转发至 ALU 的输入端。
- **第四条指令（sub）：** 在第 5 个时钟周期，利用 Register File 的半周期读写机制，前半周期由 `add` 写入数据，后半周期由 `sub` 在 ID 阶段读取数据。

**根据消费者指令需要数据的时间，从流水线中保存最新有效数据的位置获取数据，而不必统一等待 WB 阶段完成。**

注意一下这里用了另一种写法：

![五个阶段对应的硬件：IF 为 IM，ID 为 RF，EX 为 ALU，MEM 为 DM，WB 为 RF，ID 和 WB 使用同一个 Register File](assets/20261207041353.png)

##### ② 数据通路实现
硬件实现需要增加数据转发通路、MUX 和依赖检测控制逻辑。

![数据转发的数据通路：红线从 MEM 阶段、黄线从 WB 阶段回到 ALU 输入端的 MUX](assets/20261207041851.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

直接把输出端口和输入端口连接起来，再通过依赖检测逻辑控制 MUX 去选择输入数据

##### ⑥ 数据转发的控制逻辑 Forwarding Control Logic
数据可以从 MEM 或 WB 阶段转发到 EX 阶段。

**6.1 触发 Forwarding 的条件**
- 当前 EX 阶段指令的源寄存器与 MEM 或 WB 阶段指令的目标寄存器相同。
- 对应阶段的 `RegWrite = 1`，即该指令确实需要写回寄存器。
- 源寄存器不是 `$0`（MIPS 中恒为 0 的寄存器）。

**6.2 Forwarding 的优先级**\
如果 MEM 和 WB 阶段的目标寄存器都与 EX 阶段的源寄存器匹配，则优先选择 MEM 阶段的数据，因为 MEM 阶段的指令比 WB 阶段的指令更新。

**6.3 硬件控制信号**\
ALU 的两个输入端分别由 `ForwardAE` 和 `ForwardBE` 控制。

![ForwardAE 控制的 MUX：00 选 ID/EX，10 选 EX/MEM，01 选 MEM/WB，输出接 ALU](assets/20261207042402.png)

![控制信号值表：00 为 ID/EX，01 为 MEM/WB，10 为 EX/MEM](assets/20261207042413.png)

**6.4 控制逻辑伪代码（Pseudocode）**
```text
# forward from Memory stage
if (rsE != 0 AND rsE == WriteRegM AND RegWriteM)
    ForwardAE = 10
  
# forward from Writeback stage
else if (rsE != 0 AND rsE == WriteRegW AND RegWriteW)
    ForwardAE = 01
  
# no forwarding
else
    ForwardAE = 00
```

`ForwardBE` 的控制逻辑相同，只需将 `rsE` 替换为 `rtE`

![变量表：rsE、rtE、WriteRegM、WriteRegW、RegWriteM、RegWriteW 的含义](assets/20261207042848.png)

#### （4）Load-use Hazard 加载使用危害
数据转发存在局限性，Forwarding 无法解决所有 RAW 数据危害。

##### ① 例如：
```text
lw  $s0, 40($0)
and $t0, $s0, $s1
or  $t1, $t4, $s0
sub $t2, $s0, $s5
```

![lw 之后的 and 在第 4 周期停顿一次，\$s0 在第 5 周期从 WB 转发到 EX 的时序图](assets/20261207043847.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

由于 `lw` 指令直到 MEM 阶段结束才获得数据，而下一条 `and` 指令在同一周期的 EX 阶段就需要该数据，因此必须 Stall 一个周期，再进行 Forwarding。

![lw 与 and 的时序图：and 在 C4 Stall 一个周期，数据从 MEM 转发到 C5 的 EX](assets/20261207043544.png)

**提示：**\
这里完全可以靠编译器优化改变指令执行顺序，参考上文，不必强行停顿

### 5、控制依赖
#### （1）概念
控制依赖是一种特殊的数据依赖，即对 PC（Program Counter）的依赖。

流水线需要在每个时钟周期获取下一条指令，但是下一条指令的地址可能取决于之前指令的执行结果。

对于 MIPS：
- 非控制流指令（Non-control-flow Instruction）：下一条指令的地址通常为 `PC + 4`。
- 控制流指令（Control-flow Instruction）：下一条指令的地址取决于跳转目标和分支条件。

由于流水线在分支指令尚未执行完成时就需要继续取指，因此可能获取错误的指令，产生**控制灾害（Control Hazard）**。
#### （2）分支预测
在分支指令的结果尚未确定时，预测下一条指令的地址，并继续执行流水线。

最简单的分支预测方法：

**Always Not Taken（始终预测不跳转）**

预测下一条指令的地址为 `PC + 4`。

如果预测正确，流水线正常执行；如果预测错误，则需要将错误路径上的指令全部作废（Flush 流水线冲刷），并从正确的地址重新取指

**数据通路实现：**\
在 ALU 右上方可以看到一个分支预测器，具体讲解去看 LEC 11 的分支指令。

![带有依赖检测逻辑的五级流水线数据通路，底部的检测逻辑输出 StallF、StallD、FlushE、ForwardAE 和 ForwardBE](assets/20261207050914.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

**eg. beq 指令**

![beq 在 C4 的 MEM 确定结果，and、or、sub 被冲刷，C5 取正确指令](assets/20261207045748.png)

如果在 MEM 阶段确定了分支预测出错，则需要冲刷三条指令

![beq 在 MEM 阶段确定跳转，红框内的 and、or、sub 三条指令被 Flush，随后取 slt](assets/20261207045958.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

**分支预测错误惩罚（Branch Misprediction Penalty）：** 预测错误所造成的额外周期开销。在课件的这个例子中，体现为被 Flush 的指令数量。

#### （3）提前分支判断（Early Branch Resolution）
##### ① 概念：
为了减少 Branch Misprediction Penalty，可以将分支判断从 MEM 阶段提前到 ID 阶段。

![原来在 MEM 确定分支结果，Flush 3 instructions；提前到 ID 后，Flush 1 instruction](assets/20261207051136.png)

##### ② 硬件实现
在 ID 阶段增加：
- 分支条件比较电路（Branch Condition Comparator）。
- 分支目标地址计算电路（Branch Target Address Calculation）。

![提前分支判断的数据通路，红圈标出 ID 阶段新增的比较器和分支目标地址加法器](assets/20261207050157.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

##### ③ **优点：**
减少分支预测错误惩罚，降低平均 CPI，减少 Flush 的指令数量

##### ④ **缺点：**
增加硬件成本，可能增加 ID 阶段延迟，可能延长 Clock Period

提前分支判断不一定能够提高整体性能，需要结合性能公式判断：
$$
\text{CPU Time} =\text{IC}\times\text{CPI}\times T_{\text{cycle}}
$$

##### ⑤ 更复杂的提前分支预测电路

![比较器前增加两个 MUX，红线把 MEM 阶段的 ALUOutM 转发到 ID 阶段](assets/20261207051814.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

在 ID 阶段的 Equality Comparator 前面增加两个 MUX，使分支比较电路的两个操作数可以来自 Register File，也可以来自 MEM 阶段的 `ALUOutM`

![新增信号表：ForwardAD 和 ForwardBD 控制分支比较器的两个输入](assets/20261207051849.png)

这和之前 `ForwardAE`、`ForwardBE` 的设计思想完全一样，只不过转发的目的地从 EX 变成了 ID。

##### ⑤ 提前分支预测的缺陷：
考虑到指令
```text
add $s0, $s1, $s2
beq $s0, $s3, target
```
即使增加了 MEM → ID 的 Forwarding，也需要等待一个周期。

![add 之后的 beq：ID 在 C3 等待一个周期，C4 经 Forward 得到数据后比较](assets/20261207052428.png)

再考虑另一个指令
```text
lw $s0, 40($0)  
beq $s0, $s3, target
```

![lw 之后的 beq：ID 在 C3、C4 等待两个周期，C5 从 RF 读取数据后比较](assets/20261207052536.png)

需要停顿两个周期

#### （4）转发和停顿的硬件控制
##### ① Verilog 实现
```text
// Forwarding logic:
assign ForwardAD = (rsD != 0) & (rsD == WriteRegM) & RegWriteM;
assign ForwardBD = (rtD != 0) & (rtD == WriteRegM) & RegWriteM;

// Stalling logic:
assign lwstall = ((rsD == rtE) | (rtD == rtE)) & MemtoRegE;

assign branchstall = (BranchD & RegWriteE &
                     (WriteRegE == rsD | WriteRegE == rtD))
                     |
                     (BranchD & MemtoRegM &
                     (WriteRegM == rsD | WriteRegM == rtD));

// Stall signals:
assign StallF = lwstall | branchstall;
assign StallD = lwstall | branchstall;
assign FLushE = lwstall | branchstall;
```
**新增信号：**

![信号表：ForwardAD、ForwardBD、BranchD、branchstall、MemtoRegM 的作用](assets/20261207052657.png)

**触发 Branchstall 的情况**

参考提前预测分支的缺陷部分：
- ID 阶段的分支指令依赖 EX 阶段尚未产生的计算结果。
- ID 阶段的分支指令依赖 MEM 阶段尚未完成的内存读取结果。
### 6、完全体流水线处理器设计

![带有完整冒险处理的五级流水线数据通路，ID 阶段有相等比较器和两个转发选择器，底部的检测逻辑产生全部转发与停顿信号](assets/20261207052903.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

包含全部灾害处理、不跳转分支预测、提前分支预测、数据转发、停顿
### 7、更高级的分支预测
为了进一步提高流水线性能，需要提高分支预测的准确率，从而减少 Flush 发生的次数。

**（1）静态分支预测（Static Branch Prediction）**

根据分支指令本身的特征进行预测，不依赖运行时的历史信息。

例如，向后跳转的分支（Backward Branch）通常出现在循环中，因此可以预测其发生跳转。

**（2）动态分支预测（Dynamic Branch Prediction）**

根据分支指令过去的执行结果，预测未来的分支行为。

**（3）高级分支预测（Advanced Branch Prediction）**

现代处理器采用更加复杂的分支预测技术，甚至可以使用简单的机器学习算法，例如感知机（Perceptron）。

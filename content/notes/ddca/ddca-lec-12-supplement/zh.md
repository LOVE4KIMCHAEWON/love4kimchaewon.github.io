## 一、流水线的性能计算（Pipelined Performance）

### 1、平均 CPI 的计算

理想单发射流水线在稳定运行时 CPI = 1，但 Stall 和 Flush 会增加额外周期。

$$
\text{CPI}_{avg}=\sum_{i=1}^{n}f_i\text{CPI}_i
$$

其中 $f_i$ 为对应指令类型在程序中的占比。

例子：假设每次 Stall 或 Flush 损失一个周期。

| 指令类型 | 占比 | 发生 Stall / Flush 的概率 | 平均 CPI |
| --- | ---: | ---: | ---: |
| Load | 25% | 40% | 1.4 |
| Store | 10% | 0% | 1 |
| Branch | 11% | 25% | 1.25 |
| Jump | 2% | 100% | 2 |
| R-type | 52% | 0% | 1 |

$$
\text{CPI}_{lw}=1\times0.6+2\times0.4=1.4
$$

$$
\text{CPI}_{beq}=1\times0.75+2\times0.25=1.25
$$

$$
\begin{aligned}
\text{CPI}_{avg}&=0.25(1.4)+0.10(1)+0.11(1.25)+0.02(2)+0.52(1)\\
&=1.1475\approx1.15
\end{aligned}
$$

补充归纳：如果各类额外周期可按题设直接相加，则可以使用：

$$
\text{CPI}_{avg}=1+\sum_i f_i p_i s_i
$$

- $p_i$：该类指令触发 Stall 或 Flush 的概率。
- $s_i$：每次事件造成的额外周期数。

### 2、时钟周期的计算（Clock Cycle Time）

最终的五级 MIPS 流水线：

![最终五级流水线数据通路，P101](assets/p101.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

包含 Forwarding、Stalling、Always Not Taken 和 Early Branch Resolution。

时钟周期由最慢的时序路径决定。根据的五条代表性路径：

$$
\begin{aligned}
T_{IF}&=t_{pcq}+t_{mem}+t_{setup}\\
T_{ID}&=2(t_{RFread}+t_{mux}+t_{eq}+t_{AND}+t_{mux}+t_{setup})\\
T_{EX}&=t_{pcq}+2t_{mux}+t_{ALU}+t_{setup}\\
T_{MEM}&=t_{pcq}+t_{memwrite}+t_{setup}\\
T_{WB}&=2(t_{pcq}+t_{mux}+t_{RFwrite})
\end{aligned}
$$

$$
T_c=\max(T_{IF},T_{ID},T_{EX},T_{MEM},T_{WB})
$$

给出的元件延迟：

| 元件 | 符号 | 延迟（ps） |
| --- | --- | ---: |
| Register clock-to-Q | $t_{pcq}$ | 30 |
| Register setup | $t_{setup}$ | 20 |
| Multiplexer | $t_{mux}$ | 25 |
| ALU | $t_{ALU}$ | 200 |
| Memory read | $t_{mem}$ | 250 |
| Register file read | $t_{RFread}$ | 150 |
| Register file setup | $t_{RFsetup}$ | 20 |
| Equality comparator | $t_{eq}$ | 40 |
| AND gate | $t_{AND}$ | 15 |
| Memory write | $t_{memwrite}$ | 220 |
| Register file write | $t_{RFwrite}$ | 100 |

| 阶段              | 所列路径要求的最小时钟周期（ps） |
| --------------- | ----------------: |
| IF              |               300 |
| ID              |           **550** |
| EX              |               300 |
| MEM（P100 的写入路径） |               270 |
| WB              |               310 |

![各阶段时钟周期对比](assets/clock-period.png)

$$
T_c=T_{ID}=2(150+25+40+15+25+20)=550\text{ ps}
$$

**为什么 ID 和 WB 要乘以 2？**

Register File 采用前半周期写入、后半周期读取的设计。课件中的相关时序路径必须在半个周期内完成。例如 ID 路径需要 275 ps：

$$
\frac{T_c}{2}\geq275\text{ ps}\quad\Rightarrow\quad T_c\geq550\text{ ps}
$$

注意：MEM 公式列出的是写入路径；若另外考虑同样寄存器开销的读取路径，则为 $30+250+20=300$ ps，仍不改变本例的最大值。以上公式对应课件的数据通路，并非所有 CPU 通用的固定公式。

### 3、程序执行时间（Execution Time）

$$
T_{CPU}=IC\times\text{CPI}_{avg}\times T_c
$$

假设程序包含 1000 亿条指令：

$$
T_{CPU}=100\times10^9\times1.15\times550\times10^{-12}\approx63\text{ s}
$$

| 微架构 | 执行时间（s） | Speedup（以 Single-cycle 为基准） |
| --- | ---: | ---: |
| Single-cycle | 95 | 1.00 |
| Multicycle | 133 | 0.71 |
| Pipelined | 63 | 1.51 |

![三种 MIPS 微架构执行时间对比](assets/execution-time.png)

$$
\text{Speedup}=\frac{T_{old}}{T_{new}}=\frac{95}{63}\approx1.51
$$

五级流水线并不意味着实际性能提高五倍。流水线寄存器开销、阶段延迟不均衡、Stall、Flush 和新增控制逻辑都会限制性能。

>课件中将最后一列称作 Normalized Execution Time，但数值实际是 Speedup（基准时间除以对应执行时间）。这里保留数值并明确其含义。

## 二、数据依赖处理方法的补充

### 1、六种处理 RAW（Flow Dependence）的基本方法：

| 方法 | 核心思想 |
| --- | --- |
| Stalling | 检测依赖并等待数据就绪 |
| Data Forwarding / Bypassing | 将已经产生的数据直接转发给消费者 |
| Compiler Scheduling | 编译时重排指令或安排等待间隔 |
| Out-of-Order Execution | 运行时优先执行独立指令 |
| Value Prediction | 预测所需数据，推测执行并验证 |
| Fine-Grained Multithreading | 利用等待时间执行其他线程的指令 |

前三种已经详细学习。后面主要展开软件与硬件调度的区别，以及细粒度多线程。WAR、WAW 在课件中的经典顺序流水线可通过按程序顺序读写避免冒险；更复杂的微架构需要另外处理。

## 三、软件与硬件指令调度

### 1、静态指令调度（Static Instruction Scheduling）

由编译器在编译时检测依赖、调整指令顺序。处理器按照编译器指定的顺序执行指令。

### 2、动态指令调度（Dynamic Instruction Scheduling）

由处理器硬件在运行时决定指令的执行顺序，可以在保证程序语义正确的前提下优先执行就绪的独立指令。

| | Static Scheduling | Dynamic Scheduling |
| --- | --- | --- |
| 调度者 | Compiler | Hardware |
| 调度时间 | Compile Time | Run Time |
| 运行时信息 | 难以准确获取 | 可以根据实际状态调度 |
| 硬件复杂度 | 通常较低 | 通常较高 |
| 适应能力 | 较弱 | 较强 |

### （3）静态指令调度的局限性

编译器难以提前知道：

- Variable-length Operation Latency（可变操作延迟）
- Memory Address（运行时内存地址）
- Branch Direction（实际分支方向）

可以通过 Profiling（程序性能剖析）估计运行时行为，辅助优化指令调度。

## 四、语义鸿沟与指令集转换
### 1、语义鸿沟（Semantic Gap）

高级语言（HLL）和 ISA 的指令、数据类型、寻址方式之间的差距。

![Semantic Gap，P112](assets/p112.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

| | Small Semantic Gap | Large Semantic Gap |
| --- | --- | --- |
| ISA | 较复杂的指令、数据类型、寻址模式 | 较简单的指令、数据类型、寻址模式 |
| HLL 到 ISA 的映射 | 相对容易 | 相对困难 |
| 优化负担 | 更多由硬件承担 | 更多由软件承担 |

这只是教学用的概念性权衡，而不是说简单 ISA 必然对应简单的现代微架构。

### 2、指令集转换（ISA Translation）

在外部 ISA 与内部实现 ISA（Implementation ISA）之间引入软件或硬件转换层，改变软件、转换器与硬件之间的优化负担。

![ISA Translation，P113](assets/p113.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

### 3、实际处理器案例

| 案例                   | 基本思想                                                     |
| -------------------- | -------------------------------------------------------- |
| Rosetta 2 / Apple M1 | 将 x86-64 程序转换为 Apple Silicon 可执行的代码                      |
| NVIDIA Denver        | 通过 Dynamic Code Optimization（DCO）将 ARM 指令转换为内部代码并进行运行时优化 |
| Transmeta            | 使用 Code Morphing Software 将 x86 指令转换为内部 VLIW 指令          |

![NVIDIA Denver 的动态代码优化，P116](assets/p116.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

![Transmeta 的 x86 到 VLIW 转换，P118](assets/p118.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组），引自 Klaiber，Transmeta 白皮书 2000")

核心思想：外部可见的 ISA 不必等于内部实现所使用的指令形式，转换层也可以承担指令重排和优化工作。

## 五、细粒度多线程（Fine-Grained Multithreading / FGMT）

### 1、基本思想

每个时钟周期从不同的线程获取指令，通过执行其他线程的指令掩盖当前线程的等待时间，提高流水线利用率。

课件采用的简化模型：同一个线程在流水线中最多只有一条指令；只有前一条指令完成后，才再次从该线程取指。

![五线程交替取指时序图](assets/fgmt-timeline.png)

*补充示意：假设五级单发射流水线、五个独立就绪线程，固定轮流取指，无其他停顿。同色表示相同线程。*

在这个模型下，不会出现同一线程的两条指令同时在流水线中产生数据或控制冒险，因此可以简化相应的检测和分支预测逻辑。

### 2、硬件实现

![FGMT 数据通路，P124](assets/p124.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

需要增加：

- 每个线程独立的 PC。
- 每个线程独立的 Register File / Architectural Register State。
- Thread Selection Logic（线程选择逻辑）。
- 相应的 MUX 和用于传递线程身份的控制信息。

多个线程可以共享流水线、ALU、Cache 和其他执行资源，而不需要为每个线程复制整套处理器。

![多线程流水线结构，P128](assets/p128.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组），原作者 Joel Emer")

图中多个 PC 和 GPR 代表独立线程上下文，Thread Select 用于选择当前线程。

### 3、优缺点

| 优点 | 缺点 |
| --- | --- |
| 利用其他线程填补原本的空闲周期 | 需要额外的线程上下文存储 |
| 提高整体吞吐量和流水线利用率 | 单线程取指频率下降 |
| 提高 Latency Tolerance | 增加线程选择控制逻辑 |
| 在课件简化模型中减少线程内部依赖检测和分支预测需求 | 线程数量不足时会出现空闲周期 |
| | 不同线程可能竞争 Cache 和 Memory，且共享内存访问仍可能需要依赖处理 |

**核心权衡：牺牲单线程性能，换取更高的整体吞吐量和延迟容忍能力。**

### 4、实际处理器案例

CDC 6600、Denelcor HEP 和 Sun Niagara 等多线程设计案例

![Fine-Grained Multithreading in HEP：100 ns 周期、8 个阶段的流水线结构图](assets/20261207054427.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

![Sun Niagara 多线程流水线，P129](assets/niagara-pipeline.svg " | 重绘示意图（据 Kongetira 等，IEEE Micro 2005，经 ETH DDCA 幻灯片引用）")

两篇参考论文：

![CDC 6600 与 Denelcor HEP 的细粒度多线程介绍，以及 Thornton 1964 和 Smith 1978 两篇论文](assets/20261207054527.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

## 六、GPU 中的细粒度多线程

### 1、Warp

NVIDIA GPU 的一个 Warp 由 32 个线程组成，共享指令流，对不同数据执行指令。

### 2、Warp Scheduling

GPU 可以交替调度不同 Warp。当一个 Warp 等待数据时，执行其他就绪 Warp，从而隐藏延迟。GPU 的这种调度方式与 FGMT 的核心思想相似，但不等于前面“一线程仅有一条在途指令”的简化 CPU 模型。

![GTX 285 的 Warp 交替执行与上下文存储，P133](assets/p133.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组），原作者 Kayvon Fatahalian")

### 3、GTX 285 的硬件参数

| 参数 | 课件中的 GTX 285 示例 |
| --- | ---: |
| Threads per Warp | 32 |
| Warps per Core（最大） | 32 |
| Thread Contexts per Core（最大） | 1,024 |
| Register Storage per Core | 64 KB |
| Core 数量 | 30 |

$$
30\times32\times32=30,720
$$

![GTX 285 整体结构，P134](assets/p134.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组），原作者 Kayvon Fatahalian")

注意：30,720 表示该示例可保留的最大线程上下文数量，并不意味着所有线程每个时钟周期都同时执行。以上参数也不是现代 GPU 的通用规格。

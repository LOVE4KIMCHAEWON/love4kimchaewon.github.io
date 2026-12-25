## 一、多周期的执行阶段 Multi-Cycle Execution
### 1、乱序完成 Out-of-Order Completion

![七条指令的时序图：第一条 DIV 在第 3 到第 10 周期执行，第 11 周期写回；后面有五条指令分别在第 5、6、7、9、10 周期写回](assets/out-of-order-completion.svg " | 重绘示意图（据 ETH Zürich DDCA 课程幻灯片）")

假设我们在第一行里创建一个错误，让除法的除数等于 0 ，那么这个时候这行代码就是错误的；

但是在乱序执行的时候，第一行错误的代码还没有算出来结果，后面的正确的代码已经执行完毕了，并且写入了寄存器；

实际上我们要求在发现错误的时候，不应该执行后面的过程，应该直接中断运行。
## 二、异常和中断 Exceptions and Interrupts
Exception 和 Interrupt 都会导致处理器暂停当前程序，转而执行相应的处理程序。
### 1、异常
由当前程序执行过程中产生的内部事件触发。

例如：
- Divide by Zero：除以零
- Arithmetic Overflow：算术溢出
- Undefined Opcode：非法指令
- Access Protection：非法访问
- Page Fault：缺页异常

Exception 通常与某一条具体指令相关。
### 2、中断
由当前程序之外的事件触发。

例如：
- 键盘输入
- I/O Device 请求服务
- System Timer 到期
- 硬件故障通知

Interrupt 通常不与当前正在执行的某条指令直接相关。
### 3、对比
|       | Exception    | Interrupt       |
| ----- | ------------ | --------------- |
| 来源    | 程序内部         | 外部事件            |
| 与指令关联 | 通常有关         | 通常无关            |
| 触发性质  | 通常同步         | 通常异步            |
| 处理时机  | 确认异常指令非推测性之后 | 合适的指令边界         |
| 示例    | Page Fault   | Timer Interrupt |

部分异常并不意味着程序本身写错了，例如 Page Fault 可以是正常的虚拟内存机制的一部分。
## 三、架构状态 Architectural State
**Architectural State（架构状态）** 是 ISA 定义的、对程序员可见的处理器状态。

主要包括：

![架构状态的三部分：Registers（R0 到 R5）、PC（0x0040）和 Memory（M\[0\] 到 M\[5\]）](assets/architectural-state.png)

与之相对的是 **Microarchitectural State（微架构状态）**。

|Architectural State|Microarchitectural State|
|---|---|
|Architectural Registers|Pipeline Registers|
|Program Counter|Reorder Buffer|
|Memory State|Branch Predictor|
|ISA-defined Status Registers|Register Alias Table|

ISA 规定程序运行之后应该得到什么结果，但并不规定处理器内部必须如何计算这些结果。

因此，CPU 可以在内部乱序执行，只要最终对外表现符合 ISA。
## 四、精确异常 Precise Exceptions
### 1、定义
**Precise Exception（精确异常）**：当处理器准备处理异常时，Architectural State 必须对应程序顺序执行中的一个明确指令边界。

假设第 $I_n$ 条指令产生一个需要在该指令处处理的异常：
1. 所有比 $I_n$ 更早的指令已经完成并提交。
2. 所有比 $I_n$ 更晚的指令都没有提交。
3. 对于需要重新执行故障指令的异常，故障指令本身也不应留下不完整的架构状态更新。

![五条指令按程序顺序排列：I1 和 I2 Committed，I3 的 DIV 为 Exception，I4 和 I5 Discard，I2 与 I3 之间有一条红色虚线](assets/precise-state-boundary.png)

精确状态的边界：已经提交的指令与尚未提交的指令可以被明确分开。

对于 Interrupt，则通常在两条指令之间建立这样的边界。
### 2、执行、完成、提交 Execute、Complete、Commit
|阶段|含义|
|---|---|
|Execute|执行运算|
|Complete|运算结束，结果已经可用|
|Commit / Retire|正式提交结果，使其成为架构状态|

一条指令可以已经 Complete，但尚未 Commit。

**已经算出结果，不代表这条指令已经正式生效。**
### 3、异常处理 Exception Handling
当最老的待提交指令发生异常时：
1. **检测异常**：发生异常的指令到达 ROB 头部。
2. **保证精确架构状态**：所有更旧的指令均已提交，异常指令及更新的指令尚未提交。
3. **清空流水线**：丢弃异常指令及其后续指令，撤销推测性状态。
4. **保存异常现场**：记录异常原因及相关 PC。
5. **转移控制流**：跳转至异常处理程序（Exception Handler）。
6. **处理异常**：由异常处理程序执行相应操作。
7. **恢复执行**：若异常允许恢复，则返回程序继续执行。
### 4、为什么需要精确异常？
- 保证 ISA 的执行语义。
- 方便程序调试。
- 方便异常恢复。
- 支持程序重新执行。
- 支持通过软件处理某些指令和事件。

例如，Load 指令发生 Page Fault，操作系统处理缺页之后，可以重新执行这条 Load，而不用担心后续指令已经修改了程序状态。

## 五、单周期和多周期里的精确异常
### 1、单周期 CPU
单周期处理器每个周期只执行一条指令。

由于不存在多条同时执行的指令，只要检测到异常时禁止错误指令的状态更新，并转入异常处理程序，就比较容易实现 Precise Exceptions。
### 2、多周期 CPU
多周期处理器虽然一条指令可能跨越多个周期，但通常仍然一次只处理一条指令。

因此，可以直接在 Control FSM 中增加异常处理状态。

![Fetch、Decode、Execute、Write Back 的循环；Decode 经 Illegal Opcode、Execute 经 OV 进入 Exception](assets/multicycle-exception-path.png)

在原有 Multi-Cycle FSM 上增加异常处理路径。
### 3、数据通路修改

![多周期处理器的控制状态机，用蓝色标出新增的 S12 Undefined、S13 Overflow 和 S14 MFC0](assets/multicycle-exception-fsm.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

增加了以下部件：

|Component|Function|
|---|---|
|EPC Register|保存异常相关的指令地址|
|Cause Register|保存异常原因|
|PC MUX 新增输入|选择 Exception Handler 地址|
|Overflow Signal|检测 ALU 溢出|
|EPCWrite|控制 EPC 写入|
|CauseWrite|控制 Cause 写入|

课程里的 Exception Handler 入口地址为 `0x80000180`，这个参考设计，各有不同。

发生异常时：

```text
EPC   ← Faulting Instruction PC
Cause ← Exception Code
PC    ← Exception Handler Address
```

`mfc0` 指令可以将 EPC、Cause 等特殊寄存器的内容读取到通用寄存器。

这里不需要重新设计整个 CPU，只需要在原来的 Datapath 和 Control FSM 上增加相应的控制路径。

## 六、流水线里的精确异常
流水线的问题在于，多条指令可以同时处于执行状态。

一个最简单的解决方案是：**让所有指令的执行阶段具有相同的延迟。**

![DIV、ADD、MUL 的时序图：ADD 在第 5 周期、MUL 在第 7 周期写回后等待提交，第 10 周期 DIV 异常，流水线清空，Handler 从第 11 周期开始取指](assets/exception-pipeline-flush.png)

这样指令就不会互相超越，Write Back 可以保持顺序。

但缺点非常明显：
- 所有指令的延迟由最慢的指令决定。
- ADD 可能明明一个周期就完成，却要等待八个周期。
- Memory Access 的延迟可能根本无法预先确定。

因此，这种方法会严重限制性能。

更好的解决方案：

1. Reorder Buffer（ROB）
2. History Buffer（HB）
3. Future Register File（FF）
4. Checkpointing

本节主要讲解 ROB，其余方案放在 Backup Slides 中。
## 七、重排序缓冲 Reorder Buffer
### 1、基本思想
**Reorder Buffer（ROB，重排序缓冲区）** 是用于跟踪尚未提交的指令，并保证指令按照程序顺序提交的硬件结构。

**核心思想：**\
允许指令乱序完成，但在正式更新架构状态之前，重新按照程序顺序排列。

![I-Cache、Decode 之后分到 ADD、MUL、DIV，结果进入 ROB，再经 In-order commit 更新 Arch. State](assets/rob-overview.png)

基本过程：
1. 指令 Decode 时，按照程序顺序分配 ROB Entry。
2. 指令在不同的 Functional Unit 中执行。
3. 指令执行完成后，将结果写入对应的 ROB Entry。
4. 等到这条指令成为 ROB 中最老的指令，且没有异常，再提交结果。
### 2、重排序结构 ROB Structure
ROB 通常使用 **Circular Queue（循环队列）** 实现。
- Head Pointer：指向最老的指令。
- Tail Pointer：指向下一个可分配的 Entry。

![八个条目排成一圈的循环队列：Head 指向条目 0，Tail 指向条目 5，条目 0 到 4 Occupied，5 到 7 Free](assets/rob-circular-queue.png)

如果 ROB 已满，前端必须暂停分配新指令，直到有 Entry 提交并释放。
### 3、重排序 Entry 里发生了什么？
|Field|Description|
|---|---|
|Valid|Entry 是否被占用|
|DestRegID|目标寄存器编号|
|DestRegVal|执行结果|
|Ready / Completed|指令结果是否已经产生|
|StoreAddr|Store 目标地址|
|StoreData|Store 写入数据|
|PC|指令地址|
|Exception|是否检测到异常|
|Control Bits|其他控制信息|

这是课程介绍的存放结果值的 ROB 设计，并不是所有现代处理器的 ROB 都必须包含上述数据字段。
### 4、ROB 如何解决前面的 DIV 问题？

```text
I1: DIV R4 ← R1, R2
I2: ADD R3 ← R1, R2
```

引入额外的 R 阶段：
- R：Completion，结果写入 ROB。
- W：Retirement，正式提交结果。

![DIV 在第 11 周期进入 R、第 12 周期 W；ADD 在第 5 周期进入 R，结果留在 ROB 中等待提交，第 13 周期 W](assets/rob-commit-timing.png)

ADD 在 Cycle 5 完成，DIV 在 Cycle 12 提交，ADD 在 Cycle 13 提交。假设每周期最多提交一条指令。

虽然 ADD 提前计算出了结果，但因为 DIV 位于 ROB Head，所以 ADD 无法提前提交。

假设 DIV 发生异常：

| ROB Entry | Instruction | Ready | Exception |
| --------- | ----------- | ----- | --------- |
| 0（Head）   | DIV         | Yes   | Yes       |
| 1         | ADD         | Yes   | No        |

此时直接丢弃异常指令及其后续尚未提交的指令，并跳转到 Exception Handler。

由于 ADD 没有正式修改 Architectural Register File，所以不需要撤销寄存器更新。
## 八、如何进入重排序缓冲区 How to Access ROB Results
引入 ROB 之后，又出现了一个新的问题。

```text
I1: MUL R3 ← R1, R2
I2: ADD R5 ← R3, R4
```

假设 I1 已完成，但还没有提交。

此时：
- Register File 中的 R3 仍然是旧值。
- ROB 中保存着新的 R3。
- I2 需要新的 R3 才能执行。

如果必须等待 I1 Commit，性能就会下降。

因此，需要允许后续指令直接读取 ROB 中尚未提交的结果。
### 1、Solution I: CAM

**Content Addressable Memory（CAM，内容寻址存储器）**

普通 Register File 是通过 Register ID 直接访问指定位置。

ROB 如果没有额外映射结构，就需要根据目标寄存器编号搜索 ROB 中的 Entry。

例如，查找最新的 R3：

|ROB Entry|Destination|Value|
|---|---|---|
|0|R3|20|
|1|R5|40|
|2|R3|60|
|3|R7|80|

这里应该读取 Entry 2，而不是 Entry 0，因为 Entry 2 是程序顺序中更新的 R3 定义。

CAM 的问题是需要并行比较多个 Entry，还需要选择正确的最新定义，随着 ROB 容量增大，硬件复杂度和访问开销也会上升。
### 2、Solution II: Indirection
**Indirection（间接寻址）**：不再搜索整个 ROB，而是直接记录某个寄存器当前对应的 ROB Entry。

![左边是 Register File / Mapping：R1、R2、R4 为 Valid，R3 的 Tag 为 2，R5 的 Tag 为 1；箭头分别指向右边 ROB 的条目 2（R3 = 60）和条目 1（R5 = 40）](assets/rob-indirection.png)

通过 Tag 直接找到当前需要的 ROB Entry，不必遍历整个 ROB。

访问过程：
1. 首先读取 Register File 或对应的映射结构。
2. 如果寄存器值有效，直接使用。
3. 如果寄存器当前对应一个未提交的结果，则读取 Tag。
4. 使用 Tag 定位 ROB Entry。
5. 如果结果 Ready，则读取；否则等待。

这种记录 Architectural Register 对应位置的结构，与 **Register Alias Table（RAT）** 的概念密切相关。

Intel Pentium Pro / Pentium III 就是相关设计实例。
## 九、寄存器重命名 Register Renaming
这一部分非常重要，也是从普通流水线进入乱序处理器的关键。
### 1、数据依赖回顾
| Dependence | Full Name         | 类型               |
| ---------- | ----------------- | ---------------- |
| RAW        | Read After Write  | True Dependence  |
| WAR        | Write After Read  | False Dependence |
| WAW        | Write After Write | False Dependence |
#### （1）RAW — True Dependence

```text
I1: ADD R3 ← R1, R2
I2: MUL R5 ← R3, R4
```

I2 必须使用 I1 的计算结果。

这种依赖是真实存在的，无法通过 Register Renaming 消除。
#### （2）WAR — Anti Dependence

```text
I1: ADD R3 ← R1, R2
I2: MUL R1 ← R4, R5
```

I1 需要读取旧的 R1，而 I2 需要写入新的 R1。

如果 I2 提前覆盖了 R1，就会导致 I1 读取错误的值。
#### （3）WAW — Output Dependence

```text
I1: MUL R3 ← R1, R2
I2: ADD R3 ← R5, R6
```

两条指令都写入 R3。

如果 I2 提前完成，而 I1 后完成并覆盖 R3，最终结果就会错误。

WAR 和 WAW 的产生并不是因为指令之间存在真正的数据传递，而是因为它们使用了相同的寄存器名称。
### 2、寄存器重命名的原理
假设以下指令：

```text
I1: MUL R3  ← R1, R2
I2: MUL R11 ← R3, R4
I3: ADD R3  ← R5, R6
I4: ADD R12 ← R3, R8
```

实际上存在两个完全不同的 R3：
- I1 产生的 R3，应该被 I2 使用。
- I3 产生的 R3，应该被 I4 使用。

![I1 的 MUL 写 R3，对应 ROB Entry 0（R3 version 1），供 I2 使用；I3 的 ADD 写 R3，对应 ROB Entry 2（R3 version 2），供 I4 使用](assets/renaming-versions.png)

相同 Architectural Register ID 被重命名为不同的内部存储位置。

如果为每条指令都分配独立的 ROB Entry：

|Instruction|Source Tags|Destination Tag|
|---|---|---|
|I1|R1, R2|ROB0|
|I2|ROB0, R4|ROB1|
|I3|R5, R6|ROB2|
|I4|ROB2, R8|ROB3|

此时 I1 和 I3 不会互相覆盖，因为它们的结果分别保存于 ROB0 和 ROB2。

**Architectural Register ID → Internal Register ID**

这就是 Register Renaming。

在课件中的设计里，内部名称是 ROB Entry ID；在使用独立 Physical Register File 的处理器中，则是 Physical Register ID。

### 3、寄存器重命名的例子
假设以下例子：

```text
I1: LD  R0(0)  → R3
I2: LD  R3, R1 → R10
I3: MUL R1, R2 → R3
I4: MUL R3, R4 → R11
I5: ADD R5, R6 → R3
I6: ADD R3, R8 → R12
```

假设依次分配 ROB0–ROB5。

| Instruction | 使用的 R3 | Destination | Decode 后最新 R3 映射 |
| ----------- | ------ | ----------- | ---------------- |
| I1          | —      | ROB0        | R3 → ROB0        |
| I2          | ROB0   | ROB1        | R3 → ROB0        |
| I3          | —      | ROB2        | R3 → ROB2        |
| I4          | ROB2   | ROB3        | R3 → ROB2        |
| I5          | —      | ROB4        | R3 → ROB4        |
| I6          | ROB4   | ROB5        | R3 → ROB4        |

![三组互相独立的指令：I1 经 ROB0 到 I2，I3 经 ROB2 到 I4，I5 经 ROB4 到 I6](assets/renaming-example.png)

重命名之后：
- I2 依赖 I1。
- I4 依赖 I3。
- I6 依赖 I5。
- I1、I3、I5 之间的 R3 名称冲突不再构成真正的数据依赖。

只要其他操作数和 Functional Unit 可用，这三组运算就具有互相独立执行的可能性。

## 十、有序流水线和重排序 In-Order Pipeline with ROB
引入 ROB 之后，流水线可以表示为：

![五个阶段 F、D、E、R、W：F 和 D 标为 In-order，E 和 R 标为 Variable latency 与 Out-of-order completion，W 标为 In-order](assets/in-order-pipeline-rob.png)

|Stage|Function|
|---|---|
|F — Fetch|获取指令|
|D — Decode|读取操作数，重命名寄存器，分配 ROB Entry|
|E — Execute|执行运算|
|R — Completion|将结果写入 ROB|
|W — Retirement|检查异常，顺序提交|

注意：这里还不是真正意义上完整的 Out-of-Order Execution Processor。

这节课介绍的处理器仍然是：
- **In-Order Dispatch**
- **Out-of-Order Completion**
- **In-Order Retirement**

如果 Decode 遇到一条操作数未准备好的指令，仍然可能阻塞后面的指令。

真正的 OoO Processor 还需要允许后续已经准备好的指令越过这些等待中的指令进行执行。这就是 Lecture 14 的内容。

### （1）**ROB 的优缺点**

|Advantages|Disadvantages|
|---|---|
|容易实现 Precise Exceptions|需要额外硬件存储空间|
|支持乱序完成|ROB 访问增加硬件复杂度|
|可以实现 Register Renaming|需要 CAM 或 Indirection|
|保证顺序提交|ROB Head 阻塞可能导致整个 ROB 填满|
## 十一、历史缓冲区 History Buffer

**History Buffer（HB，历史缓冲区）** 与 ROB 使用了完全相反的思路。

ROB：保存新值，暂时不更新 Register File。

HB：立即更新 Register File，但保存旧值，以便发生异常时撤销更新。

![Reorder Buffer 与 History Buffer 的对比，执行结果都是 20：前者把新值 20 存入 ROB，等待 Commit，Register File 仍是旧值 10；后者把旧值 10 存入 History Buffer，立即把 Register File 更新为 20](assets/rob-vs-history-buffer.png)

发生异常时，HB 从最新的 Entry 开始，反向恢复所有需要撤销的旧值。

例如：

```text
Initial R3 = 10

I1 updates R3 = 20   HB saves 10
I2 updates R3 = 30   HB saves 20
I3 updates R3 = 40   HB saves 30
```

恢复：

```text
R3 = 40 → 30 → 20 → 10
```

必须从后向前恢复，否则无法正确撤销对同一个寄存器的多次修改。

|Advantages|Disadvantages|
|---|---|
|可以更直接地读取最新寄存器值|必须保存旧值|
|HB 不需要参与正常结果读取|异常时需要逐项恢复|
|减少读取 ROB 的需求|Recovery Latency 较高|

实际实现仍然需要正确处理多个寄存器版本和数据依赖，不能仅靠提前写入 Register File 就解决所有乱序问题。
## 十二、未来寄存器 Future Register File
能不能结合 ROB 和 HB 的优点？

**Future File（未来寄存器文件）** 的思路是使用两份 Register File。

| Register File               | Function      |
| --------------------------- | ------------- |
| Future Register File        | 保存最新的推测性寄存器状态 |
| Architectural Register File | 保存已经提交的正确架构状态 |

![Functional Units 连到 Future File（Speculative）和 ROB；ROB 经 Commit 更新 Architectural File（Committed）；Recovery 时由 Architectural File 恢复 Future File](assets/future-file.png)

正常执行时：

- 指令读取 Future File。
- 指令完成后，将结果写入 Future File 和 ROB；Future File 中的结果须与最新的寄存器定义匹配。
- 指令 Commit 后，将结果写入 Architectural File。

发生异常时：

```text
Future File ← Architectural File
Flush Pipeline
```

这样可以直接恢复正确的架构状态，不必像 History Buffer 一样逐项撤销。
### （1）Future Map
两份完整的 Register File 会浪费存储空间。

因此，可以进一步使用 Indirection：

- 只保留一份 Physical Register File。
- 使用 Speculative RAT 记录推测性寄存器映射。
- 使用 Architectural RAT 记录已提交的寄存器映射。

![Speculative RAT 记录 R3 → P5、R4 → P6，Architectural RAT 记录 R3 → P1、R4 → P2，两者指向同一份 Physical Register File（P0 到 P6）](assets/future-map.png)

恢复时，不需要复制所有寄存器的具体数据，而是恢复寄存器映射，并正确回收不再使用的物理寄存器。

这已经非常接近之前学过的 **Register Renaming、Physical Register File 和 Free List** 那一套现代处理器结构了。

## 十三、分支预测错误和状态恢复 Branch Misprediction & State Recovery
Branch Misprediction（分支预测错误）与 Exception 在微架构上的处理具有相似之处。

因为它们都需要丢弃不应该生效的指令。

![流程图：Branch、Predicted Path、Speculative Instructions、Misprediction Detected、Flush Wrong-Path Instructions、Correct Path；另有一条线从 Branch 直接连到 Correct Path](assets/branch-misprediction.png)

但是两者存在重要区别：

||Exception|Branch Misprediction|
|---|---|---|
|Software Visible|Yes|No|
|处理时机|通常等异常指令到达 ROB Head|可以在分支解析时立即恢复|
|是否进入 Handler|通常需要|不需要|
|恢复目标|精确异常边界|正确分支路径|
|发生频率|相对较低|更常见|

Branch Misprediction 属于 Microarchitectural Event，而不是程序员可见的架构异常。

因此，分支预测错误的恢复不必等待分支指令正式 Commit。

不过，如果使用较简单的状态恢复机制，恢复前端的寄存器映射仍然可能需要等待较长时间。
## 十四、检查点机制 Checkpointing
**Checkpointing（检查点机制）** 可以减少 Branch Misprediction 的恢复延迟。

基本思想：

当处理器遇到 Branch 时，保存一份当前的推测性寄存器状态或寄存器映射。

![时间线上依次是 I1、Branch、I3、I4、I5；Branch 处保存 Checkpoint（Saved RAT），检测到 Misprediction 后恢复 RAT，回到正确路径](assets/checkpointing.png)

假设 Branch Decode 时：

```text
Checkpoint:
R1 → P5
R2 → P8
R3 → P9
```

执行错误路径中的指令后：

```text
Current RAT:
R1 → P11
R2 → P12
R3 → P9
```

当发现分支预测错误时，只需要恢复 Checkpoint 中的映射，并撤销错误路径的相关资源分配。

### 1、优缺点
#### （1）Advantage：
降低 State Recovery Latency。
#### （2）Disadvantage：
额外的存储空间、更复杂的 Checkpoint 管理逻辑。

如果 Checkpoint 保存的是寄存器数据而不是物理寄存器映射，还需要确保分支之前的未完成指令产生的结果能够正确反映到保存的状态中。
## 十五、维护推测性内存状态 Maintaining Speculative Memory State
前面的内容主要讨论 Register State，但处理器还需要保证 Memory State 的正确性。
### 1、寄存器和内存
|Registers|Memory|
|---|---|
|寄存器编号在指令中确定|地址通常需要运行时计算|
|状态规模小|状态规模大|
|通常由当前线程使用|可能被多个线程或处理器共享|

如果错误路径的 Store 已经真正写入共享内存，那么恢复就比恢复一个寄存器困难得多。

其他处理器可能已经观察到了这个错误的值。
### 2、存储缓冲区 Store Buffer
**Store Buffer（SB，存储缓冲区）** 用于保存 Store 指令尚未正式写入内存的数据。

![Store Instruction 进入 Store Buffer（Address、Data、Status），Commit 允许写入之后才到 Cache / Memory](assets/store-buffer.png)

基本过程：

1. Store Decode 时分配 Store Buffer Entry。
2. 计算出 Store Address 和 Store Data。
3. 将结果保存到 Store Buffer。
4. Store 确认可以提交后，才允许数据正式写入 Cache / Memory。

如果发生异常，未提交的 Store 可以直接丢弃。

另一个问题是，如果后续 Load 需要读取前面尚未写入 Cache 的 Store 数据怎么办？

```text
SW R1, 0(R2)
LW R3, 0(R2)
```

此时就需要 **Store-to-Load Forwarding**，直接从缓冲区向后续 Load 提供正确的数据。

相关机制会在之后的 Load-Store Handling 中详细讲解。
## 十六、总结
| Mechanism         | Core Idea            |
| ----------------- | -------------------- |
| Precise Exception | 保证异常发生时的架构状态符合顺序执行语义 |
| Reorder Buffer    | 保存新结果，按照程序顺序提交       |
| History Buffer    | 提前更新，保存旧值用于撤销        |
| Future File       | 分离推测状态和已提交状态         |
| Register Renaming | 给不同的寄存器定义分配不同的内部名称   |
| Checkpointing     | 保存状态或映射，实现快速恢复       |
| Store Buffer      | 延迟不可随意撤销的内存更新        |

本节的知识演进路线：

![流程图：从 Multi-Cycle Execution、Out-of-Order Completion 到 Imprecise Exception Problem，然后分成两支：一支是 Reorder Buffer，通向 In-Order Commit，并经 Access Uncommitted Results、Register Renaming 通向 Out-of-Order Execution；另一支是 State Recovery，通向 Checkpointing](assets/lecture-overview.png)

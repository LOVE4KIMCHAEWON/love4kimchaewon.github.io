## 温馨提示：本节课之前如果什么都不了解，先去看 H&H 的书

## 一、多周期微架构
### 1、设计目标
已知一次指令的执行可能会经过以下数据通路：IF → ID → EX → MEM → WB\
，把完整的数据通路切成较短的阶段，然后时钟周期由其中最慢的阶段决定。若 MEM 最慢，则周期由 MEM 决定。
### 2、lw 指令

![I-Type 指令格式：op 6 bits，rs 5 bits，rt 5 bits，imm 16 bits](assets/20261021224048.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

把 rs + imm 对应的值加载到 rt 里，这里看起来反直觉，跟 MIPS 的汇编写法顺序完全不一样
#### （1）IF 阶段

![IF 阶段：PC 接到存储器地址端，读出的指令写入由 IRWrite 控制的寄存器](assets/20261021224115.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

一方面要进行 PC + 4，另一方面要把当前 PC 对应的指令存到 IR (Instruction Register) 里，这里 IR 通过一根 IRWrite 使能线去控制
#### （2）ID 阶段

![PC 接到统一存储器的地址端，读出的指令写入 IR；IR 的 25:21 位接到寄存器堆的 A1，读出值写入寄存器 A](assets/20261021224826.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

从 IR 里得到的指令，取 rs 的部分，送入内存里，得到 rs 的值，送入一个临时的流水寄存器里，这里用作基址寄存器（Base Register），当然这个寄存器也由一根使能线去控制，控制逻辑这里暂时不说
#### （3）EX 阶段

![寄存器 A 与符号扩展后的立即数进入 ALU，ALU 的结果写入 ALUOut](assets/20261021225154.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

取 IR 里的后 16 位为立即数，和 ID 阶段取出来的在基址寄存器里的 rs 的值一起送入 ALU 作加法运算，把 ALU 的计算结果存储在 ALU 输出寄存器
#### （4）MEM 阶段

![IorD MUX 选择 ALUOut 作为存储器地址，读出的数据写入 Data 寄存器](assets/20261021225430.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

这里要把 ALU 的计算结果送进指令存储模块，会和 PC 产生冲突，所以在 PC 后面加一个 MUX，在这个阶段的时候，IorD 这根使能线会选择送进去 ALU 的计算结果。然后从存储模块出来的值，存到 Data Register 里去

看到这里可能会迷惑，存储模块里又有指令，又有送进去地址就能出来的数据，这些能在一起吗？会不会混淆？答案是**可以的**，后续关于多层次的内存管理会讲解怎么控制的，总之这也是多周期的强项，所有东西可以放在一个内存块里，不像单周期一样需要分成这个一块内存，那个一块内存，多周期只要不同的东西不会在同一周期里被同时使用，那他们就能集成到一个里面去。
#### （5）WB 阶段

![Data 寄存器接到寄存器堆的 WD3，IR 的 20:16 位接到 A3，RegWrite 打开写使能](assets/20261021231209.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

把 Data Register 里的值，从 IR 里取得 rt 部分的地址，开启 RegWrite 使能线同时作用到寄存器内存块，这样就完成了写入。

**很重要的一个细节**：为什么还能继续从 IR 里得到 rt 的地址？因为 IR 在这个过程里从来没有更新过，里面还存着上一条指令，直接取出来用就行了
#### （6）计数器更新阶段

![ALUSrcA MUX 选择 PC，ALUSrcB MUX 选择常数 4，ALU 的结果直接送回 PC，PCWrite 控制 PC 的使能端](assets/20261021231650.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

有两个数会被送到 ALU 里面，一个是立即数，另一个是需要更新 / 计算的数。

输入立即数需要加一个 MUX，选择送进去的立即数是 PC + 4 需要用到的4，还是计算完整地址需要用到的 16 位 offset。

输入需要更新 / 计算的数前面也需要加一个 MUX，选择送进去的是当前的 PC，还是计算地址所用到的基址。

然后给 PC 模块加上写入功能，通过 PCWrite 使能线控制，而 ALU 计算出的结果不仅连接到 ALU 输出寄存器，同时直接连接到 PC 模块，这也说明 PC 模块可能被写入一个完整的地址，或者 PC + 4，而这里由 PCWrite 使能线的逻辑控制

这里通过添加许多 MUX，实现了在多周期情况下只由一个 ALU 就完成了整个流程
### 3、sw 指令

![IR 的 20:16 位接到寄存器堆的 A2，读出值写入寄存器 B，B 再接到存储器的写数据端 WD，MemWrite 打开写使能](assets/20261021234139.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

和 lw 一样，只不过这一次从往寄存器里写入，变成了往内存里面写入，内存块的写入由 MemWrite 控制
### 4、R 型指令

![RegDst MUX 选择写寄存器编号，MemtoReg MUX 在 ALUOut 与 Data 之间选择写回数据，寄存器 B 接到 ALUSrcB 的 00 输入](assets/20261021234920.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

在寄存器块后面加一个流水寄存器，这样能同时读取两个寄存器的值。

在寄存器块写入值的地方加一个 MUX，区分写入的值是直接从 ALU 来（R 型指令），还是经过地址计算后从内存块来 （I 型指令）。

在寄存器块写入地址的地方也加一个 MUX，区分写入的地址是从 R 型里取得，还是从 I 型指令里取得
### 5、分支指令

这里只以 beq 举例：

![beq 的机器码字段：opcode 为 beq，rs 为 \$t0，rt 为 \$t1，imm 为 3](assets/20261022211405.png)

MIPS 的机器码和汇编码的写法不一样，汇编码包含了跳转的目标地址，但是机器码没有，经过汇编器的转化后，机器码把目标地址用一个偏移量来替代表示，这个偏移量就是目标地址和初始地址的差值，这里不讨论汇编器的内容，只讨论机器码。

当 CPU 执行一条指令的时候，正常情况下下一条指令位于 PC + 4 的位置，而 MIPS 的设计者同时规定，偏移量以 PC + 4 为起点计算，所以想要计算目标地址，方法就是：
$$
(imm << 2) +(PC + 4)
$$

**PC + 4 已经解释清楚了，但是为什么是 imm << 2 ？**\
MIPS 里每条地址都占 4 Bytes，这也为什么计数器用的是 PC + 4 在计算下一个地址的位置，所以合法的指令地址通常是：0、4、8、12 ... 为了让 16 bits 的偏移量能表示出更多的地址，而不仅仅是 $\frac{2^{16}}{4}$ 个有效地址，所以汇编器在将目标地址转化为偏移量的时候，直接做了除以 4 的操作：

![Assembler：imm = (116 − (100 + 4)) / 4 = 3；CPU：Target = (100 + 4) + (3 << 2) = 116](assets/20261022212905.png)

所以最后还需要把 4 给乘回来，在二进制的计算里也就是左移两位的

然后再说电路里是如何实现 beq 分支运算的

![SignImm 左移两位后接到 ALUSrcB 的 11 输入，PCSrc MUX 在 ALUResult 与 ALUOut 之间选择新的 PC，Branch 与 Zero 相与，再与 PCWrite 相或，得到 PCEn](assets/20261022000554.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

我们要比较的是 rs 和 rt 两个寄存器的值是否相等，寄存器块后面连接的临时流水寄存器已经存储了这两个寄存器的值，一个则正常送入 ALU，走临时寄存器 A 的路线，另一个则走临时寄存器 B 的路线。

我们之前在路线 B 这里放置了一个 4 通道的 MUX，其中一个是 16 bits 的立即数，还有一个是 PC + 4 需要用到的常数4。这里我们添加两个选项，一个是 beq 计算目标地址需要用到的 imm << 2，另一个则是寄存器 B 里面的值，至此这个 MUX 已完整实现。

在第一个阶段（IF）的时候，先计算出来 PC + 4，把计数器更新成 PC + 4。

然后第二个阶段（ID），把临时寄存器 A 和临时寄存器 B 的值全部送进 ALU 做减法。与此同时去计算目标地址，也就是再把 imm << 2 送进去。

第三个阶段进行分支判断，把结果送到蓝色的分支判断模块里去，这里用到了一个 AND 门和一个 OR 门。

先说 AND 门，如果从 ALU 输入的结果是 0 的话，那么 Zero 就会变成 1，如果此时恰好处于分支计算阶段，那么 Branch 也会变为 1，也就说明此时处于分支判断并且判断成立的时刻。

再说 OR 门，OR 门一边接的是分支判断成立的结果，一边接的是我们在计数器更新阶段会用到 PCWrite（在上面），当时我们把 PCWrite 是直接接到了 PC 上，这里我们把 PCWrite 和 分支判断成立同时接入一个 OR 门，如果两个有一个成立，那么就说明此时 PC 需要被更新，我们用一个新的结果 PCEn 来表示，然后把这根 PCEn 接入 PC 上去控制 PC 的更新。

举个例子，假如此时处于分支判断阶段，PCWrite 是 0，并且判断失败结果也是 0，那么 OR 门的结果也就是 PCEn 也是0，不会让 PC 发生改变，这个时候 PC 依旧保持 PC + 4的值不变，按照顺序继续运行代码。

再举个例子，无论判断成功与否，在这个阶段，PCSrc 都会选择 ALU 计算出来的目标地址，只是失败的话，PCEn 会不让计数器更新。

不难看出，这里没有用到分支预测，但是依旧做到了按顺序进行分支 or 跳跃分支。

## 二、多周期控制逻辑
### 1、有限机

![多周期处理器的主状态机，共 12 个状态。S0 取指、S1 译码之后按 opcode 分为 lw/sw、R 型、beq、addi、j 五路，各路结束后都回到 S0](assets/20261026084526.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

总之就是把所有的逻辑写出来，需要详细到把每个状态里的使能线状态分别写出来，最后写成一个有限机形式，仅此而已，没什么好讲的这里
### 2、硬布线控制和微码控制
在前面的内容，我们搭出来了数据通路和有限机，这很复杂，怎么去实现呢？
#### （1）硬布线控制
一种方法是硬布线控制：给每个信号都加一个时钟，然后去实现那个超级庞大复杂的有限机，比如我们指定 `RegWrite` 在 S4 和 S7 启用，我们就需要写 $RegWrite = [ RegWrite=(State=S4)\lor(State=S7) ]$，当然这只是冰山一角。

#### （2）微码控制
另一种很简单的方法是微码控制：换一种思路，不搞复杂的组合逻辑，而是把每一条指令（如 `lw`、`sw`、`beq`）在各个周期需要做的内部操作编写成“微指令”，存储到一个 **Control Store（控制存储器，即 ROM）** 里。

微码控制**同样高度依赖时钟**！时钟（CLK）在这里的作用是驱动 **Microsequencer（微程序计数器）** 在每个周期“往下翻一行谱子”。区别在于：它不是靠复杂的组合门电路去实时计算信号，而是**靠时钟驱动去查表**。

**eg.**

比如说：\
`lw $t0, 8($t1)`

微码可以按顺序控制写为：
```text
Microinstruction 1 → Fetch
Microinstruction 2 → Decode / Register Read
Microinstruction 3 → Address Calculation
Microinstruction 4 → Memory Read
Microinstruction 5 → Register Write
```

**核心组件**：\
**Control Store**：相当于存储“执行步骤”的内存表。\
**Microsequencer**：相当于微程序计数器（$\mu PC$），在时钟（CLK）的驱动下，每个周期自动指向下一条微指令，原理和 FPGA 的查找表（LUT）异曲同工——用存储和查表代替了复杂的逻辑判断。

这里可能觉得会有一种套娃的感觉，指令存储模块在计数器的驱动下不断执行新的指令，而控制存储器在微码计数器的驱动下不断执行新的微指令。
#### （3）微码的好处
##### ① 用简单硬件实现复杂指令：
只需要一个微码存储器和计数器，不需要为每条复杂 ISA 指令都设计一整套专用硬件。
##### ② 更容易扩展 ISA：
假如想添加一条新的复杂指令，硬布线控制就需要更新电路，重新流片，但是微码控制只需要改微码就好了。
##### ③ 方便修复 CPU 的 Bug：
CPU 出厂后，如果发现了问题，并且控制存储器支持更新的情况下，可以通过微码补丁的方式进行修复，而不用重新制造新的 CPU
## 三、流水线
### 1、实现方法
让每个阶段的计算结果先保存在一个寄存器里，等下一个周期到来，再交给下一个阶段处理。这个寄存器一方面起到控制信号的作用，另一方面起到传递数据的作用。
### 2、控制信号

![五级流水线数据通路和控制信号，红线标出 RegWrite 经各级流水线寄存器从 WB 回到寄存器堆](assets/20261026144606.png " | 图源：据 Patterson & Hennessy《Computer Organization and Design》（© 2004 Elsevier）改绘，经 ETH DDCA 幻灯片引用")

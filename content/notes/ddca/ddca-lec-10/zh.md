## 一、单周期机器
### 1、步骤
IF - ID - EX - MEM - WB\
取指 - 译码 - 运算 - 访存 - 写回

![PC、指令存储器、寄存器堆、ALU 和数据存储器依次相连，灰色标签标出 IF、ID/RF、EX/AG、MEM、WB 五个步骤各自所在的位置](assets/20260929163954.png " | 图源：据 Patterson & Hennessy《Computer Organization and Design》（© 2004 Elsevier）改绘，经 ETH DDCA 幻灯片引用")

### 2、ALU 数据通路
#### （1）R - Type
把两个寄存器里的值运算后写入第三个寄存器

![R-Type 指令 add \$s0, \$s1, \$s2 的机器码：0、rs、rt、rd、0、add (32)](assets/20260929164812.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

#### （2）I - Type
把一个寄存器里的值和一个立即数运算后写入第二个寄存器

![I-Type 指令 addi \$s0, \$s1, 5 的机器码：addi (0)、rs、rt、16 bits immediate](assets/20260929164856.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

#### （3）R - I 混合

![同时支持 R-Type 和 I-Type 的数据通路，RegDest 和 ALUSrc 各控制一个 MUX](assets/20260929165240.png " | 图源：据 Patterson & Hennessy《Computer Organization and Design》（© 2004 Elsevier）改绘，经 ETH DDCA 幻灯片引用")

已知进入 ALU 的一定是一个寄存器里的值和另一个值，另一个值从立即数来还是从寄存器里来，那么需要写个 MUX，也就是图里的 ALUSrc 部分。写入的时候看的是哪个地址？立即数模式和寄存器模式都有一个地址，哪个才是需要的？这个时候还需要写一个 MUX，也就是图里的 RegDest 那一块，总之就是需要把控制逻辑理清
### 3、数据移动
基本上和汇编内容一样，不做过多解释
#### （1）LW 加载指令
把内存里的值加载到寄存器里

![lw \$s3, 8(\$s0) 的 I-Type 机器码：lw (35)、base、rt、offset](assets/20260929170941.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

![LW 数据通路：ALU 结果作为 Data memory 的地址，红线把读出的数据送回寄存器写入端](assets/20260929171417.png " | 图源：据 Patterson & Hennessy《Computer Organization and Design》（© 2004 Elsevier）改绘，经 ETH DDCA 幻灯片引用")

输入指令后会通过 ALU 算出来地址，然后启动内存块的读取线，从里面读出来对应的数据，再写入到寄存器里，这里可以观察出，寄存器写入的 MUX 的复杂度会因此增加
#### （2）SW 写入指令
把寄存器的值写入内存

![sw \$s3, 8(\$s0) 的 I-Type 机器码：sw (43)、base、rt、offset](assets/20260929171609.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

![SW 数据通路：红线把 ALU 结果接到地址端，把 Read data 2 接到 Data memory 的写入端](assets/20260929171622.png " | 图源：据 Patterson & Hennessy《Computer Organization and Design》（© 2004 Elsevier）改绘，经 ETH DDCA 幻灯片引用")

从寄存器出来的数据，是作为第二个需要运算的值，进入了 ALU，还是写入内存，ALUSrc 那一块需要做更多的逻辑判断
#### （3）写入读取综合

![写入读取综合的数据通路，红圈标出由 MemtoReg 控制的 MUX](assets/20260929172133.png " | 图源：据 Patterson & Hennessy《Computer Organization and Design》（© 2004 Elsevier）改绘，经 ETH DDCA 幻灯片引用")

填了 SW 的坑，写入的究竟是哪个值？在寄存器写入线上加一个 MUX 就可以
### 4、控制流程
#### （1）Jump

![J-Type 指令 j target 的机器码：j (2) 6 bits，immediate 26 bits](assets/20260929174224.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

![Jump 数据通路：左下角 concat 模块拼接地址，PCSrc MUX 选择下一个 PC](assets/20260929174122.png " | 图源：据 Patterson & Hennessy《Computer Organization and Design》（© 2004 Elsevier）改绘，经 ETH DDCA 幻灯片引用")

我们知道一条指令是 32 bits，但是 Jump 指令只有一个 26 bits 的地址，所以需要补齐，也就是图里左下角的 concatenate 拼接模块。

**但是它是怎么拼接的呢？**\
这里讲一下 MIPS 的设计问题，他规定 Jump 的地址一定和当前地址在同一个 256 MB 区域内，也就是偏移一定控制在 256 MB 范围内。所以就只取 28 bits 的地址，因为 $2^{28} bytes = 256 MB$ ，这样需要 28 bits 就能表示一个新地址，实现了编码紧凑，但是也失去了跳转任意地址的能力，所以这本质上也是一种trade off。

**但是明明是需要 28 bits，为什么地址只有 26 bits？**\
所以每个 26 bits 的地址后面，都需要补两个 0

**最终的拼接方式为**\
4 bit - 26 bit - 2bit\
从 PC + 4里提取前四位，中间是跳转指令里的 26 bits 地址，末尾补两个 0

**这里的 4 bit 为什么从 PC + 4 取，而不从 PC 取？**\
这是 MIPS 规定的
#### （2）条件分支
这里只用 beq 举例

![beq \$s0, \$s1, offset 的 I-Type 机器码：beq (4)、rs、rt、16 bits offset](assets/20260929180336.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

条件分支也会产生一个地址，通常把他乘 4 再加到 `PC + 4`的地址上，乘 4 就是左移 2位，也就是下图右上角的部分。

![条件分支数据通路：右上角偏移左移 2 位后与 PC + 4 相加得到 Branch target，ALU 输出 bcond](assets/20260929180343.png " | 图源：据 Patterson & Hennessy《Computer Organization and Design》（© 2004 Elsevier）改绘，经 ETH DDCA 幻灯片引用")

所以随着产生的地址越来越多，最左边关于地址的 MUX 会变得越来越复杂
### 5、完整数据通路设计

![完整的单周期 MIPS 数据通路：主控制单元由指令 31–26 位产生 RegDst、Jump、Branch、MemRead、MemtoReg、ALUOp、MemWrite、ALUSrc、RegWrite，ALU control 由 ALUOp 与指令 5–0 位产生 ALU 操作](assets/20260929180723.png " | 图源：据 Patterson & Hennessy《Computer Organization and Design》（© 2004 Elsevier）改绘，经 ETH DDCA 幻灯片引用")

### 6、逻辑控制

![控制信号表：RegDst、ALUSrc、MemtoReg、RegWrite 在无效和有效时的作用及逻辑表达式](assets/20260929181030.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

![控制信号表：MemRead、MemWrite、PCSrc1、PCSrc2 在无效和有效时的作用及逻辑表达式](assets/20260929192115.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

## 二、评估单周期结构
## 1、数据通路分析
假设 mem 延迟是 200 ps，ALU 延迟是 100 ps，寄存器延迟是 50 ps，其他的忽略不计。根据每个指令执行一次所包含的步骤，计算出以下延迟：

![各类指令的延迟（ps）：R-type 400，I-type 400，LW 600，SW 550，Branch 350，Jump 200](assets/20260929193010.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

不难看出：**内存是最慢的**
## 三、微架构设计原则
### 1、关键路径设计 Critical Path
#### （1）寻找并降低最大组合逻辑延迟
#### （2）如果单个路径太长就拆成多周期处理
很明显单周期处理器不符合这个设计原则
### 2、基础优化 Bread and Butter
#### （1）把时间和资源投入到关键地方
朝着机器设计用来要做的事情去优化
#### （2）常见和特殊场景
如果机器经常做加法，那就多优化加法运算
### 3、平衡设计 Balanced
#### （1）让数据和指令流在硬件里保持平衡
#### （2）消除瓶颈
按照工作上的瓶颈去平衡 / 优化
### 4、系统设计
#### （1）保持简洁
单周期设计完全违背了这个原则
#### （2）保持低开销

## Lesson 1：CPU-GPU-FPGA-ASIC
### 一、系统架构：
CPU → GPU → FPGA → ASIC
#### CPU：
牺牲性能以满足通用性
#### ASIC：
牺牲通用性以提高性能

### 二、逻辑门构成
#### 1、NAND 门
两个PMOS并联和两个NMOS串联组成

![CMOS NAND 门电路：P1、P2 并联接 3 V，N1、N2 串联接 0 V，A 控制 P1 和 N1，B 控制 P2 和 N2](assets/nand-gate.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

#### 2、NOT 门
PMOS和NMOS串联

![CMOS NOT 门电路：PMOS 接 3 V，NMOS 接 0 V，两个栅极都接输入 A，中点引出输出 Y](assets/not-gate.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

## Lesson 2

### 一、SOP 表达式
表示为积的和形式\
$F$ 为所有输出结果为 $1$ 的输入项取 $OR(+)$。
$$
F=\bar{A}BC + A\bar{B}\bar{C} + A\bar{B}C +AB\bar{C} + ABC
$$

其中：\
 $+$ 表示 $OR$\
$\cdot$ 表示 $AND$
### 二、德摩根定律

$$
\overline{X+Y+Z}\ =\ \bar{X}\cdot\bar{Y}\cdot\bar{Z}
$$

$$
\overline{X\cdot Y\cdot Z}\ =\ \bar{X}+\bar{Y}+\bar{Z}
$$

### 三、SOP 标准短记写法

$$
F\ =\ \sum m(3,4,5,6,7)
$$

用小m表示，这里 $3$ 代表着 $ABC$ 的值是 $011$，剩下的以此类推
### 四、最简形式
对
$$
F=\bar{A}BC + A\bar{B}\bar{C} + A\bar{B}C +AB\bar{C} + ABC
$$

进行化简：

$$
F = A+BC
$$

### 五、POS 表达式
$$
F = (A+B+C)(A+B+\bar{C})(A+\bar{B}+C)
$$

与SOP相反，表示为和的积的形式\
$F$ 为所有输出结果为 $0$ 的输入项取 $AND(\cdot)$。
### 六、POS 标准短记写法
$$
F\ =\ \prod M(0,1,2)
$$

用大M表示，这里 $1$ 代表着 $ABC$ 的值是 $001$，剩下的以此类推
### 七、常见逻辑门

![八种逻辑门的符号和真值表：Buffer、AND、OR、XOR、Inverter、NAND、NOR、XNOR](assets/logic-gate.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

### 八、组合块
#### 1、2-4解码器 Decoder
**真值表**

![2-4 解码器真值表：A1A0 为 00、01、10、11 时，依次只有 Y0、Y1、Y2、Y3 为 1](assets/20260828152716.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

**结构**

![2-4 译码器的门级电路：四个 AND 门分别在 A、B 为 00、01、10、11 时输出 1](assets/20260828152900.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

**作用**\
-> 表示内存的地址\
-> 用作操作码
#### 2、2-1选择器 Multiplexer（MUX）
**真值表**

![2-1 选择器真值表：S 为 0 时 Y 等于 D0，S 为 1 时 Y 等于 D1](assets/20260828153259.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

**结构**

![2-1 选择器的门级电路：A 与反相的 S、B 与 S 分别进入 AND 门，两个输出 a 和 b 经 OR 门得到 C](assets/20260828153450.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

**作用**\
选择输入的其中一路进行输出
#### 3、4-1选择器
**结构**\
有 $S_0$ 和 $S_1$ 两个选择线路

左边的逻辑依靠 3 个 2-1选择器实现，右边的实际电路只有 4 个三路输入 AND 门和 1 个 OR 门

本质上都是在判断什么时候是 0 (00)，1 (01)，2(10)，3 (11)

![4-1 选择器的两种结构：左侧由三个 2-1 选择器组成两级，右侧由四个三输入 AND 门、一个 OR 门和两个反相器组成](assets/mux-4to1.svg " | 重绘示意图（据 Harris & Harris《Digital Design and Computer Architecture》）")

#### 4、4 bit全加器 Full Adder
**结构**\
对每一位都进行 Full Adder 操作，每一步都输入进位

![四个全加器从右到左级联，最右侧进位输入为 0，进位 c1 到 c4 依次向左传递，每级输出一位和](assets/20260828155531.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

#### 5、可编程逻辑阵列 Programmable Logic Array（PLA）
由许多 AND 门和 OR 门组成，由自己编程决定哪些线路启用

![PLA 结构：AND 门阵列经 Connections 接到 OR 门；下方是全加器真值表，右侧是用 PLA 实现的全加器](assets/20260828160751.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

其实就是自己写电路的时候，会用到很多 AND 门和 OR 门，而 PLA 则用了更多的 AND 门和 OR 门以及 NOT 门，把所有可能的逻辑全表示了一遍，再由自己编程决定哪些门是要启用的，哪些是不启用的

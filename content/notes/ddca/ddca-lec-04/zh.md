## 一、有限状态机 Finite State Machine
### 1、黑箱

![交通灯控制器的方框图：左侧输入 TA 和 TB，上方 CLK，下方 Reset，右侧输出 LA 和 LB](assets/20260902191523.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

Reset会把整个装置设置到初始状态
### 2、摩尔FSM
圆形流程

![左侧为十字路口示意图，标出两条路的传感器 TA、TB 和信号灯 LA、LB；右侧为四个状态 S0 到 S3 组成的状态转换图](assets/20260902192025.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

完全不需要彻底理解这张图，因为有限机这个概念非常抽象并且无聊
### 3、摩尔机 vs 米利机

![识别 1101 的蜗牛状态机：上方 Moore FSM 有 S0 到 S4 五个状态，下方 Mealy FSM 有 S0 到 S3 四个状态](assets/20260902212727.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

假设蜗牛在读取到 1101 的时候输出 1。

摩尔机就是按部就班的列出所有状态，但是状态数量很多。\
米利机减少了状态数量，并且用输出决定新的输入，从而实现了优化。

但是权衡依旧是很重要的事情。
## 二、有限机编码
### 1、（二进制）完全编码 Fully
#### （1）bit 位数
n 种状态，就有 $log_2(n)$ 位 bit

**例如：**\
4 个状态 → 2 bit\
5～8 个状态 → 3 bit\
9～16 个状态 → 4 bit
#### （2）特点
用尽可能少的 flip-flop （也就是bit 位）来编码所有状态，因此可以节省寄存器资源。

**缺点：**\
随着状态数量增加，判断当前状态，以及计算次态逻辑 next-state / 输出逻辑 output 需要更复杂的组合逻辑。

是 flip-flop 数量与状态数量的权衡
### 2、独热编码 1-Hot
#### （1）bit 位数
若有 n 种状态，则使用 n 个 bit
#### （2）特点
只有一个 1，剩下的全是 0，会极大程度增加 flip-flop 的数量

**例如：**\
0001 是情况 1\
0010 是情况 2\
0100 是情况 3\
1000 是情况 4
### 3、输出编码 output
#### （1）特点
每一个 bit 通常对应一个独立的输出信号，bit 为 `1` 表示对应输出有效，bit 为 `0` 表示对应输出无效。

**举例：**

001 是红灯\
010 是黄灯\
100 是绿灯

那 011 就是红黄灯全亮，110 是黄绿灯亮

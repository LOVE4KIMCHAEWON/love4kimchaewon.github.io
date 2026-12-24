## 一、延迟
### 1、决定因素
由设计方法、温度、电压决定

![74HC00 芯片的外观、引脚图和传播延迟表，延迟随电压和温度变化](assets/20260912203100.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

### 2、最大延迟和最小延迟 propagation delay

![由 AND、OR、AND 三个门组成的电路：从 A、B 出发经过三个门的蓝色关键路径，以及从 D 出发只经过最后一个 AND 门的灰色最短路径](assets/20260912202911.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

延迟计算方法：

![Critical Path：t\_pd = 2 t\_pd\_AND + t\_pd\_OR；Shortest Path：t\_cd = t\_cd\_AND](assets/20260912202953.png " | 图源：ETH Zürich DDCA 课程幻灯片（SAFARI 研究组）")

### 3、毛刺现象 Glitches

![毛刺电路：输入 B 从 1 变为 0，红色慢路径经过反相器、AND 门和 OR 门共三个门，蓝色快路径经过 AND 门和 OR 门共两个门，输出依次为 1、0、1](assets/20260912204010.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

因为蓝线比红线短，延迟更低，所以蓝线输入变成0的时候，红线的输入还是1，就会导致中间有输出为0的情况

**某个解决方法：**

![增加绿色的 AND 门（非 A 与 C）之后的电路和卡诺图：B 从 1 变为 0 时，Y 保持 1](assets/20260912204240.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

额外加一个 AND 门，并且把输出改成 3 输入的 OR 门，就能避免毛刺现象。但是这不是最简电路，所以会占用更多芯片面积、增加功耗等。

**一定要解决毛刺现象吗？**\
不一定，如果只关注长期稳态输出，是可以忽略短暂的毛刺现象的

## 二、时序电路的时序 Sequential Circuit Timing
### 1、周期边缘 Clock Edge

![CLK 上升沿两侧的时间窗口：D 在上升沿之前的 t_setup 和之后的 t_hold 内保持稳定，两段合起来为 t_a](assets/20260920175704.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

因为真实的 flip-flop 不能在一瞬间完成改变，所以输入必须在 clock edge 前后保持稳定。edge 前的稳定要求为 $t_{setup}$ ，edge 后的稳定要求称为 $t_{hold}$ ，可以理解为技能释放的前摇和后摇。不难得出，总稳定窗口为 $t_a = t_{setup} + t_{hold}$ 。假设 $t_{setup} = 2ns\ , \ t_{hold} = 1ns$ ，CLK 将在 $10ns$ 出现上升沿，那我们只需要把输入在 $8ns \sim 11ns$ 这个区间保持稳定就好了。
### 2、组合逻辑电路的周期设计

![上半部分为 R1、组合逻辑和 R2 组成的路径，下半部分为时序图：时钟沿之后 Q1 先变化，D2 随后变化，并在下一个时钟沿之前稳定](assets/20260920182120.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

这里设计了一个从 R1 传递到 R2 的过程，引出了组合逻辑电路的延迟：
- **太早到**：R2 的 hold 还没结束，新值就来了 → **hold violation**
- **中间到**：hold 已结束，而且能在下次 setup 之前稳定 → **正常**
- **太晚到**：下次 setup 里还没稳定 → **setup violation**
## 三、时间设计要求
### 1、周期要求

![时序图把一个周期 Tc 分成 t_pcq、t_pd 和 t_setup 三段，红框标出最后的 t_setup](assets/20260920182451.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

根据上面的内容，不难得出，周期 $T_c$ 的设计，应该满足
$$
T_c > t_{pcq} + t_{pd} + t_{setup}
$$

 其中：
$$
t_{pd}
$$

就是组合电路的延迟周期；
$$
t_{pcq}
$$

是寄存器 R1 的 **clock-to-Q 最大传播延迟**，contamination delay from clock to Q；

与之相反的还有
$$
t_{ccq}
$$

**clock-to-Q 最小延迟**，propagation delay from clock to Q

满足时间设计要求的 **实现 / 解决方法：** 增大时钟周期 / 降低时钟频率，但是会降低电路性能

我们已经知道了 $T_c$ 和 $t_{pcq} \ 、 \ t_{pd} \ 、 \ t_{setup}$ 有关，在这一整个时间里，只有 $t_{pd}$ 是有效耗时，而剩下两个都是无效耗时，所以我们把它们称为时序开销，它是每个周期因为时序元件的性质要求而浪费的时间，每个周期里必须强制等待这段时间，才能使 flip-flop 正常工作
### 2、总结延迟类型
#### （1）$t_{pcq}$​：R1 的 **clock-to-Q 最大传播延迟**。clock edge 来了以后，Q 最迟多久稳定成新值。
#### （2）$t_{ccq}$ ：R1 的 **clock-to-Q 最小延迟**。clock edge 来了以后，Q 最早多久开始变化。

#### （3）$t_{pd}$：组合逻辑的**最大传播延迟**，看最慢情况。
#### （4）$t_{cd}$：组合逻辑的**最小污染延迟**，看最快情况。
#### （5）$t_{setup}$：R2 要求输入在采样 edge **之前**稳定多久。
#### （6）$t_{hold}$：R2 要求输入在采样 edge **之后**继续稳定多久。
### 3、$t_{pd}$ 要求

![三个门组成的电路：A、B 经 n1、n2 到 Y 的蓝色 Critical Path，D 到 Y 的灰色 Short Path](assets/20260920184303.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

拿上面出现过的一张图来说，$t_{pd}$ 就是组合电路里的最长时间延迟
- 它决定了最大工作频率和最小时钟周期
- 如果太长会导致运行速度过慢
- 如果太短会导致无效耗时占比变多，周期内的有效耗时变少，时间利用效率变低
### 4、$t_{setup}$ 要求
根据公式
$$
T_c > t_{pcq} + t_{pd} + t_{setup}
$$

可以看出，增大时间周期即可避免 setup violation
### 5、$t_{hold}$ 要求

![时序图标出时钟沿之后的 t_ccq 与 t_cd 两段，它们的总和大于从同一时钟沿算起的 t_hold](assets/20260920190123.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

R1 的新值最快多久会传到 R2？可以看出和 $t_{ccq}$ 和  $t_{cd}$ 有关，所以 $t_{hold}$ 必须满足以下要求：
$$
t_{hold} > t{ccq} \ + \ t{cd}
$$

这里没有办法直接改变 $t_{hold}$，只能改变电路结构去实现。
### 6、总结

![t\_ccq / t\_pcq、t\_cd / t\_pd、t\_setup、t\_hold、T\_c 的含义表，以及 R1 到 R2 路径的两张时序图](assets/20260920190808.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

### 7、时序分析的例子

![时序分析例题电路及参数：t\_ccq = 30 ps，t\_pcq = 50 ps，t\_setup = 60 ps，t\_hold = 70 ps，每个门 t\_pd = 35 ps、t\_cd = 25 ps](assets/20260920191008.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

#### （1）
每个门是最大延迟是 35ps，最长路径是三个门，所以
$$
t_{pd} = 3 \times 35 = 105 ps
$$

#### （2）
最短路径是一个门，每个门的最低延迟是 25ps，所以
$$
t_{cd} = 25ps
$$

#### （3）
时钟周期需要满足
$$
T_c > 50 \ + \ 105 \ + \ 60 = 215ps
$$

最大频率为
$$
f_{max} = \frac1T_c =4.65 GHz
$$

#### （4）
$$
t_{ccq} \ + \ t_{cd} = 30 \ + \ 25 = 55ps
$$

不满足
$$
55ps > t_{hold} = 70ps
$$

所以这里出现了 hold violation，但是可以通过改变逻辑电路去解决，这里用到的方法是增加 buffers ：

![修复后的例题电路：C 和 D 的输出各串联一个蓝色缓冲器，再分别进入 OR 门和 NOR 门，其余部分不变](assets/20260920191927.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

新的 $t_{cd}$ 变为了 50ps，其他的全部没有发生任何改变，此时就非常简单的解决了 hold violation
## 四、时钟偏移 Clock Skew
### 1、重建 Setup Time

![考虑时钟偏移的 setup 时序图：T\_c > t\_pcq + t\_pd + t\_setup + t\_skew](assets/20260920193559.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

时钟不会同时到达每个寄存器，会出现一定的时间偏移，所以对于第二个寄存器来说，实际上有效的 Setup Time 是：
$$
t_{setup,effective} = t_{setup} + t_{skew}
$$

### 2、重建 Hold Time

![考虑时钟偏移的 hold 时序图：t\_cd + t\_ccq > t\_hold + t\_skew](assets/20260920194018.png " | 图源：Harris & Harris《Digital Design and Computer Architecture》，经 ETH DDCA 幻灯片引用")

跟上一个同理，对于第一个寄存器来说，实际上有效的 Hold Time 是：
$$
t_{hold,effective} = t_{hold} + t_{skew}
$$

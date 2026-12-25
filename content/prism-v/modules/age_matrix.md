=== title
年龄矩阵仲裁器 | Age-matrix arbiter
=== summary
记录队列中任意两项谁先进入，并在本周期提出请求的各项里授予最老的一项，不管它存放在哪个位置。
---
Records for every pair of queue entries which one entered first, and grants the oldest of the entries that request in this cycle, wherever it is stored.
=== why
发射队列每周期要从就绪的指令中选出一条去执行。多条指令同时就绪时应当先选最老的：它最先到达 ROB 队头，它每多等一个周期，后面所有指令的退休都可能跟着推迟。

难点在于位置不等于年龄。指令发射后离开队列，空出的位置由下一条写入的指令占用，而且总是占用编号最低的空位。运行一段时间后，0 号位置里可能是全队列最新的指令。按编号选择的固定优先级选择器会让它越过所有老指令。

年龄矩阵直接保存“谁比谁老”，选择只看进入队列的先后。默认配置中有五个实例，各管 8 项：三个在整数发射队列 `issue_queue` 中（每个整数端口一个），两个在存储发射队列 `mem_issue_queue` 中（每条存储管线一个）。
---
An issue queue has to pick one ready instruction for execution in every cycle. When several are ready, the oldest should go first. It is the first of them to reach the head of the reorder buffer, so every cycle it waits can delay the retirement of everything behind it.

The difficulty is that position does not tell age. An instruction leaves the queue after it has issued, and the next instruction written takes the lowest free position. After a while, position 0 may hold the newest instruction of the whole queue. A fixed-priority selector that goes by position would let it pass all the older ones.

The age matrix stores who is older than whom, so the selection depends only on the order of arrival. The default configuration has five instances of 8 entries each: three in the integer issue queues (`issue_queue`, one per integer port) and two in the memory issue queues (`mem_issue_queue`, one per memory pipe).
=== how
对每一对位置 i 和 j，矩阵保存一位 `older[i][j]`。它为 1 表示 j 中的项比 i 中的项先进入队列。

**选择。** 第 i 项得到授权需要两个条件：它在请求，而且没有任何一个同时请求的项比它老。不请求的老项不参与比较，所以还在等操作数的老指令不会挡住已经就绪的年轻指令。任意两个有效项之间总有先后，因此只要有请求，就恰好授予一项。没有请求时 `gnt` 全为 0。

**写入。** 新项写入位置 w 时，时钟沿同时改两组位。第 w 行装入当前的 `valid`，因为此刻在队列中的每一项都比新项老。第 w 列清零，因为新项不比任何一项老。这个位置的上一项留下的次序也随之消失。

**离开。** 项离开时矩阵不变。它不再请求，留在其他行里的位不起作用，等这个位置再次写入时才清零。

下面的例子说明位置与年龄的区别：

| 周期 | 事件 | 该周期队列的内容，从老到新 |
| --- | --- | --- |
| t | A 写入位置 0 | 空 |
| t+1 | B 写入位置 1 | A（位置 0） |
| t+2 | A 得到授权并离开 | A（位置 0），B（位置 1） |
| t+3 | C 写入位置 0 | B（位置 1） |
| t+4 | B 和 C 都请求，授予 B | B（位置 1），C（位置 0） |

**写入与授权同周期。** 本周期得到授权的项仍在 `valid` 中，所以会被记为比新项老。这是必需的：如果一条指令的操作数依赖尚未确认的 Load，它发射后仍留在队列里。Load 没有按预期给出数据时，它会带着原来的年龄再次请求。
---
For every pair of positions i and j the matrix stores one bit, `older[i][j]`. It is 1 when the entry in j entered the queue before the entry in i.

**Selection.** Entry i is granted when it requests and no other requesting entry is older. Older entries that do not request are ignored, so an old instruction that still waits for an operand does not hold back a younger one that is ready. Of any two valid entries one is older, so exactly one entry is granted whenever there is a request. Without a request, `gnt` is all zero.

**Writing.** When a new entry is written to position w, two groups of bits change at the clock edge. Row w loads the current `valid`, because every entry present now is older than the new one. Column w is cleared, because the new entry is older than nothing. This also removes the order left behind by the previous entry of that position.

**Leaving.** The matrix does not change when an entry leaves. The entry no longer requests, so its bits in the other rows have no effect. They are cleared when the position is written again.

This example shows the difference between position and age:

| Cycle | Event | Queue contents in this cycle, oldest first |
| --- | --- | --- |
| t | A is written to position 0 | empty |
| t+1 | B is written to position 1 | A (position 0) |
| t+2 | A is granted and leaves | A (position 0), B (position 1) |
| t+3 | C is written to position 0 | B (position 1) |
| t+4 | B and C both request, B is granted | B (position 1), C (position 0) |

**Write and grant in one cycle.** The entry granted in this cycle is still part of `valid`, so it is recorded as older than the new one. This is required. An instruction whose operand depends on a load that is not yet confirmed stays in the queue after it has issued. If the load does not deliver its data as expected, the instruction requests again with its original age.
=== circuit
图中按 N = 8 画出，分成两块。

- **状态存储** 保存 `older`，共 8 行，每行有一个 8 位寄存器和一个 8 位二选一选择器。选择器决定保持原来的行，还是装入 `valid`。两路数据都先与取反的 `wr` 相与，所以被写入位置的那一列在每一行都变成 0。
- **连接与组合逻辑** 产生 `gnt`。每行用 8 个与门找出“正在请求而且更老”的项，用一个 8 输入或门判断是否存在这样的项。不存在时，最后一个与门放行本行的请求。

矩阵有 N² 位，默认 64 位，全部是触发器。复位后对角线上的 8 位恒为 0，因为一项不会比自己老。
---
The drawing shows N = 8 and has two blocks.

- **State storage** holds `older` as eight rows, each with an 8-bit register and an 8-bit 2-to-1 multiplexer. The multiplexer either keeps the row or loads `valid`. Both inputs are first ANDed with the inverted `wr`, so the column of the written position becomes 0 in every row.
- **Wiring and combinational logic** forms `gnt`. In each row, eight AND gates find the entries that request and are older, and an 8-input OR gate tells whether there is any. If there is none, a final AND gate passes the request of this row.

The matrix has N² bits, 64 by default, all of them flip-flops. After reset, the eight bits on the diagonal stay 0, because no entry is older than itself.
=== flow
更新和选择只通过寄存的 `older` 相连。`wr` 和 `valid` 决定下一周期的矩阵，`req` 和本周期的矩阵决定 `gnt`。因此写入不会影响同一周期的授权。

模块内部没有从 `gnt` 返回的线，反馈经过队列完成：得到授权的项离开后，它在 `valid` 中的位变为 0，这个位置以后由 `wr` 重新写入。

在发射队列里，操作数就绪位、端口的许可和分支撤销信号先合成 `req`。`gnt` 直接作为独热选择器 `mux_onehot` 的选择信号，取出获胜指令的全部内容，中间不需要编码成编号。

详细图从左到右依次是一行的保持与装入、寄存器和选择逻辑，叠放的符号表示每行各有一份。
---
Update and selection meet only at the registered `older`. `wr` and `valid` determine the matrix of the next cycle, while `req` and the matrix of this cycle determine `gnt`. A write therefore never affects the grant of its own cycle.

No wire leads from `gnt` back into the module. The loop closes in the queue: after a granted entry has left, its bit in `valid` is 0, and `wr` later refills the position.

In an issue queue, the ready bits of the operands, the permission of the port and the branch kill signal are first combined into `req`. `gnt` directly drives the select input of the one-hot multiplexer (`mux_onehot`), which delivers the complete contents of the winning instruction. No binary number is needed in between.

The detailed drawing shows, from left to right, how a row is kept or loaded, its register and the selection logic. Stacked symbols exist once per row.
=== state
| 寄存器 | 内容 | 何时改变 |
| --- | --- | --- |
| `older[i][j]` | j 中的项比 i 中的项老 | 写入第 i 项时装入 `valid[j]`；写入第 j 项时清 0；复位清 0 |

每周期最多改变一行和一列。空位置对应的位没有意义。发射队列被冲刷时不清矩阵：所有项都变为无效，以后每次写入都会重新建立自己的行和列。
---
| Register | Holds | Changes when |
| --- | --- | --- |
| `older[i][j]` | the entry in j is older than the entry in i | loads `valid[j]` when entry i is written; cleared when entry j is written; cleared by reset |

At most one row and one column change per cycle. Bits that belong to an empty position have no meaning. A flush of the issue queue does not clear the matrix. All entries become invalid, and every later write sets up its own row and column again.
=== timing
`gnt` 由 `req` 和寄存的矩阵组合产生，经过一级与、一个 N 输入或和最后一级与。每周期可以授予一项，同时写入一项。

在周期 t 写入的项从 t+1 起有效，也从 t+1 起按正确的次序参加选择。

整数发射队列单独综合时，最短周期是 1.994 ns。它的最长路径从一项的有效位出发，到达选中的操作内容，中途经过本模块。
---
`gnt` is formed combinationally from `req` and the registered matrix: one level of AND, an N-input OR and a final AND. The module can grant one entry and record one new entry in every cycle.

An entry written in cycle t is valid from t+1 on, and from t+1 on it takes part in the selection with the correct order.

When the integer issue queue is synthesized on its own, its shortest clock period is 1.994 ns. Its longest path starts at the valid bit of an entry and ends at the contents of the selected operation, and it passes through this module on the way.
=== tradeoffs
**内容不动，次序另存。** 另一种做法是让队列始终按年龄排列：有项离开时，后面的项整体前移，固定优先级选择器就能选出最老的一项。这样每一项的全部内容都要能移动，每一位都要多一个选择器。年龄矩阵让内容留在原位，每次写入只更新矩阵的一行和一列。

**只用在离开次序不固定的地方。** Load 队列 `load_queue` 和 Store 队列 `store_queue` 是环形队列，占用和释放都按程序顺序，位置本身就说明年龄。它们用两个 `ps_n` 就能找到最老的请求，不需要矩阵。发射队列中的指令离开的次序不固定，所以要另外记录年龄。

**面积随项数的平方增长。** 默认每个发射队列 8 项。在 33 个应用程序上，把整数队列减到 4 项，核心面积减少 2.5%，周期数增加 5.7%。增加到 12 项，面积增加 3.4%，周期数没有减少（增加 1.5%）。这些数字包含整个队列，不只是矩阵。
---
**Contents stay, order is stored apart.** The alternative is a queue that is always sorted by age: when an entry leaves, all entries behind it move up, and a fixed-priority selector finds the oldest. Then the complete contents of every entry must be able to move, which costs one more multiplexer per bit. With the age matrix the contents stay in place, and a write updates only one row and one column of the matrix.

**Used only where entries leave in any order.** The load queue (`load_queue`) and the store queue (`store_queue`) are circular and allocate and release in program order, so position already tells age. Two `ps_n` find their oldest request without a matrix. Instructions leave an issue queue in no fixed order, so their age has to be recorded separately.

**Area grows with the square of the number of entries.** An issue queue has 8 entries by default. On the 33 application programs, 4 entries per integer queue save 2.5% of the core area and need 5.7% more cycles. Growing to 12 entries adds 3.4% area without saving cycles (+1.5%). These figures cover the whole queue, not only the matrix.
=== verification
`tb_issue` 的参考模型给每一项记下写入的时刻，期望的获胜者就是请求者中时刻最早的一项。1、2、5、8、16 项的矩阵各运行 20,000 个周期：随机的一部分有效项提出请求，随机的项离开，空位随机重新写入。

测试要求每种规模都多次装满。除 1 项的矩阵外，还要求至少有 500 个周期的获胜者排在另一个请求者后面，按位置选择的电路不可能通过。

同一个测试台还在两种发射队列内部检验本模块，共有三种核心配置：默认的三发射、单发射（一条存储管线）和四发射。本模块没有形式化证明。
---
The reference model in `tb_issue` notes the time at which each entry was written. The expected winner is the requesting entry with the earliest time. Matrices of 1, 2, 5, 8 and 16 entries run for 20,000 cycles each. A random part of the valid entries requests, random entries leave, and free positions are refilled at random.

The test requires that every size fills up many times. Except for the matrix of one entry, it also requires at least 500 cycles in which another request with a lower position loses, so a circuit that selects by position cannot pass.

The same test bench checks the module inside both kinds of issue queue, in three core configurations: the default three-wide core, a one-wide core with one memory pipe and a four-wide core. There is no formal proof of this module.
=== ports
wr | 本周期写入的位置，独热或全 0，每周期最多一项 | Position written in this cycle, one-hot or zero; at most one entry per cycle
valid | 当前有效的项，不含本周期正在写入的项 | Entries that are valid now, not counting the one being written
req | 请求被选中的项，必须是有效项 | Entries that ask to be selected; each must be valid
gnt | 得到授权的项，独热；没有请求时全 0 | Granted entry, one-hot; zero when there is no request
=== params
N | 项数，与发射队列的项数相同 | Number of entries, the same as in the issue queue

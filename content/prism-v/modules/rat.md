=== title
寄存器别名表 | Register alias table
=== summary
记录每个架构寄存器的最新值由哪个物理寄存器保存，并能在一个周期内整体换成分支的检查点或已提交的映射。
---
Records which physical register holds the newest value of each architectural register, and can replace the whole map in one cycle by the checkpoint of a branch or by the committed map.
=== why
程序只有 32 个架构寄存器，编译器只能反复使用同一个名字。两条指令先后写同一个寄存器时，它们之间并没有数据传递，但只看名字，第二次写必须等第一次写完，还必须等所有读旧值的指令读完。这种只由重名引起的等待叫假相关。

重命名给每条写寄存器的指令分配一个新的物理寄存器，假相关随之消失。寄存器别名表（RAT）是重命名使用的字典。给它一个架构寄存器号，它回答：程序序上最近一次写这个寄存器的结果，会出现在 96 个物理寄存器（p0 到 p95）中的哪一个。

RAT 的内容是推测的。它包含分支之后尚未确认的指令，也包含会被更老指令的异常作废的指令。因此它必须能很快回到过去某一时刻的内容。否则误预测之后的第一条正确指令会读到错误路径留下的映射。

`rename_unit` 每周期读出最多 6 个源操作数的映射，写入最多 3 个新映射。上级模块 `rename_dispatch` 保存检查点，`commit_unit` 提供已提交的映射。
---
A program has only 32 architectural registers, so a compiler has to use the same name again and again. When two instructions write the same register one after the other, no data passes between them. Judged by the name alone, the second write would still have to wait for the first one and for every instruction that reads the old value. A wait that is caused only by a reused name is called a false dependence.

Renaming gives each instruction that writes a register a new physical register, and false dependences disappear. The register alias table (RAT) is the dictionary that renaming uses. Given an architectural register number, it answers which of the 96 physical registers (p0 to p95) will hold the result of the latest earlier write to that register.

The contents of the RAT are speculative. They include instructions behind branches that are not confirmed yet, and instructions that an exception of an older instruction will cancel. The table must therefore return quickly to what it held at an earlier point. Without this, the first correct instruction after a misprediction would read mappings left behind by the wrong path.

In every cycle `rename_unit` reads the mappings of up to six source operands and writes up to three new mappings. The parent `rename_dispatch` stores the checkpoints, and `commit_unit` supplies the committed map.
=== how
**读。** 六个读口都是组合逻辑，源寄存器号和映射在同一周期内往返。读到的总是本组改名之前的映射。如果同组中更老的指令写了同一个寄存器，由 `rename_unit` 换成那条指令的新寄存器，RAT 自己不处理这种情况。

**写。** 每个真正重命名且要写寄存器的槽给出一位 `we`，写入在周期末生效。同组有几条指令写同一个寄存器时，程序序最后一条生效。

**检查点。** `snap` 是“分支以及同组更老的指令改名之后”的映射。`upto_br` 指出哪些槽计算在内。分支取得标签的那个周期，`rename_dispatch` 把 `snap` 存入检查点存储。

下面的例子中，改名前 x5 对应 p12。三条指令在同一周期重命名：

| 槽 | 指令 | 新寄存器 | 计入检查点 | 该槽之后的 x5 |
| --- | --- | --- | --- | --- |
| 0 | `add x5, x6, x7` | p40 | 是 | p40 |
| 1 | `beq x5, x0, L` | 无 | 是 | p40 |
| 2 | `sub x5, x8, x9` | p42 | 否 | p42 |

周期末 RAT 中 x5 对应 p42，检查点中 x5 对应 p40。如果这条分支被误预测，RAT 取回检查点，x5 回到 p40。`add` 在分支之前，它的结果仍然需要。`sub` 在分支之后，它的映射随之消失。

**同周期的优先级。** 一个周期内可能同时出现几种更新，只有最高的一种生效：

| 优先级 | 条件 | 新的映射来自 |
| --- | --- | --- |
| 1 | 复位 | 第 i 个架构寄存器对应 p_i |
| 2 | `flush` | `arch_map`，即已提交的映射 |
| 3 | `restore` | `restore_map`，即误预测分支的检查点 |
| 4 | 无恢复 | 当前映射加上本组的写入 |

冲刷由队头的指令引起，同周期得到结果的分支比它年轻，也在作废之列，所以冲刷优先。

**x0。** x0 固定对应 p0，不占存储。p0 恒为零并且永远就绪。读 x0 的指令得到 p0，写 x0 的指令不分配寄存器。

**双路径执行。** 该选项默认关闭。启用后每个路径上下文各有一份映射。分叉时另一个上下文复制 `snap`，两个方向从同样的寄存器内容出发。`restore` 只改 `restore_ctx` 指定的上下文，`flush` 改写全部上下文。
---
**Read.** The six read ports are combinational. The register numbers go in and the mappings come back within the same cycle. They always show the map as it was before the current group. If an older instruction of the same group writes the same register, `rename_unit` substitutes the new register of that instruction. The RAT does not handle this case itself.

**Write.** Each slot that is really renamed and writes a register drives one bit of `we`. The writes take effect at the end of the cycle. When several instructions of a group write the same register, the last one in program order wins.

**Checkpoint.** `snap` is the map after renaming the branch and the older instructions of its group. `upto_br` tells which slots count. In the cycle in which a branch receives its tag, `rename_dispatch` stores `snap` in the checkpoint memory.

In the following example x5 maps to p12 at first. Three instructions are renamed in one cycle:

| Slot | Instruction | New register | In the checkpoint | x5 after this slot |
| --- | --- | --- | --- | --- |
| 0 | `add x5, x6, x7` | p40 | yes | p40 |
| 1 | `beq x5, x0, L` | none | yes | p40 |
| 2 | `sub x5, x8, x9` | p42 | no | p42 |

At the end of the cycle the RAT maps x5 to p42, and the checkpoint maps x5 to p40. If the branch was mispredicted, the RAT loads the checkpoint and x5 returns to p40. The `add` stands before the branch, so its result is still needed. The `sub` stands behind the branch, and its mapping disappears.

**Priority within a cycle.** Several kinds of update can occur in the same cycle. Only the highest one takes effect:

| Priority | Condition | The new map comes from |
| --- | --- | --- |
| 1 | reset | architectural register i maps to p_i |
| 2 | `flush` | `arch_map`, the committed map |
| 3 | `restore` | `restore_map`, the checkpoint of the mispredicted branch |
| 4 | no recovery | the current map plus the writes of this group |

A flush is caused by the instruction at the head of the reorder buffer. A branch whose outcome arrives in the same cycle is younger and is cancelled too, so the flush wins.

**x0.** x0 is fixed to p0 and takes no storage. p0 always reads as zero and is always ready. An instruction that reads x0 receives p0. An instruction that writes x0 allocates no register.

**Dual-path execution.** This option is off by default. When it is enabled, each path context has its own map. At a fork the other context copies `snap`, so both directions start with the same register contents. `restore` changes only the context named by `restore_ctx`, while `flush` rewrites all contexts.
=== circuit
图中是默认配置：一个路径上下文，六个读口，三个写口。

- **推测映射存储** 中的 `map` 是 31 个 7 位寄存器。每个寄存器前有三个串联的 2 选 1 选择器，在正常更新、检查点、已提交映射和复位值之间选择，共 93 个。
- **源寄存器读取** 在 `map` 前面补上固定的 x0，得到 32 项的 `cur`，再用六个 32 选 1 选择器得到 `rdata`。
- **新映射与分支检查点** 把三个写入加到 `cur` 的两份拷贝上。`after` 接受全部写入，`snap` 只接受 `upto_br` 允许的写入。两份拷贝各需要三个 5 到 32 的写译码器。
---
The drawing shows the default configuration: one path context, six read ports and three write ports.

- **Speculative map storage** holds `map`, 31 registers of 7 bits. Each register has three 2-to-1 multiplexers in series in front of it. They choose between the normal update, the checkpoint, the committed map and the reset value. There are 93 of them.
- **Source register read** puts the fixed x0 in front of `map`, which gives `cur` with 32 entries. Six 32-to-1 multiplexers produce `rdata`.
- **New map and branch checkpoint** applies the three writes to two copies of `cur`. `after` accepts all writes, `snap` only those that `upto_br` allows. Each copy needs three 5-to-32 write decoders.
=== flow
正常工作时，映射每周期走一个短环：`map` 读出为 `cur`，加上本组写入成为 `after`，周期末写回 `map`。恢复时环路断开，全部 31 项从 `restore_map` 或 `arch_map` 并行装入。

环路上有两个出口。`rdata` 送往 `rename_unit`，成为源操作数的物理寄存器号。`snap` 送往检查点存储，启用双路径时也送往另一个上下文。

详细图第 1 页是当前映射与读口，第 2 页是本组写入与检查点映射，第 3 页是映射寄存器及其恢复选择。
---
In normal operation the map runs through a short loop in every cycle: `map` is read as `cur`, the writes of the group turn it into `after`, and `after` is written back at the end of the cycle. A recovery opens the loop and loads all 31 entries in parallel from `restore_map` or `arch_map`.

The loop has two exits. `rdata` goes to `rename_unit` and becomes the physical register numbers of the source operands. `snap` goes to the checkpoint memory and, with dual-path execution, to the other context.

In the detailed drawing, sheet 1 shows the current map and the read ports, sheet 2 the writes of the group and the checkpoint map, and sheet 3 the map registers with their recovery multiplexers.
=== state
| 寄存器 | 内容 | 何时改变 |
| --- | --- | --- |
| `map` | x1 到 x31 各自对应的物理寄存器号，31 × 7 位，每个路径上下文一份 | 有写寄存器的指令重命名时逐项更新；`restore` 和 `flush` 时整体替换 |

复位后第 i 个架构寄存器对应 p_i，与 `free_list` 和 `commit_unit` 的复位状态一致。
---
| Register | Holds | Changes when |
| --- | --- | --- |
| `map` | the physical register numbers of x1 to x31, 31 × 7 bits, one copy per path context | entry by entry when instructions that write a register are renamed; as a whole on `restore` and `flush` |

After reset, architectural register i maps to p_i. This matches the reset state of `free_list` and `commit_unit`.
=== timing
`rdata` 和 `snap` 是组合输出，`map` 在周期末更新。下一周期重命名的指令因此看到本组的全部写入，连续的指令组之间没有空拍。

恢复用一个周期。设分支在周期 x 执行，结果在 x+1 广播。检查点在 x+1 读出并送到 `restore_map`，从 x+2 起 `map` 就是正确内容。正确路径的第一条指令最早在 x+3 重命名。

单独综合本模块时最小周期是 1.39 ns，最长路径从写地址 `waddr` 经过写译码到达一个映射寄存器。在处理器中，读口之前还有源寄存器号的选择，写口之前还有资源检查，所以这个数字不能单独代表重命名级的速度。
---
`rdata` and `snap` are combinational outputs, and `map` changes at the end of the cycle. The group renamed in the next cycle therefore sees all writes of the current group, and consecutive groups need no gap.

A recovery takes one cycle. Suppose that a branch executes in cycle x and its outcome is broadcast in x+1. The checkpoint is read in x+1 and arrives on `restore_map`, and `map` is correct from x+2 on. The first instruction of the correct path is renamed in x+3 at the earliest.

Synthesized on its own, the module reaches a minimum period of 1.39 ns. The longest path runs from a write address `waddr` through the write decoding to a map register. In the processor, the choice of the source register numbers comes before the read ports and the resource check before the write ports, so this figure alone does not describe the speed of the rename stage.
=== tradeoffs
**触发器而不是存储器阵列。** 恢复要在一个周期内替换全部 31 项，每一项都需要自己的装入选择器，所以映射用触发器实现。单独综合的面积是 38,727.1 µm²。7,304 个单元中只有 217 个是触发器，其余都是读写和恢复所需的组合逻辑。

**检查点而不是等待提交。** 如果不保存检查点，也可以等误预测的分支成为最老的指令，再复制已提交的映射。在 33 个应用程序上，把恢复推迟到这一时刻使周期数增加 8.9%。检查点的代价是每个分支标签 32 × 7 位存储。

**重命名的收益。** 定向程序 `waw_rename` 让相邻指令反复写相同的寄存器。处理器在这个程序上达到每周期 2.94 条指令，接近 3 条的上限，说明重名没有造成等待。
---
**Flip-flops instead of a memory array.** A recovery replaces all 31 entries in one cycle, so every entry needs its own load multiplexers. The map is therefore built from flip-flops. Synthesized alone, the module takes 38,727.1 µm². Only 217 of its 7,304 cells are flip-flops. The rest is combinational logic for reading, writing and recovery.

**Checkpoints instead of waiting for commit.** Without checkpoints, the core could wait until the mispredicted branch is the oldest instruction and then copy the committed map. Delaying the recovery to that moment costs 8.9% more cycles on the 33 application programs. The price of a checkpoint is 32 × 7 bits of storage per branch tag.

**What renaming gains.** The directed program `waw_rename` makes neighbouring instructions write the same registers again and again. The processor reaches 2.94 instructions per cycle on it, close to the limit of 3, which shows that reused names cause no waiting.
=== verification
`tb_rename_tables` 用一个普通数组作为参考模型，每个路径上下文一份。每个周期随机给出读、写、检查点位置、分叉、恢复和冲刷，寄存器号偏向少数几个，使同组重复写同一寄存器的情况经常出现。所有读口和 `snap` 的每一项都与模型比较。

五种配置覆盖 1 到 4 发射、一个和两个路径上下文，各运行 30,000 个周期。重要的重合情况必须真的出现过，否则测试失败，例如同组重复写、分支之后仍有写入、冲刷与恢复同时到来。

`tb_rename_dispatch` 把本模块放进完整的重命名、分支和提交环路中，核对每条指令读到的是哪一条指令的结果。
---
The reference model in `tb_rename_tables` is a plain array, one per path context. Every cycle draws random reads, writes, checkpoint positions, forks, recoveries and flushes. The register numbers favour a few registers, so that groups often write the same register twice. All read ports and every entry of `snap` are compared with the model.

Five configurations cover one to four wide machines with one and with two path contexts, for 30,000 cycles each. Important coincidences must really have happened or the test fails, for example two writes to one register in a group, a write behind the branch, and a flush together with a recovery.

`tb_rename_dispatch` places the module in the complete loop of rename, branch and commit, and checks for every instruction which earlier instruction produces the operands it reads.
=== ports
ctx | 本周期重命名的路径上下文；默认配置只有一个上下文，不使用 | Path context that is renamed in this cycle; unused in the default configuration, which has one context
raddr | 各槽两个源操作数的架构寄存器号 | Architectural register numbers of the two source operands of each slot
rdata | 对应的物理寄存器号，本组改名之前的映射 | The matching physical register numbers, as mapped before this group
we | 每槽一位：该指令已重命名并写寄存器 | One bit per slot: the instruction is renamed and writes a register
waddr | 各槽的目的架构寄存器号 | Architectural destination register of each slot
wdata | 各槽新分配的物理寄存器号 | Physical register newly allocated to each slot
upto_br | 每槽一位：不比本组的分支年轻，计入检查点 | One bit per slot: not younger than the branch of the group, so it belongs to the checkpoint
snap | 分支及同组更老指令改名之后的映射 | Map after renaming the branch and the older instructions of its group
fork_en | 分叉：另一个上下文复制 `snap` | Fork: the other context copies `snap`
restore | 误预测恢复：装入 `restore_map` | Misprediction recovery: load `restore_map`
restore_ctx | 要恢复的上下文；默认配置不使用 | Context to recover; unused in the default configuration
restore_map | 从检查点存储读出的映射 | Map read from the checkpoint memory
flush | 冲刷：装入 `arch_map` | Flush: load `arch_map`
arch_map | 提交单元维护的已提交映射 | Committed map, maintained by the commit unit
=== params
NR | 读口数，每槽两个源操作数，默认 2N = 6 | Number of read ports, two source operands per slot; 2N = 6 by default

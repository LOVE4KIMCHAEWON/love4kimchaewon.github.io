=== title
重排序缓冲 | Reorder buffer
=== summary
环形队列，保存从重命名到退休之间的全部指令，让乱序产生的结果按程序顺序对软件可见。
---
A circular queue that holds every instruction from rename to retirement, so that results produced out of order become visible to software in program order.
=== why
指令只要操作数就绪就会离开发射队列，所以一条加法可能比更老的、在 Cache 中缺失的 Load 早完成几百个周期。如果每个结果一产生就改变架构状态，那么当这条 Load 发生异常时，更年轻的指令已经改写了寄存器，异常处理程序无法让程序从原处继续。

重排序缓冲（ROB）把“完成”和“可见”分开。执行只给对应的项打上完成标记，提交单元查看最老的几项并按顺序让它们退休。因此在任何时刻，架构状态都等于某条指令之前的程序全部执行完的状态。

程序顺序也让恢复变得便宜。比误预测分支年轻的指令都排在它后面，丢弃错误路径只需要把尾指针移回去。

队列的大小决定了处理器能看多远。当一条 Load 在队头等待主存时，重命名只能继续到后面的空项用完为止。
---
An instruction leaves its issue queue as soon as its operands are ready, so an addition can finish hundreds of cycles before an older load that missed in the cache. If every result changed the architectural state at once, an exception on that load would find registers that younger instructions had already overwritten, and the handler could not resume the program.

The reorder buffer (ROB) separates "finished" from "visible". Execution only marks an entry as done. The commit unit looks at the oldest entries and retires them in order. At any moment the architectural state therefore equals the state after some whole number of instructions.

Program order also makes recovery cheap. Everything younger than a mispredicted branch sits behind it in the queue, so dropping the wrong path means moving the tail pointer back.

The size of the queue limits how far the core can look ahead. When a load waits for memory at the head, renaming continues only until the free entries behind it are used up.
=== how
一项依次经过四步：

| 步骤 | 周期 | 动作 |
| --- | --- | --- |
| 占用 | 重命名，t | 从队尾占用 `alloc_n` 项，项号由 `alloc_idx` 给出。这些项的 `valid` 仍为 0 |
| 写入 | 分派，t+1 | 内容由 `wr_d` 送到，`valid` 置 1。不需要执行的指令写入时 `wr_done` 就是 1 |
| 完成 | 结果上 CDB，或分支得到结果 | `done` 置 1。执行中发现的异常记入 `exc` |
| 退休 | 位于最老的 N 项之中 | 提交单元读出该项，通过 `pop_n` 把它移出队列 |

占用和写入分成两步，是因为重命名必须在本周期就知道空项够不够，而完整的内容要晚一级才准备好。在两者之间的那个周期，`valid` 还是 0，提交单元不会看到尚未写好的项。

**分支恢复。** 分支误预测时 `kill` 有效，`kill_idx` 指出这条分支。如果没有别的路径存活，`rollback` 为 1：尾指针移到该分支的下一项，比它年轻的项在同一周期变为无效。启用双路径执行时，存活路径的项可能夹在死亡路径的项之间，尾指针不能移动。这时只把上下文等于 `kill_ctx` 的年轻项标为 `dead`。它们保留原位，到达队头后直接弹出，不改变任何状态。

**冲刷。** 异常、存储顺序违例和 MRET 会在一个周期内清空整个队列，指针、占用数、`valid` 和 `dead` 全部归零。
---
An entry passes through four steps:

| Step | Cycle | What happens |
| --- | --- | --- |
| Reserve | rename, t | `alloc_n` entries are taken at the tail. Their numbers appear on `alloc_idx`. Their `valid` bits stay 0 |
| Write | dispatch, t+1 | The contents arrive on `wr_d` and `valid` is set. An instruction that needs no execution is written with `wr_done` = 1 |
| Complete | result on a CDB, or branch outcome known | `done` is set. An exception found during execution is recorded in `exc` |
| Retire | among the oldest N entries | The commit unit reads the entry and removes it through `pop_n` |

Reserving and writing are separate steps because rename must know in its own cycle whether enough entries are free, while the complete contents are ready only one stage later. In the cycle between the two, `valid` is still 0, so the commit unit cannot see an entry that has not been written.

**Branch recovery.** When a branch was mispredicted, `kill` is active and `kill_idx` names the branch. If no other path is alive, `rollback` is 1: the tail moves to the entry after the branch, and the younger entries become invalid in the same cycle. With dual-path execution, entries of the surviving path may lie between entries of the dead path, so the tail cannot move. Only the younger entries whose context equals `kill_ctx` are then marked `dead`. They keep their place and are removed when they reach the head, without changing any state.

**Flush.** An exception, a memory order violation or MRET empties the queue in one cycle. Pointers, occupancy, `valid` and `dead` return to zero.
=== circuit
图中是默认配置：N = 3，64 项。

- **头尾指针（环形队列）** 保存队尾 `tp`，并算出从队头到分支的距离 `span`。平时队尾加上 `alloc_n`，回退时改取 `kill_idx` + 1。
- **占用、满与空检测** 另外维护一个 7 位计数。队满和队空时头尾指针相等，只有计数能区分两者。三个比较器由它得到 `room`。
- **冲刷：年龄比较与命中** 每项各有一组比较器，同时判断 64 项是否比该分支年轻。队列是环形的，所以比较要考虑是否绕回。
- **表项存储** 是 64 × 60 位的触发器阵列，有三个写口。四个状态位与它分开存放，因为恢复时一个周期要改很多项的 `valid` 或 `dead`。
- **提交选择：读出队头** 有三组 64 选 1 选择器，分别读出最老的三项。
---
The drawing shows the default configuration: N = 3 and 64 entries.

- **Head and tail pointers (circular queue)** stores the tail `tp` and computes `span`, the distance from the head to the branch. The tail normally adds `alloc_n`. On a rollback it takes `kill_idx` + 1 instead.
- **Occupancy, full and empty** keeps a separate 7-bit count. Head and tail are equal both when the queue is full and when it is empty, and only the count tells the two apart. Three comparators derive `room` from it.
- **Flush: age comparison and hit** has one group of comparators per entry and decides for all 64 entries at once whether they are younger than the branch. The queue is circular, so the comparison takes wrap-around into account.
- **Entry storage** is an array of 64 × 60 flip-flops with three write ports. The four status bits are stored apart from it, because a recovery changes `valid` or `dead` of many entries in one cycle.
- **Commit selection: read the head** has three 64-to-1 multiplexers, one for each of the three oldest entries.
=== flow
内容只写一次、只读一次：从分派级按 `wr_idx` 写入，执行期间留在原位，到队头时读出。计算结果从不经过 ROB。数值由功能单元直接写进物理寄存器堆，ROB 只从 `cp_idx` 收到“哪一项完成了”。

模块内部有一条重要的环：年龄比较使用 `head`，得到的 `younger` 和 `hit` 又去更新有效位和作废位。

详细图的第 1 页是指针与占用，第 2 页是队头读出，第 3 页是年龄比较，第 4、5 页是有效位和作废位，第 6 页是内容、完成位和异常位的写口。目录页列出一项的全部字段：目的寄存器及其新的物理寄存器、Load/Store 标志与队列位置、路径上下文、PC 和异常原因。
---
The contents are written once and read once. They enter from the dispatch stage at position `wr_idx`, stay in place while the instruction executes, and are read at the head. Computed values never pass through the ROB. A functional unit writes its value straight to the physical register file, and `cp_idx` only tells the ROB which entry has finished.

One loop inside the module matters: the age comparison uses `head`, and its results `younger` and `hit` update the valid and dead bits.

In the detailed drawing, sheet 1 shows pointers and occupancy, sheet 2 the read-out at the head, sheet 3 the age comparison, sheets 4 and 5 the valid and dead bits, and sheet 6 the write ports of the contents, the done bits and the exception bits. The index sheet lists the fields of an entry: destination register and its new physical register, load and store flags with their queue positions, path context, PC and exception cause.
=== state
| 寄存器 | 内容 | 何时改变 |
| --- | --- | --- |
| `mem` | 每项 60 位内容 | 分派写入 |
| `valid` | 该项已写入一条指令 | 分派置 1；弹出、回退、冲刷清 0 |
| `done` | 执行完成 | 分派、CDB 或分支结果写入 |
| `dead` | 该项属于已撤销的路径 | 不回退的 `kill` 置 1；弹出、回退、冲刷清 0 |
| `exc` | 有待处理的异常 | 分派写入，完成时可置 1 |
| `tp`、`hd_idx`、`count` | 队尾、最老 N 项的编号、占用数 | 占用、退休、恢复 |

复位和冲刷只清除 `valid`、`dead` 和指针。`valid` 为 0 时其余位没有意义。冲刷优先于同周期的一切更新。回退优先于占用，恢复周期内重命名也不会占用新项。
---
| Register | Holds | Changes when |
| --- | --- | --- |
| `mem` | 60 bits of contents per entry | dispatch writes it |
| `valid` | the entry holds a written instruction | set by dispatch; cleared by removal, rollback and flush |
| `done` | execution has finished | written by dispatch, a CDB or a branch outcome |
| `dead` | the entry belongs to a cancelled path | set by `kill` without rollback; cleared by removal, rollback and flush |
| `exc` | an exception is pending | written by dispatch, may be set at completion |
| `tp`, `hd_idx`, `count` | tail, numbers of the oldest N entries, occupancy | reservation, retirement, recovery |

Reset and flush clear only `valid`, `dead` and the pointers. The other bits have no meaning while `valid` is 0. A flush wins over every other update in the same cycle. A rollback wins over reservation, and rename does not reserve entries in a recovery cycle anyway.
=== timing
`room` 和 `empty` 由占用计数经过一级比较得到，`alloc_idx` 由队尾加一个小常数得到，所以重命名在周期开始不久就能用上它们。

队头各输出由寄存的 `hd_idx` 组合读出。周期 c 出现在 CDB 上的结果在 c 末写入 `done`，提交单元在 c+1 看到它。因此一条指令最早在结果广播后的下一个周期退休。

恢复只占一个周期：`kill` 有效的那个周期里完成 64 项的年龄比较，并在周期末更新 `valid`、`dead` 和尾指针。单独综合本模块时，最长的路径正是这一条：从寄存的队头项号出发，经过年龄比较，到达某一项的有效位。
---
`room` and `empty` come from the occupancy count through one level of comparison, and `alloc_idx` from the tail plus a small constant, so rename has them early in its cycle.

The head outputs are read combinationally with the registered `hd_idx`. A result that is on a CDB in cycle c sets `done` at the end of c, and the commit unit sees it in c+1. An instruction therefore retires at the earliest one cycle after its result was broadcast.

Recovery takes one cycle. While `kill` is active, all 64 entries are compared with the branch, and `valid`, `dead` and the tail are updated at the end of that cycle. When the module is synthesized on its own, this is the longest path: it starts at the registered head number, passes the age comparison and ends at the valid bit of an entry.
=== tradeoffs
更大的 ROB 能在缺失期间看到更远的指令，但要占用面积。在 33 个应用程序上，把 64 项减为 16 项节省 7.8% 的核心面积，周期数增加 24.3%。增加到 128 项（同时把物理寄存器增加到 160 个）面积增加 28.4%，周期数只减少 0.2%。所以默认取 64 项。

项里不保存计算结果。数值只放在物理寄存器堆中，每项因此很小，提交时也不需要结果选择器。代价是需要空闲列表和提交侧的映射表来判断物理寄存器何时可以重新使用。
---
A larger ROB sees further past a cache miss but costs area. On the 33 application programs, 16 entries instead of 64 save 7.8% of the core area and need 24.3% more cycles. Growing to 128 entries, together with 160 physical registers, adds 28.4% area and saves only 0.2% of the cycles. The default is therefore 64.

Entries do not store computed values. Values live only in the physical register file, which keeps an entry small and removes result multiplexers from commit. The price is a free list and a commit-side map that decide when a physical register can be used again.
=== verification
`tb_rob` 的参考模型是一个按程序顺序排列的普通队列，项号直接由“队头 + 位置”得到。随机激励把占用、分派、乱序完成、分支结果、两种恢复方式、退休和冲刷混合在同一周期，在 1 到 4 发射、8 到 64 项的四种配置上各运行 150,000 个周期。

`tb_rename_dispatch` 把真实的重命名、恢复控制、提交单元和分支单元与 ROB 连在一起，核对每条退休指令的顺序和 PC。

另有一项形式化证明，针对 2 发射、4 项、两个路径上下文的 ROB，证明只有已经完成的连续前缀才会退休。该证明对周期数没有上限，但只覆盖这一组参数。
---
The reference model in `tb_rob` is a plain queue in program order, so entry numbers follow from head plus position. Random stimuli mix reservation, dispatch, out-of-order completion, branch outcomes, both kinds of recovery, retirement and flush in the same cycle, for 150,000 cycles in each of four configurations from one to four wide and from 8 to 64 entries.

`tb_rename_dispatch` connects the real rename, recovery, commit and branch units to the ROB and checks the order and the PC of every retired instruction.

A formal proof covers a two-wide ROB with four entries and two path contexts. It shows that only a finished, contiguous prefix of the queue retires. The proof has no cycle bound but holds only for these parameters.
=== ports
flush | 清空队列（异常、存储顺序违例、MRET） | Empty the queue (exception, memory order violation, MRET)
alloc_idx | 从队尾起的 N 个项号，供本周期重命名使用 | Numbers of the N entries starting at the tail, for this cycle's rename
room | `room[i]` 为 1 表示至少有 i+1 个空项 | `room[i]` = 1 means at least i+1 entries are free
empty | 队列为空，串行化指令等待它 | The queue is empty; serializing instructions wait for it
alloc_n | 本周期占用的项数 | Number of entries reserved in this cycle
wr | 每个分派槽一位：写入该项 | One bit per dispatch slot: write the entry
wr_idx | 写入的项号 | Entry number to write
wr_d | 项的内容 | Contents of the entry
wr_done | 写入时就已完成，不需要执行 | Already finished when written; needs no execution
wr_dead | 分派的同一周期被分支作废 | Squashed by a branch in its dispatch cycle
cp_valid | 每条 CDB 一位：有结果完成 | One bit per CDB: a result has completed
cp_idx | 完成的项号 | Entry number that completed
cp_exc | 完成时带有异常 | The instruction completed with an exception
br_valid | 有一条分支得到结果，该分支同时完成 | A branch outcome is known; this also completes the branch
br_idx | 该分支的项号 | Entry number of that branch
br_exc | 跳转目标未按 4 字节对齐 | The jump target is not aligned to 4 bytes
kill | 本周期撤销一条错误路径 | A wrong path is cancelled in this cycle
kill_idx | 造成撤销的分支的项号 | Entry number of the branch that causes it
kill_ctx | 被撤销路径的上下文 | Path context being cancelled
rollback | 没有其他存活路径，尾指针可以直接退回 | No other path is alive, so the tail can move back
head | 队头项号 | Entry number at the head
hd_valid | 最老 N 项是否已写入 | Whether each of the oldest N entries has been written
hd_done | 最老 N 项是否已完成 | Whether each of the oldest N entries has finished
hd_dead | 最老 N 项是否已作废 | Whether each of the oldest N entries is dead
hd | 最老 N 项的内容 | Contents of the oldest N entries
hd_idx | 最老 N 项的项号 | Entry numbers of the oldest N entries
pop_n | 本周期弹出的项数，包括作废项 | Entries removed in this cycle, dead ones included
count | 占用的项数，0 到 ROB_SZ | Number of occupied entries, 0 to ROB_SZ
=== params
CW | 计数位宽，能表示 0 到 N | Width of a count from 0 to N
=== faults
回退时把分支本身也一起删掉 | rollback removes the branch as well
绕回之后的年轻项没有被清除 | younger entries behind the wrap survive
在分派周期被作废的指令仍然退休 | instruction squashed in its dispatch cycle retires
重新使用的项继承了被作废指令的异常 | reused entry inherits the exception of a squashed instruction
分派同时被作废的项在队尾之后变为有效 | entry squashed while being dispatched becomes valid behind the tail
在回退周期弹出的项重新变为有效 | entry popped in the cycle of a rollback becomes valid again
在回退周期退休的项仍被计入占用数 | entries that retire in the cycle of a rollback stay counted

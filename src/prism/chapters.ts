// Section address, localized headings and abstracts, hardware example, optional dashboard group.
export const chapters=[
 ['architecture/pipeline','取指与流水线','Pipeline organization','取指和执行之间有多个队列。一次访存延迟不再自动阻塞整条流水线。','Queues decouple prediction, delivery, execution and retirement. A long load need not stop the whole machine.','ooo_core','micro'],
 ['architecture/profile','指令与异常','ISA and traps','RV32IM 以 32 位指令为基本单位，机器模式提供精确异常。','RV32IM uses 32-bit instructions. The machine-mode implementation takes precise traps.','csr_file',''],
 ['architecture/configuration','配置与资源','Configuration and resources','比较单发射顺序核和四种乱序宽度的结构资源。','Compare the in-order reference and four out-of-order widths.','rename_dispatch','cores'],
 ['architecture/features','推测机制','Speculative execution','哪些机制能重叠执行，哪些结构负责恢复？','Overlap work through prediction and recover when the assumption fails.','recovery_ctrl','ablation'],
 ['architecture/interfaces','接口协议','Interface contracts','沿请求、接受、完成和取消四种事件检查模块间连接。','Follow requests, acceptance, completion and cancellation across boundaries.','ooo_axi_top',''],
 ['architecture/timing','时序与状态机','Timing and state machines','十六个仿真时序窗口与四张状态转换图。','Sixteen simulation windows and four state-transition diagrams.','retirement',''],
 ['performance/benchmarks','基准测试','Workloads and throughput','逐程序对比三发射核和顺序核，查看缓存与分支对执行的影响。','Compare W3 with in-order program by program. Trace variation to stalls and memory behavior.','inorder_top','cores'],
 ['performance/design-space','设计空间探索','Design space exploration','37 个变体展示资源、周期数与面积的关系。','Explore 37 variants and the relationship between resources, cycles and area.','lsu','dse'],
 ['performance/ablation','消融研究','Ablation study','19 个配置隔离预测、乱序访存和预取的影响。','Nineteen configurations isolate changes to prediction, memory ordering and prefetch.','memdep_pred','ablation'],
 ['performance/synthesis','综合、面积与功耗','Mapping, area and power','面积、静态时序和统一活动率功耗的估算范围。','Examine mapped area, timing boundaries and power at fixed switching activity.','ooo_top','cores'],
 ['performance/methodology','实验方法','Experimental method','使用相同 ELF 和各自时钟，分离周期改善与频率差异。','Use identical binaries and independent clocks to separate cycles from frequency.','inorder_p3_top','micro'],
 ['verification/formal','性质与假设','Properties and assumptions','局部证明依赖接口契约，证明范围由实例参数和环境约束决定。','Local proofs rely on producer contracts, concrete parameters and legal environment assumptions.','rob','']
] as const;
export const pathsByChapter=chapters.map(c=>c[0]);

import { groupOf,moduleTitle,summary,type Module } from './index.ts';
import type { Both, ModuleText } from './text.ts';
import terms from './signals.json' with {type:'json'};
const pair=(zh:string,en:string):Both=>({zh,en});
const axi:Record<string,string[]>={
  ar:['读地址','Read address'],aw:['写地址','Write address'],r:['读数据','Read data'],b:['写响应','Write response'],w:['写数据','Write data'],
  burst:['突发模式','Burst type'],len:['传输拍数减一','Beats minus one'],size:['每拍字节数的二进制对数','Log₂ bytes per beat'],resp:['响应状态','Response status'],last:['最后一拍','Final beat'],strb:['有效字节掩码','Byte strobes']
};
const abbreviations:Record<string,string[]>={
  W:['数据位宽','Data width'],N:['并行规模','Parallelism'],DEPTH:['深度','Depth'],STAGES:['流水级数','Pipeline stages'],IDW:['编号位宽','ID width'],IW:['索引位宽','Index width'],NC:['客户数量','Client count'],NR:['读端口数','Read ports'],NW:['写端口数','Write ports'],SETS:['组数','Sets'],WAYS:['组相联度','Ways per set'],KOGGE:['前缀树拓扑选择','Prefix tree topology'],BYPASS:['旁路使能','Enable bypass'],BOOT:['启动地址','Boot address'],MEM_BASE:['内存起始地址','Memory base address'],MEM_AW:['内存地址位宽','Memory address bits'],MUL_STAGES:['乘法级数','Multiplier stages'],DW:['数据位宽','Data width'],BEATS:['每次突发拍数','Beats per burst'],READ_ONLY:['只读模式','Read-only mode'],LSB_FIRST:['低位优先','Low-bit priority']
};
const lex:Record<string,string[]>=terms;
function describe(m:Module,p:Module['ports'][number]):Both {
 const key=p.name;
 const special:Record<string,string[]>={
   'sum_eq.k':['目标和值','Target sum'],'branch_unit.b':['执行级的分支记录','Branch entry in execute'],
   'bpu.rs':['返回栈快照','Return stack snapshot'],'csa_tree.c':['移位进位向量','Shifted carry vector'],
   'decoder.d':['译码控制记录','Decoded controls'],'pipe_mult.p':['乘积输出','Product'],
   'dcache.f':['预取','Prefetch'],'icache.p':['预取','Prefetch'],'dcache.p':['访存管线','Memory pipe'],
   'mem_pipe.c':['数据缓存','Data cache'],'load_queue.rs':['加载结果','Load result'],'mem_pipe.rs':['加载结果','Load result']
 };
 const bus=/^(ar|aw|r|b|w)(addr|burst|size|len|id|ready|valid|resp|last|data|strb)$/.exec(key);
 const words=bus?bus.slice(1):key.split('_');
 const tokens=words.map((word,i)=>{
   if(bus)return axi[word]||lex[word]!;
   if(i===0){
     const custom=special[m.name+'.'+word];if(custom)return custom;
     if(word==='rd'&&['branch_unit','dispatch_unit','int_cluster','rename_dispatch'].includes(m.name))return ['重定向','Redirect'];
     if(word==='rd'&&words.length>1)return ['读取','Read'];
     if(word==='s'&&words.length>1)return ['存储','Store'];
   }
   return lex[word]||[word,word];
 });
 return pair(p.meaning||tokens.map(t=>t[0]).join(' · '),tokens.map(t=>t[1]).join(' · '));
}
export function watch(name:string){
 const id=groupOf(name).id;
 if(['load-store','caches'].includes(id))return {lab:'store_forward',text:pair('对照存储队列的字节掩码与加载结果。','Compare store byte enables with the load result.')};
 if(['front-end','rename'].includes(id))return {lab:'dual_path',text:pair('比较两个上下文在分叉时的状态。','Compare the contexts at a fork.')};
 return {lab:'mispredict',text:pair('按 M 定位分支重定向，检查前后两拍的状态。','Press M and inspect the cycles on either side of a redirect.')};
}
const timing:Record<string,string>={
  "dff": "Sample D at the rising edge and hold the captured bit until the next edge.",
  "dffr": "Synchronous reset selects zero at the input. The rising edge captures the selected value.",
  "dffre": "Reset wins over enable. When neither is asserted the feedback path preserves Q.",
  "counter": "Reset clears the count. On enabled edges a carry propagates through the half adders and overflow wraps.",
  "register": "The rising edge restores RV on reset, loads the input when enabled or holds the old word.",
  "fifo": "A push writes the current tail before advancing it. A pop advances the head. Occupancy distinguishes empty from full.",
  "lru_matrix": "Each pair records relative recency. A touch updates the selected row and column together so the other pairs keep their order.",
  "mult_stage": "When ready, latch sum, carry, multiplicand, remaining multiplier bits, final digit sign and validity together.",
  "pipe_reg": "A ready input boundary admits a new valid bit and payload together. Otherwise the output remains stable.",
  "ram_1r1w": "A group changes only when its own write enable selects it at the write address.",
  "regfile_mp": "Each enabled write port updates its addressed word. Check port priority when destinations coincide.",
  "rps4": "The two-bit count advances every cycle even without a grant. Synchronous reset returns priority to zero.",
  "rr_arbiter": "The pointer advances every clock, wrapping from N−1 to zero. Grant acceptance does not control rotation.",
  "rr_arbiter_hs": "Acceptance moves the pointer past the winner. A stalled grant is held for the same requester.",
  "blocking_cache": "Write hits update data and the dirty bit. A miss captures the requested line and eviction state before the controller starts service.",
  "bpu": "Prediction state lives in the target, direction and confidence tables. Compare the current lookup with subsequent training events.",
  "branch_table": "Rename reserves a tag with an empty allocation set. Dispatch records recovery state and adds younger physical destinations.",
  "branch_unit": "The execute-stage redirect precedes the registered resolution broadcast. With early recovery disabled the branch waits for the head.",
  "btb": "Updating an existing branch overwrites its slot. A new target uses the replacement pointer of its own set.",
  "busy_table": "Wakeup records readiness and speculative load dependence together. The dependence shifts each cycle while a failed load can retract readiness.",
  "commit_unit": "A special head event is registered before flushing on the following cycle. Old physical destinations are released after the commit decision.",
  "conf_estimator": "Correct predictions increment a counter up to the threshold. A miss resets the counter.",
  "csr_file": "Ordinary writes require CSR enable. Trap entry captures the exception PC, cause and auxiliary value for software.",
  "dcache": "Banks hold persistent state. A conflict may reject a request even if another bank completes its own access.",
  "dcache_bank": "A fill installs the new line and moves the displaced line toward victim storage. A dirty eviction may need writeback space.",
  "decode_queue": "The N valid flags form a prefix starting at slot zero. Removal compacts the surviving prefix before refill.",
  "decode_slot": "The decode queue captures the result. Classification occurs before queue state changes.",
  "dir_predictor": "Training reads a counter and computes its successor in one cycle, then writes it back in the next.",
  "dispatch_unit": "The rename registers supply stable inputs. Dispatch computes the queue writes without a separate internal register.",
  "divider": "Capture operands in IDLE, form magnitudes in PREP and normalize in NORM. Hold the final result until accepted.",
  "exec_port": "Issue feeds register read and then execute. Both boundaries must account for a branch kill or failed speculative load.",
  "fetch_ctx": "Advancing by one predicted block selects its target or the next line and shifts the block outcome into history.",
  "free_list": "Refill consumed or invalid candidates. Retired destinations and allocations reclaimed after branch recovery return to the free set.",
  "ftq": "Insertion moves the write pointer. Fetch and prefetch advance independently, allowing the next address to be requested early.",
  "icache": "Reserve a way and mark its tag pending before issuing a miss. The returning identifier locates the fill slot.",
  "instr_buffer": "Advance the circular head by the number consumed and the tail by the number accepted.",
  "isqrt": "START launches a trial multiplication. WAIT tracks the eight-stage multiplier before deciding whether to keep the candidate bit.",
  "issue_queue": "Entries with speculative load dependencies remain allocated after issue. Retaining them permits replay if the producer fails.",
  "load_queue": "Address generation records the address. The memory stage records completion or a sleep reason. A departing store clears its dependency bit.",
  "mem_arbiter": "The pointer records priority. A separate held grant prevents a new contender from displacing a stalled transaction.",
  "mem_issue_queue": "A pending flag identifies unissued work. A hold flag retains issued work until speculative dependencies resolve.",
  "mem_pipe": "Three boundaries separate issue, register read, address generation and memory access. Compare byte enables at the final merge.",
  "memdep_pred": "A violating load trains the predictor at retirement. Periodic clearing lets the machine retry speculation after a phase change.",
  "mshr_file": "Allocation makes an unsent valid entry. Acceptance marks it sent. The final fill releases the entry.",
  "mul_unit": "The high-half selector travels with the operands. A pipeline of STAGES accepts one operation per cycle when running freely.",
  "muldiv_unit": "Multiply metadata moves with the pipeline. Division retains its selected slot until the result is consumed.",
  "operand_bypass": "At the end of register read, capture both register data and the result-bus selection mask.",
  "path_ctrl": "A new branch adds its tag to the path mask. A fork establishes a second context with its own speculative dependencies.",
  "pipe_mult": "Each boundary holds data and validity as one elastic unit. With no backpressure latency equals STAGES cycles.",
  "ras": "A top register supplies the most recent return address. The array write follows a cycle later.",
  "rename_unit": "Latch operation and branch records for dispatch. A redirect holds the affected path for one cycle. Serial operations wait for the ROB to drain.",
  "slot_pipe": "The selected slot crosses two boundaries. Both stages check cancellation and speculative load failure.",
  "store_queue": "Address generation records address, enables, exception and available data. The memory stage finishes ordering checks before committed writes can drain.",
  "stride_prefetcher": "A 16-entry direct-mapped table trains in two stages, separating last-address lookup from stride confirmation.",
  "victim_cache": "Insert into an invalid slot or the least recent one. Store hits merge only enabled bytes.",
  "wakeup_cell": "Initialize readiness from dispatch. A matching wakeup carries a dependence mask so a later failure can retract that wakeup.",
  "wb_buffer": "Enqueue evictions at the tail. Pop the oldest line only on acceptance.",
  "axi4_master_adapter": "Each read slot holds a request ID, line address and accumulated beats. Independent IDs allow responses to interleave.",
  "frontend": "Fetch state lives in the contexts. Round-robin state arbitrates shared work.",
  "int_cluster": "Registered result broadcasts update the physical register file and ROB completion state on the following cycle.",
  "lsu": "A failed speculative load is registered for one cycle before its cancellation reaches dependent operations.",
  "recovery_ctrl": "Path control stores which contexts are active and the unresolved branch tags on which each depends.",
  "rename_dispatch": "The rename unit contains the register boundary between allocation and dispatch. Recovery overrides ordinary map updates.",
  "retirement": "The CSR counter receives the retired count one cycle later. Commit, reorder and CSR logic maintain the other state.",
  "inorder_core": "Each of the four pipeline boundaries carries a valid bit. An invalid slot cannot write a register, access memory or retire.",
  "inorder_top": "Pipeline and cache state belong to the children. The wrapper adds no private storage.",
  "inorder_p3_top": "Selection is combinational at this level. A data access takes priority over a simultaneous fetch.",
  "ooo_axi_top": "State resides in the core and adapter, including per-ID bookkeeping until the final response beat.",
  "ooo_core": "The constituent subsystems retain state independently. A completion broadcast can mark work done long before the head retires it.",
  "ooo_top": "Arbitration keeps a round-robin pointer and a held grant. A response ID selects the destination even after priority has moved."
};
const cost:Record<string,Both>={
 processors:pair('比较时先将周期数乘以该实现的综合周期。四发射比三发射的理想吞吐高，但真实负载平均时间几乎相同。','Multiply cycles by each implementation’s own period. Four-wide issue improves peak throughput but leaves mean application time almost unchanged.'),
 'front-end':pair('指令预取增加流量。禁用它后应用执行时间增加 44.6%。固定延迟模型对额外带宽的代价估计有限。','Fetching ahead adds traffic. Removing instruction prefetch increased time by 44.6% under a model with limited bandwidth penalties.'),
 rename:pair('物理寄存器从 96 减到 48，整机面积减少 12.9%，但执行时间增加 22.3%。','With 48 physical registers instead of 96, core area falls 12.9% while time rises 22.3%.'),
 scheduling:pair('提前唤醒缩短相关链，同时需要在推测失败时取消操作。关闭提前标签的整机时间增加 33.7%。','Early wakeup shortens dependency chains but needs cancellation on failure. Disabling early tags increased whole-core time by 33.7%.'),
 'load-store':pair('单条访存管线可节约 8% 面积，但无法同时处理两个请求。强制加载按序执行会增加 51.8% 时间。','A single pipe saves 8% of area at the cost of simultaneous accesses. Enforcing load order adds 51.8% to execution time.'),
 caches:pair('增加容量会扩大标签和数据选择路径。扩展缓存从 1024 到 4096 B 后，整机面积增加 87.7%。','Capacity increases pressure on tag and data selection. Going from 1024 to 4096 B per main array adds 87.7% to whole-core area.'),
 retirement:pair('更小的在途窗口限制隐藏延迟的机会。ROB 从 64 减到 16 项，时间增加 20.5%。','A smaller window limits latency hiding. Reducing the ROB from 64 to 16 entries increased time by 20.5%.'),
 arithmetic:pair('沿最高位追踪依赖。并行产生中间值可以缩短串行链，也可能增加布线和扇出。','Trace dependencies to the high bit. Parallel partial results can shorten a serial chain while increasing routing and fan-out.'),
 selection:pair('输入规模决定选择网络深度。树形结构缩短逐项判断链，但需要传递中间授权。','Fan-in sets the selection cost. A tree can reduce serial decisions but must distribute intermediate grants.'),
 storage:pair('寄存器阵列的读端口需要选择逻辑。增加端口时还要处理同地址访问。','Flip-flop arrays need read selection. Extra ports introduce same-address cases and wider selection networks.')
};
// In engineering notes the dollar sign in I$ and D$ is literal, not a math delimiter.
const note = (text:string) => text.replaceAll('$', '\\$');

export function reference(m:Module):ModuleText {
 const g=groupOf(m.name),title=pair(moduleTitle(m.name,'zh'),moduleTitle(m.name,'en'));
 const net=(dir:string)=>m.ports.filter(p=>p.direction===dir).map(p=>'`'+p.name+'`');
 const ins=net('input'),outs=net('output');
 const first=ins.slice(0,5).join(', '),last=outs.slice(0,4).join(', ');
 const cells=m.children.map(n=>'`'+n+'`').join(', ');
 const seq=!m.notes.seq.startsWith('无');
 const checks=m.benches.map(n=>'`'+n+'`').join(', ');
 const en=summary(m,'en'),cut=en.indexOf('. '),a=cut<0?en:en.slice(0,cut+1),b=cut<0?'':en.slice(cut+2);
 return {
   title,summary:pair(m.notes.brief,a),faults:new Map(),
   ports:new Map(m.ports.map(p=>[p.name,describe(m,p)])),
   params:new Map(m.parameters.map(p=>{const term=abbreviations[p.name]||[p.local?'展开时计算的局部常量':'配置参数',p.local?'Derived constant':'Configuration parameter'];return [p.name,pair(term[0]!,term[1]!)]})),
   sections:{
     why:pair(g.title.zh+'。'+g.about.zh,g.title.en+'. '+g.about.en),
     how:pair(note(m.notes.comb),b||timing[m.name]||en),
     circuit:cells?pair('本层连接的子模块包括 '+cells+'。','The circuit connects '+cells+'.'):pair('图中展示基本逻辑和信号连接。','The drawing shows the primitive logic and its nets.'),
     flow:pair('对照输入 '+first+'，观察输出 '+last+'。','Locate '+first+' on the input side. Trace the paths ending at '+last+'.'),
     state:pair(note(m.notes.seq+'。'+m.notes.ctrl),timing[m.name]||'The outputs follow the current inputs. No local register preserves an earlier result.'),
     timing:pair(seq?'沿寄存器边界区分本拍的判断和下一拍的状态。':'本层不引入独立寄存器级。',seq?'Compare the pre-edge inputs with the state visible after the active edge.':'This level introduces no independent register stage.'),
     tradeoffs:cost[g.id]||pair('组合延迟取决于扇出和串联深度。检查复制到多位时的负载。','Fan-out and logic depth determine delay. Check the load when this cell is replicated across a word.'),
     verification:pair('相关测试平台为 '+checks+'。单元结果和整机提交比对覆盖不同层次。','Relevant benches include '+checks+'. Bench results cover exercised cases. Retirement comparisons check the architectural boundary.')
   }
 };
}

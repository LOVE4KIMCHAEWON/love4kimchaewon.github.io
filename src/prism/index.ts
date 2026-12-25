/** Structure of the PRISM-V section: its pages, the grouping of the 122 modules and the addresses of its files. */
import { type Lang } from '../lib/lang.ts';
import { fileHref, href, paths } from '../lib/routes.ts';
import names from './names.json' with { type: 'json' };
import reading from './reading.json' with { type: 'json' };
import { chapters } from './chapters.ts';
import hardware from './hardware.json' with { type: 'json' };
import tools from './catalog.json' with { type: 'json' };
import sheets from './sheets.json' with { type: 'json' };
import { hasModule, moduleText, type Both } from './text.ts';

export { hardware, tools };
export type Module = typeof hardware[number];
export const copy = (lang: Lang) => (zh: string, en: string) => (lang === 'zh' ? zh : en);
/** The drawings exist twice, with Chinese and with English text, under the same name. */
export const asset = (path: string, lang: Lang = 'zh') => fileHref(`/prism-v/${lang === 'en' && (path.startsWith('diagrams/')||path.startsWith('figures/')&&!['speedup','cores','ablation','dse'].includes(path.slice(8,-4))) ? 'en/' : ''}${path}`);
export const root = paths.project('prism-v');
export const route = (part = '') => root + (part ? part + '/' : '');
export const link = (lang: Lang) => (part = '') => href(lang, route(part));
export const diagram = (lang: Lang, path: string) => link(lang)('explorer') + '?sheet=' + encodeURIComponent(path);

// Levels and groups --------------------------------------------------------------------------------------------------

export const LEVELS = [
  ['逻辑门', 'Logic gates'], ['基本单元', 'Basic cells'], ['功能块', 'Building blocks'],
  ['微架构单元', 'Microarchitecture units'], ['子系统', 'Subsystems'], ['处理器', 'Processors'],
] as const;
export const levelName = (level: string, lang: Lang) => LEVELS[Number(level[1])]![lang === 'zh' ? 0 : 1];

export interface Group { id: string; title: Both; about: Both; modules: string[] }
const group = (id: string, zh: string, en: string, aboutZh: string, aboutEn: string, modules: string): Group => ({ id, title: { zh, en }, about: { zh: aboutZh, en: aboutEn }, modules: modules.split(' ') });
/** The order a reader follows: the whole machine, the way of an instruction through it, then what everything is built from. */
export const GROUPS: Group[] = [
  group('processors', '处理器', 'Processors', '完整的乱序处理器和顺序处理器。它们决定配置、存储接口和各子系统之间的总线。', 'Complete out-of-order and in-order processors. They fix the configuration, the memory interface and the buses between the subsystems.',
    'ooo_top ooo_axi_top ooo_core inorder_top inorder_p3_top inorder_core'),
  group('front-end', '前端', 'Front end', '预测下一段程序在哪里，提前取回指令，并把它们译成控制信号。', 'Predicts where the program goes next, fetches instructions ahead of time and decodes them into control signals.',
    'frontend bpu btb dir_predictor conf_estimator ras fetch_ctx ftq icache instr_buffer decode_queue decode_slot decoder imm_gen'),
  group('rename', '重命名与恢复', 'Rename and recovery', '为每个结果分配物理寄存器，占用后端资源，并在预测错误时回到检查点。', 'Gives every result a physical register, reserves the resources of the back end and returns to a checkpoint after a wrong prediction.',
    'rename_dispatch rename_unit rat free_list busy_table branch_table dispatch_unit path_ctrl recovery_ctrl'),
  group('scheduling', '调度与执行', 'Scheduling and execution', '找出操作数已就绪的指令，送入执行单元，并把结果直接交给等待它的指令。', 'Finds instructions whose operands are ready, sends them to the execution units and hands results straight to the instructions waiting for them.',
    'int_cluster issue_queue wakeup_cell operand_bypass exec_port slot_pipe alu branch_unit branch_cond mul_unit pipe_mult muldiv_unit divider isqrt hazard_unit'),
  group('load-store', 'Load 与 Store', 'Loads and stores', '计算地址，处理 Load 与 Store 之间的先后关系，并在两者之间转发数据。', 'Computes addresses, keeps loads and stores in the right relation to each other and forwards data between them.',
    'lsu mem_issue_queue mem_pipe load_queue store_queue sq_forward memdep_pred load_align store_align'),
  group('caches', 'Cache 与总线', 'Caches and bus', '让大多数访问不必等待主存，并把缺失和写回安排到存储总线上。', 'Keeps most accesses away from main memory and arranges misses and write-backs on the memory bus.',
    'dcache dcache_bank mshr_file victim_cache wb_buffer stride_prefetcher blocking_cache mem_arbiter axi4_master_adapter'),
  group('retirement', '退休与异常', 'Retirement and exceptions', '按程序顺序确认结果，处理异常和控制寄存器。', 'Confirms results in program order and handles exceptions and control registers.',
    'retirement rob commit_unit csr_file'),
  group('arithmetic', '算术电路', 'Arithmetic circuits', '加法、比较、移位和乘法所用的电路。', 'Circuits for addition, comparison, shifting and multiplication.',
    'prefix_adder cla_adder cla4 ripple_adder add_sub cmp_fast comparator_n sum_eq barrel_shifter booth_row csa32 csa_tree mult_stage popcount'),
  group('selection', '选择与仲裁', 'Selection and arbitration', '在多个请求中选出一个或几个，以及编码、译码和多路选择。', 'Picks one or several of many requests, and encodes, decodes and multiplexes.',
    'ps_n ps_multi ps4_assign ps4_proc ps4_tree ps8_tree age_matrix rr_core rr_arbiter rr_arbiter_hs rps4 priority_encoder onehot_to_bin decoder_n mux_n mux_onehot lru_matrix'),
  group('storage', '存储与队列', 'Storage and queues', '寄存器堆、存储阵列、队列和流水线寄存器。', 'Register files, memory arrays, queues and pipeline registers.',
    'regfile_mp ram_1r1w fifo pipe_reg'),
  group('cells', '基本单元', 'Basic cells', '由几个逻辑门组成的最小功能电路。', 'The smallest useful circuits, made of a few gates each.',
    'full_adder half_adder mux2 decoder2 encoder4 cmp_1b ps2 rps2 register counter'),
  group('gates', '逻辑门', 'Logic gates', '所有结构图最终落到的门和触发器。', 'The gates and flip-flops in which every structural drawing ends.',
    'inv and2 or2 nand2 nor2 xor2 xnor2 mux2_1b dff dffr dffre'),
];
const byName = new Map(hardware.map((m) => [m.name, m]));
export const findModule = (name: string) => byName.get(name);
export const groupOf = (name: string) => GROUPS.find((g) => g.modules.includes(name))!;
{
  const listed = GROUPS.flatMap((g) => g.modules);
  if (listed.length !== hardware.length || new Set(listed).size !== hardware.length || listed.some((name) => !byName.has(name))) throw new Error('GROUPS must name every module exactly once');
}
/** Reading order of the manual. */
export const ORDER = GROUPS.flatMap((g) => g.modules);
export const moduleTitle = (name: string, lang: Lang) => (hasModule(name) ? moduleText(name).title[lang] : names[name as keyof typeof names][lang==='zh'?0:1]!);
export const moduleSummary = (name: string, lang: Lang) => (hasModule(name) ? moduleText(name).summary[lang] : summary(byName.get(name)!,lang));

/** Everything a module contains, itself included. Parts shared by several subsystems appear in each of them. */
export function descendants(name: string, seen = new Set<string>()): Set<string> {
  if (!seen.has(name)) { seen.add(name); byName.get(name)?.children.forEach((child) => descendants(child, seen)); }
  return seen;
}
export const systems = hardware.filter((m) => m.level === 'L4' || m.level === 'L5').map((m) => ({ name: m.name, members: [...descendants(m.name)] }));

// Drawings -----------------------------------------------------------------------------------------------------------

/** `view` is structure, overview, detailed or the number of a sheet of the detailed drawing. */
export function drawing(m: Module, view: string): string | undefined {
  if (view === 'structure') return m.circuit;
  if (view === 'overview') return m.overview || undefined;
  return m.details[view === 'detailed' ? 0 : Number(view)];
}
export function sheetName(m: Module, path: string, lang: Lang): string {
  const L = copy(lang), at = m.details.indexOf(path);
  if (path === m.circuit) return L('电路图', 'Circuit drawing');
  if (path === m.overview) return L('数据通路概览', 'Datapath overview');
  if (at === 0) return m.details.length > 1 ? L('详细数据通路：目录', 'Detailed datapath: index') : L('详细数据通路', 'Detailed datapath');
  const title = (sheets[path as keyof typeof sheets] as (string | number)[])[lang === 'zh' ? 0 : 1] as string;
  return `${L(`第 ${at} 页`, `Sheet ${at}`)}${title ? L('：', ': ') + title : ''}`;
}

export const summary = (m:Module,lang:Lang) => copy(lang)(m.notes.brief, reading[m.name as keyof typeof reading]);
export const sections = [
  ['', '概览', 'Overview','从逻辑门到推测执行。','From logic gates to speculative execution.'],
  ['guide','导读','Walkthrough','跟随一条指令穿过处理器。','Follow an instruction from fetch to retirement.'],
  ['architecture','架构','Architecture','流水线、接口与配置。','Pipeline, interfaces and design choices.'],
  ['manual','硬件手册','Hardware manual','逐级查看接口、实现与验证。','Browse interfaces, implementations and evidence by level.'],
  ['explorer','图纸浏览器','Diagram explorer','在电路与数据通路之间切换。','Switch between circuitry and data movement.'],
  ['debugger','调试器','Debugger','回放分支误预测、转发和双路径。','Replay misprediction, forwarding and dual paths.'],
  ['performance','性能','Performance','对比时钟、程序、面积和配置。','Compare workloads, clocks, area and configurations.'],
  ['verification','验证','Verification','从局部性质到逐条提交比对。','Inspect local proofs and architectural comparisons.'],
  ['tools','工具链','Toolchain','从编译到测量的操作指南。','Reproduce each step from compilation to measurement.'],
  ['glossary','术语与参考','Glossary','术语、参考资料和授权信息。','Terms, technical references and access.']
] as const;
export function entries(lang:Lang) {
  const L=copy(lang);
  return [
    ...sections.map(([part,z,e,zh,en])=>({part:part as string,title:part?L(z,e):'PRISM-V',description:L(zh,en),tags:'RV32IM RISC-V'})),
    {part:'explorer/index',title:L('图纸索引','Drawing index'),description:L('所有 881 张图纸','All 881 drawings'),tags:'SVG'},
    ...chapters.map(([part,z,e,zh,en])=>({part:part as string,title:L(z,e),description:L(zh,en),tags:'PRISM-V'})),
    ...hardware.map(m=>({part:'manual/'+m.name,title:moduleTitle(m.name,lang),description:summary(m,lang),tags:[m.level,...m.ports.map(p=>p.name),...m.children].join(' ')})),
    ...tools.map(t=>({part:'tools/'+t.slug,title:L(t.zh,t.title),description:L(t.purposeZh,t.purpose),tags:t.example}))
  ];
}

export const levels=LEVELS;
export const SECTIONS=sections.map(([part,zh,en])=>({part,zh,en}));
export const entry=(part:string)=>entries('en').some(x=>x.part===part);
export const partsOf=(section:string)=>entries('en').filter(x=>x.part===section||x.part.startsWith(section+'/')).map(x=>x.part);
export const pageTitle=(part:string,lang:Lang)=>part.startsWith('manual/')?moduleTitle(part.slice(7),lang):entries(lang).find(x=>x.part===part)!.title;
/** Include the technical terms a reader sees inside a page, including named signals. */
export function articleText(part:string, lang:Lang):string {
  const chapter=chapters.find(c=>c[0]===part);
  const [section,name]=part.split('/');
  const m=hardware.find(x=>x.name===name);
  if(section==='manual'&&m) return [
    moduleTitle(m.name,lang),m.name,levelName(m.level,lang),summary(m,'en'),...Object.values(m.notes),
    'Circuit design · 电路设计 · Datapath · 数据通路 · '+m.details.length+' detail sheets',
    'Parents 上级模块',...m.parents,'Instances 子模块',...m.children,
    'Signal definitions, directions and elaborated widths · 信号、方向和位宽',
    ...m.ports.map(p=>[p.name,p.direction,p.width,p.meaning].join(' ')),
    'State, control and verification · 时序、控制与验证',...m.benches,...m.proofs,...m.timing
  ].join(' ');
  const t=tools.find(x=>x.slug===name);
  if(section==='tools'&&t) return [t.title,t.zh,t.purpose,'Inputs and outputs · 输入与结果',t.io,
    'Workflow · 操作步骤',t.example,'Dependencies · 依赖',t.deps,'Limitations · 限制',t.limits].join(' ');
  const topics:Record<string,string>={
    guide:'Fetch, decode, rename, dispatch, issue, replay, retirement and recovery. 取指、译码、重命名、分派、发射、重放与提交。从全加器到双路径推测。',
    manual:'Signal widths, port directions, module bindings, register state and control logic. 信号位宽、端口方向、参数绑定、时序逻辑。',
    explorer:'Circuit design and datapath drawings, subsystem filters, sheet navigation, pan and zoom. 电路设计与数据通路，子系统、图页、平移与缩放。',
    debugger:'Replay branch misprediction, store forwarding and dual paths. Local pipetrace 1 import. 分支误预测、存储转发、双路径与波形。',
    performance:'IPC, execution time, CoreMark, Embench, geometric mean speedup, DSE, ablation, SKY130 timing, area and power. 吞吐量、加速比、设计空间、消融实验、综合时序、面积与功耗。',
    verification:'Spike differential regression, unit tests, randomized programs, mutation, formal proof and bounded checking. 差分回归、随机程序、单元测试、植错与形式化证明。',
    tools:tools.map(tool=>tool.title+' '+tool.zh).join(' · '),
    glossary:'AXI4, BTB, CDB, CPI, IPC, CSR, DSE, FTQ, IQ, LSU, MSHR, PRF, RAS, RAT, ROB, SQ, STA. Technical references, attribution and licensing. 技术参考与许可。'
  };
  return ['PRISM-V · Superscalar Out-of-Order RISC-V Processor · RV32IM 超标量乱序处理器',
    chapter?.slice(1).join(' ')||'',topics[section!]||'From logic gates to speculative execution. 122 RTL modules and 881 engineering drawings. 从逻辑门到推测执行。',
    ...sections.map(([,z,en])=>z+' '+en)].join(' · ');
}

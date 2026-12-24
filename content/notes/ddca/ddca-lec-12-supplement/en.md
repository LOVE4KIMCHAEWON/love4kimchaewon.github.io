## I. Pipelined Performance

### 1. Calculating the average CPI

An ideal single-issue pipeline has CPI = 1 in steady operation, but Stalls and Flushes add extra cycles.

$$
\text{CPI}_{avg}=\sum_{i=1}^{n}f_i\text{CPI}_i
$$

where $f_i$ is the share of the corresponding instruction type in the program.

Example: assume each Stall or Flush costs one cycle.

| Instruction type | Share | Probability of Stall / Flush | Average CPI |
| --- | ---: | ---: | ---: |
| Load | 25% | 40% | 1.4 |
| Store | 10% | 0% | 1 |
| Branch | 11% | 25% | 1.25 |
| Jump | 2% | 100% | 2 |
| R-type | 52% | 0% | 1 |

$$
\text{CPI}_{lw}=1\times0.6+2\times0.4=1.4
$$

$$
\text{CPI}_{beq}=1\times0.75+2\times0.25=1.25
$$

$$
\begin{aligned}
\text{CPI}_{avg}&=0.25(1.4)+0.10(1)+0.11(1.25)+0.02(2)+0.52(1)\\
&=1.1475\approx1.15
\end{aligned}
$$

A supplementary generalization: if the extra cycles of each type can be added directly as the problem states, you can use:

$$
\text{CPI}_{avg}=1+\sum_i f_i p_i s_i
$$

- $p_i$: the probability that this type of instruction triggers a Stall or Flush.
- $s_i$: the number of extra cycles caused by each event.

### 2. Calculating the Clock Cycle Time

The final five-stage MIPS pipeline:

![Datapath of the final five-stage pipeline, P101](assets/p101.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Includes Forwarding, Stalling, Always Not Taken and Early Branch Resolution.

The clock period is determined by the slowest timing path. The five representative paths are:

$$
\begin{aligned}
T_{IF}&=t_{pcq}+t_{mem}+t_{setup}\\
T_{ID}&=2(t_{RFread}+t_{mux}+t_{eq}+t_{AND}+t_{mux}+t_{setup})\\
T_{EX}&=t_{pcq}+2t_{mux}+t_{ALU}+t_{setup}\\
T_{MEM}&=t_{pcq}+t_{memwrite}+t_{setup}\\
T_{WB}&=2(t_{pcq}+t_{mux}+t_{RFwrite})
\end{aligned}
$$

$$
T_c=\max(T_{IF},T_{ID},T_{EX},T_{MEM},T_{WB})
$$

Given component delays:

| Component | Symbol | Delay (ps) |
| --- | --- | ---: |
| Register clock-to-Q | $t_{pcq}$ | 30 |
| Register setup | $t_{setup}$ | 20 |
| Multiplexer | $t_{mux}$ | 25 |
| ALU | $t_{ALU}$ | 200 |
| Memory read | $t_{mem}$ | 250 |
| Register file read | $t_{RFread}$ | 150 |
| Register file setup | $t_{RFsetup}$ | 20 |
| Equality comparator | $t_{eq}$ | 40 |
| AND gate | $t_{AND}$ | 15 |
| Memory write | $t_{memwrite}$ | 220 |
| Register file write | $t_{RFwrite}$ | 100 |

| Stage              | Minimum clock period required by the listed path (ps) |
| --------------- | ----------------: |
| IF              |               300 |
| ID              |           **550** |
| EX              |               300 |
| MEM (write path on P100) |               270 |
| WB              |               310 |

![Comparison of the clock period of each stage](assets/clock-period.png)

$$
T_c=T_{ID}=2(150+25+40+15+25+20)=550\text{ ps}
$$

**Why are ID and WB multiplied by 2?**

The Register File is designed to write in the first half of the cycle and read in the second half. The related timing paths in the slides must finish within half a cycle. For example, the ID path needs 275 ps:

$$
\frac{T_c}{2}\geq275\text{ ps}\quad\Rightarrow\quad T_c\geq550\text{ ps}
$$

Note: the MEM formula lists the write path. If you also consider the read path with the same register overhead, it is $30+250+20=300$ ps, which still does not change the maximum in this example. The formulas above correspond to the datapath in the slides and are not fixed formulas that apply to all CPUs.

### 3. Execution Time

$$
T_{CPU}=IC\times\text{CPI}_{avg}\times T_c
$$

Assume the program contains 100 billion instructions:

$$
T_{CPU}=100\times10^9\times1.15\times550\times10^{-12}\approx63\text{ s}
$$

| Microarchitecture | Execution time (s) | Speedup (relative to Single-cycle) |
| --- | ---: | ---: |
| Single-cycle | 95 | 1.00 |
| Multicycle | 133 | 0.71 |
| Pipelined | 63 | 1.51 |

![Comparison of the execution time of three MIPS microarchitectures](assets/execution-time.png)

$$
\text{Speedup}=\frac{T_{old}}{T_{new}}=\frac{95}{63}\approx1.51
$$

A five-stage pipeline does not mean that actual performance improves fivefold. Pipeline register overhead, unbalanced stage delays, Stalls, Flushes and the added control logic all limit performance.

>The slides call the last column Normalized Execution Time, but the values are actually Speedup (baseline time divided by the corresponding execution time). The values are kept here and their meaning is made clear.

## II. More on methods for handling data dependences

### 1. Six basic methods for handling RAW (Flow Dependence):

| Method | Core idea |
| --- | --- |
| Stalling | Detect the dependence and wait for the data to be ready |
| Data Forwarding / Bypassing | Forward data that has already been produced directly to the consumer |
| Compiler Scheduling | Reorder instructions or arrange waiting gaps at compile time |
| Out-of-Order Execution | Execute independent instructions first at run time |
| Value Prediction | Predict the needed data, execute speculatively and verify |
| Fine-Grained Multithreading | Use the waiting time to execute instructions from other threads |

The first three have already been studied in detail. What follows mainly covers the difference between software and hardware scheduling, and fine-grained multithreading. In the classic in-order pipeline in the slides, WAR and WAW hazards can be avoided by reading and writing in program order; more complex microarchitectures need to handle them separately.

## III. Software and hardware instruction scheduling

### 1. Static Instruction Scheduling

The compiler detects dependences and adjusts the instruction order at compile time. The processor executes instructions in the order the compiler specified.

### 2. Dynamic Instruction Scheduling

The processor hardware decides the execution order of instructions at run time, and can execute ready, independent instructions first as long as the program's semantics stay correct.

| | Static Scheduling | Dynamic Scheduling |
| --- | --- | --- |
| Scheduler | Compiler | Hardware |
| Scheduling time | Compile Time | Run Time |
| Run-time information | Hard to obtain accurately | Can schedule according to the actual state |
| Hardware complexity | Usually lower | Usually higher |
| Adaptability | Weaker | Stronger |

### (3) Limitations of static instruction scheduling

It is hard for the compiler to know in advance:

- Variable-length Operation Latency
- Memory Address (at run time)
- Branch Direction (the actual direction)

Profiling can be used to estimate run-time behaviour and help optimize instruction scheduling.

## IV. The semantic gap and instruction set translation
### 1. Semantic Gap

The gap between a high-level language (HLL) and the ISA in instructions, data types and addressing modes.

![Semantic Gap, P112](assets/p112.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

| | Small Semantic Gap | Large Semantic Gap |
| --- | --- | --- |
| ISA | More complex instructions, data types and addressing modes | Simpler instructions, data types and addressing modes |
| Mapping from HLL to ISA | Relatively easy | Relatively hard |
| Optimization burden | Carried more by hardware | Carried more by software |

This is only a conceptual trade-off used for teaching; it does not mean that a simple ISA necessarily corresponds to a simple modern microarchitecture.

### 2. ISA Translation

Introduces a software or hardware translation layer between the external ISA and the internal Implementation ISA, changing how the optimization burden is divided among software, translator and hardware.

![ISA Translation, P113](assets/p113.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

### 3. Real processor examples

| Example                   | Basic idea                                                     |
| -------------------- | -------------------------------------------------------- |
| Rosetta 2 / Apple M1 | Translates x86-64 programs into code that Apple Silicon can execute                      |
| NVIDIA Denver        | Translates ARM instructions into internal code through Dynamic Code Optimization (DCO) and optimizes at run time |
| Transmeta            | Uses Code Morphing Software to translate x86 instructions into internal VLIW instructions          |

![NVIDIA Denver's dynamic code optimization, P116](assets/p116.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

![Transmeta's translation from x86 to VLIW, P118](assets/p118.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group), citing Klaiber, Transmeta White Paper 2000")

Core idea: the externally visible ISA does not have to be the same as the instruction form used by the internal implementation, and the translation layer can also take on instruction reordering and optimization.

## V. Fine-Grained Multithreading (FGMT)

### 1. Basic idea

Fetch instructions from a different thread every clock cycle, hiding the current thread's waiting time by executing instructions from other threads, which improves pipeline utilization.

The simplified model used in the slides: a thread has at most one instruction in the pipeline; only after the previous instruction completes is an instruction fetched from that thread again.

![Timing diagram of five threads fetching in turn](assets/fgmt-timeline.png)

*Supplementary illustration: assumes a five-stage single-issue pipeline, five independent ready threads, fixed round-robin fetching and no other stalls. The same colour means the same thread.*

In this model, two instructions of the same thread never cause data or control hazards in the pipeline at the same time, so the corresponding detection and branch prediction logic can be simplified.

### 2. Hardware implementation

![FGMT datapath, P124](assets/p124.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

What has to be added:

- A separate PC for each thread.
- A separate Register File / Architectural Register State for each thread.
- Thread Selection Logic.
- The corresponding MUXes, and control information for passing the thread identity along.

Multiple threads can share the pipeline, ALU, Cache and other execution resources, without duplicating the whole processor for each thread.

![Structure of a multithreaded pipeline, P128](assets/p128.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group), original author Joel Emer")

The multiple PCs and GPRs in the figure represent independent thread contexts, and Thread Select is used to choose the current thread.

### 3. Advantages and disadvantages

| Advantages | Disadvantages |
| --- | --- |
| Fills otherwise idle cycles with other threads | Needs extra storage for thread contexts |
| Improves overall throughput and pipeline utilization | A single thread fetches less often |
| Improves Latency Tolerance | Adds thread selection control logic |
| Reduces the need for intra-thread dependence detection and branch prediction in the simplified model of the slides | Idle cycles appear when there are not enough threads |
| | Different threads may compete for Cache and Memory, and shared memory accesses may still need dependence handling |

**Core trade-off: sacrifice single-thread performance for higher overall throughput and latency tolerance.**

### 4. Real processor examples

Examples of multithreaded designs such as the CDC 6600, Denelcor HEP and Sun Niagara

![Fine-Grained Multithreading in HEP: structure of a pipeline with a 100 ns cycle and 8 stages](assets/20261207054427.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

![The Sun Niagara multithreaded pipeline, P129](assets/niagara-pipeline.svg " | Redrawn after Kongetira et al., IEEE Micro 2005, via the ETH DDCA slides")

Two reference papers:

![Introduction to fine-grained multithreading in the CDC 6600 and Denelcor HEP, with the papers Thornton 1964 and Smith 1978](assets/20261207054527.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

## VI. Fine-grained multithreading in GPUs

### 1. Warp

A Warp on an NVIDIA GPU consists of 32 threads that share an instruction stream and execute instructions on different data.

### 2. Warp Scheduling

A GPU can schedule different Warps alternately. While one Warp waits for data, other ready Warps are executed, which hides the latency. This way of scheduling in GPUs is similar to the core idea of FGMT, but is not the same as the simplified CPU model above in which "a thread has only one instruction in flight".

![Interleaved Warp execution and context storage in the GTX 285, P133](assets/p133.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group), original author Kayvon Fatahalian")

### 3. Hardware parameters of the GTX 285

| Parameter | GTX 285 example in the slides |
| --- | ---: |
| Threads per Warp | 32 |
| Warps per Core (maximum) | 32 |
| Thread Contexts per Core (maximum) | 1,024 |
| Register Storage per Core | 64 KB |
| Number of Cores | 30 |

$$
30\times32\times32=30,720
$$

![Overall structure of the GTX 285, P134](assets/p134.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group), original author Kayvon Fatahalian")

Note: 30,720 is the maximum number of thread contexts this example can keep; it does not mean that all threads execute at the same time in every clock cycle. The parameters above are also not general specifications of modern GPUs.

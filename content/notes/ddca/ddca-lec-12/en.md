## I. Real pipelines
### 1. Throughput
Because registers have sequencing delay
#### (1) Non-pipelined
The actual total time taken without a pipeline is $T + S$, so the actual throughput is $Throughput = \frac{1}{T + S}$

![Nonpipelined: Tput = 1 / (T + S), with logic of delay T ps between two registers](assets/20261206202354.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

#### (2) Pipelined
With a pipelined design, first take the ideal case, where all stages have the same delay: $T$ is $\frac{T}{k}$. When the delays differ, $T$ is the maximum stage delay, that is $max(T_1, T_2,..., T_n)$, and then
$$
Throughput = \frac{1}{T_{max} + S}
$$

![k-stage pipeline: Tput = 1 / (T/k + S), with a logic delay of T/k ps per stage](assets/20261206202407.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

## II. Pipeline design
### 1. Datapath design
#### (1) Start from the single-cycle datapath
#### (2) Decide how to split it into stages
#### (3) Add pipeline processors to separate the stages
#### (4) Design how data signals propagate across multiple stages
- Data signals should be stored in the pipeline registers
#### (5) Make sure each stage does its own job correctly
- Control lines that cross stages must be handled correctly
### 2. Control logic design
#### (1) Start from the single-cycle control logic
#### (2) Design how control signals are propagated across multiple stages
- Control signals should be stored in the pipeline registers
### 3. Pipeline registers
See the detailed explanation in the previous lecture; it is not repeated here
#### (1) Internal structure of the datapath
The resources of every pipeline register are used in only one stage and are not reused

![The datapath split into stages, with registers between the stages](assets/20261206203602.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

#### (2) Control signals

![Five-stage pipeline datapath, with the control signals WB, M and EX passed along the pipeline registers](assets/20261206203727.png " | Source: adapted from Patterson & Hennessy, Computer Organization and Design (© 2004 Elsevier), via the ETH DDCA slides")

## III. Problems in pipeline design
### 1. Non-ideal pipelines
#### (1) Operations are not identical (not identical operation)
Not all instructions use the same stages; they differ, and some instructions leave certain stages idle

**Solution:** force all instructions through the same pipeline stages; even if some stages do no useful work, the instruction still has to pass through them.
#### (2) Suboperations are not uniform (not uniform suboperation)
Different stages need different time / delay

**Solution:** all pipeline stages use the same clock, and the slowest pipeline stage determines the clock period.
#### (3) Operations are not independent (not independent operation)
Instructions are not independent of each other

**eg.**
```text
ADD x3, x1, x2
SUB x5, x3, x4
```
The second instruction needs the first instruction's result, `x3`

**Solution:** handle Inter-instruction Dependencies correctly, for example with:
- Forwarding / Bypassing
- Stall
- Branch Prediction (for control dependences)
- Flush
### **2. Issues in Pipeline Design**
#### **(1) Balancing the work of each pipeline stage (Balancing Work)**
Decide the number of pipeline stages (Pipeline Depth)\
Decide the operations each stage performs\
Balance the delay of the stages as far as possible to improve throughput
#### **(2) Keeping the pipeline Correct, Moving and Full**
Handle situations that may disrupt the normal operation of the pipeline:

**Handling Dependencies between instructions:**\
Data Dependency\
Control Dependency

**Handling Resource Contention in hardware:** several instructions need the same hardware resource at the same time.\
**Handling Long-latency Operations:** some operations need several clock cycles to complete.
#### **(3) Handling Exceptions and Interrupts**
Exception: an exceptional event caused by the execution of an instruction.\
Interrupt: usually caused by an external event.

Make sure the processor still keeps the correct Architectural State when handling exceptions and interrupts.
#### **(4) Improving Pipeline Throughput further**
Reduce pipeline stalls as much as possible (Minimizing Stalls).

### 3. Pipeline Stalls
#### (1) What is a stall?
The pipeline stops moving
#### (2) Why do stalls happen?
See instruction dependences, hardware resource contention and delayed operations in the previous item

## IV. **Handling Resource Contention**
When two instructions in two different pipeline stages need the same resource
### 1. **Eliminate the Cause of Contention**
Duplicate the resource or increase its throughput
#### (1) Methods
##### ① Separate the instruction memory and the data memory
In the previous chapter they used the same memory
##### ② Add hardware ports
Give the memory multiple read and write ports
#### (2) **Cost:**
Increases hardware area, power consumption and design complexity.
### 2. **Detect resource contention and stall the pipeline (Detect and Stall)**
When several pipeline stages are found competing for the same hardware resource, stall one of the stages and let the other use the resource first.
#### (1) Methods
- In a classic in-order pipeline, the instruction that entered the pipeline earlier is usually allowed to continue first.
- For example, when IF and MEM need to access a single-port memory at the same time, let MEM execute first and stall IF.
#### (2) **Cost:**
Causes pipeline stalls, increases CPI and reduces throughput.
### 3. Example: half-cycle design of the memory
Redesign the clock to give it half cycles: write in the first half and read in the second half, so that everything can be completed within one cycle.\
Strictly speaking, it is not that the first half can only write and only the second half can read; rather, the design guarantees that the second half can read the updated data.

![The register file is written and then read within the same cycle; in the pipeline diagram of six instructions, red lines mark the order from WB to ID](assets/20261206211815.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

#### (1) **One implementation: use both edges of the clock**
The pipeline registers use the rising edge of the clock, but writing uses the falling edge

![Clock waveform: 0 to 100 ps is the First Half, preparing the write data; the write happens at the falling edge at 100 ps; 100 to 200 ps is the Second Half, reading the updated data](assets/20261206212338.png)

#### (2) **In a circuit it can be implemented with a D Flip-Flop:**

![A falling-edge-triggered DFF whose output Q goes through a MUX that selects Read Data by Read Address](assets/20261206212537.png)

#### (3) **Verilog implementation**
Write part:
```text
always @(negedge clk) begin
	if (write_enable)
		registers[write_addr] <= write_data;
end
```
Read part:
```text
assign read_data1 = registers[read_addr1];
assign read_data2 = registers[read_addr2];
```

##### ④ **Cost:**
Either the registers are fast enough, or the period gets longer

## V. Handling data dependences
### 1. Types of data dependence
#### (1) **Flow Dependence (RAW)**
Read After Write: read after writing, similar to the half-cycle design of the memory in the previous item.
$$
\begin{aligned} \textcolor{#D97706}{r_3}&\leftarrow r_1+r_2\\ r_5&\leftarrow\textcolor{#D97706}{r_3}+r_4 \end{aligned}
$$

The later instruction needs to read the result produced by the earlier instruction:
- It is a True Data Dependence.
- It depends on the Value of the data, not on the register name.
- This dependence must be respected; the later instruction cannot complete its computation before the needed data has been produced.
#### (1) **Anti Dependence (WAR)**
Write After Read: write after reading.
$$
\begin{aligned} r_3&\leftarrow\textcolor{#D97706}{r_1}+r_2\\ \textcolor{#D97706}{r_1}&\leftarrow r_4+r_5 \end{aligned}
$$

The later instruction needs to write a register that the earlier instruction needs to read:
- The later instruction may overwrite the value only after the earlier instruction has read the old value.
- It is a Name Dependence, not a true data dependence.
- It arises because the number of Architectural Registers is limited and registers have to be reused.
#### (3) **Output Dependence (WAW)**
Write After Write: write after writing.
$$
\begin{aligned} \textcolor{#D97706}{r_3}&\leftarrow r_1+r_2\\ \textcolor{#D97706}{r_3}&\leftarrow r_6+r_7 \end{aligned}
$$

Two instructions need to write the same destination register:
- It must be ensured that the result of the later instruction is the one kept in the end.
- It is a Name Dependence, not a true data dependence.
- It also arises because the number of architectural registers is limited.
### 2. **How to detect dependences**
#### (1) Interlocking
Detects dependences between instructions in a pipelined processor
#### (2) Scoreboarding
Adds a Valid Bit to each register in the Register File.
- `Valid = 1`: the register's data is available.
- `Valid = 0`: an unfinished instruction still needs to write this register.
- The ID stage checks whether the current instruction's source registers and destination register are all Valid.
- If they are all Valid, continue executing; otherwise Stall.

**Advantage:** the hardware design is simple; each register needs only 1 extra bit.

**Disadvantage:** the detection mechanism is too conservative and may cause unnecessary Stalls because of name dependences.

#### (3) **Combinational Dependence Check Logic**
Uses a combinational logic circuit to compare the source register numbers of the instruction currently in the ID stage with the destination register numbers of the instructions in later pipeline stages.

If they match and the instruction in the later stage needs to write that register, there is a RAW dependence.

Advantage: in a classic five-stage in-order pipeline, there is no need to Stall because of WAR and WAW.

Disadvantage: the hardware logic is fairly complex, and the detection circuit becomes even more complex as the pipeline gets deeper and wider.

**Why does only RAW have a dependence?**\
**① RAW**
```text
ADD r3, r1, r2
SUB r5, r3, r4
```

![RAW: SUB reads r3 in ID in C3, while ADD writes it only in WB in C5: read first, written later](assets/20261207034437.png)

The program requires write before read, but what actually happens in the pipeline is read before write.

Therefore, without extra handling, SUB would read old data.

**Needs Stall or Forwarding**

**② WAR**
```text
ADD r3, r1, r2
SUB r1, r4, r5
```

![WAR: ADD reads r1 in ID in C2, and SUB overwrites r1 only in WB in C6, so the order is correct](assets/20261207034534.png)

The program requires read before write, and the pipeline itself already guarantees read before write.

Because reads happen in the ID stage and writes happen in the WB stage, a later instruction in this kind of in-order pipeline cannot write back early and overwrite data that the earlier instruction has not read yet.

**No Stall needed.**

**③ WAW**
```text
ADD r3, r1, r2
SUB r3, r4, r5
```

![WAW: ADD writes r3 in C5 and SUB writes r3 in C6, writing in program order](assets/20261207034600.png)

Because all instructions write back in the WB stage and pass through the pipeline in program order, the write-back order is never reversed.

**No Stall needed.**

### 3. What to do after detecting a dependence
Usually, when a dependence between instructions is detected, the needed data is not ready yet.

There are two ways to handle it:
#### **(1) Stalling the pipeline**

After a data dependence is detected, immediately stall the dependent instruction so that it waits in the Decode stage until the needed data has been written back to the Register File.

Disadvantage: may cause unnecessary Stalls and reduce pipeline throughput.

#### **(2) Data Forwarding / Bypassing**

**Core idea:** once the data has been produced, it does not have to be written back to the Register File before it can be used.

By adding extra datapaths (Forwarding Paths) and Dependence Check Logic, the result of the Producer Instruction is passed directly to the Consumer Instruction.

![Without Forwarding, the data can only be read after it is written back to the Register File; with Forwarding, the ALU result is provided directly to the consumer instruction](assets/20261207035802.png)

Advantages:
- The instruction does not have to stay in the ID stage; it can move on to the stage that really needs the data.
- Stalls only when necessary.
- Reduces pipeline stalls and improves throughput.
### 4. Implementing the handling of data dependences
#### (1) Pipeline Stalling
Keep the dependent instruction in the ID stage until the needed data is available.

**Hardware implementation:**

![Datapath for stalling the pipeline: Dependence Detection Logic outputs StallF, StallD and FlushE](assets/20261207044055.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

##### ① Block the PC update.
##### ② Block the IF/ID pipeline register update.
##### ③ Insert a Bubble (an invalid instruction) into the EX stage.
##### ④ Let the instructions in later stages continue executing.

The corresponding hardware control signals:

![Control signal table: the width, direction and function of StallF, StallD, FlushE, ForwardAE, ForwardBE and MemtoRegE](assets/20261207044401.png)

 It is best to come back to these signals after reading about data forwarding;\
 Load-use Hazard is covered later.
#### (2) **Compile-time Detection and Elimination**
At the software level, the compiler reschedules instructions and inserts independent instructions or NOPs between dependent instructions, so that the needed data is already available when it is read

![Pipeline timing diagram with two nops inserted between add and and; add writes back \$s0 in cycle 5 and and reads it in the same cycle](assets/20261207040646.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

#### (3) Data Forwarding / Bypassing
Instead of waiting for the data to be written back to the Register File, pass the result directly through an extra datapath to the instruction that needs it as soon as the result has been computed.

![Block diagram of the five pipeline stages, with a blue path from MEM back to EX and a green path from WB back to EX](assets/20261207041144.png)

##### ① How it works:

![Pipeline timing diagram of four instructions: \$s0 is forwarded to and in cycle 4 and to or in cycle 5, and sub reads it from the register file in cycle 5](assets/20261207041205.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

The `$s0` produced by the first instruction, `add`, is already computed at the end of the EX stage. The next three instructions all depend on `$s0`, but because they enter the pipeline at different times, they get the data in different ways.
- **Second instruction (and):** in clock cycle 4, the result is forwarded directly from the EX/MEM pipeline register to the input of the ALU.
- **Third instruction (or):** in clock cycle 5, the result is forwarded directly from the MEM/WB pipeline register to the input of the ALU.
- **Fourth instruction (sub):** in clock cycle 5, using the half-cycle read/write mechanism of the Register File, `add` writes the data in the first half and `sub` reads it in the ID stage in the second half.

**Depending on when the consumer instruction needs the data, take it from wherever in the pipeline the latest valid data is held, without always waiting for the WB stage to finish.**

Note that a different notation is used here:

![The hardware of the five stages: IM for IF, RF for ID, ALU for EX, DM for MEM and RF for WB; ID and WB use the same Register File](assets/20261207041353.png)

##### ② Datapath implementation
The hardware implementation needs added forwarding paths, MUXes and dependence detection control logic.

![Datapath with data forwarding: a red line from the MEM stage and a yellow line from the WB stage return to the MUXes at the ALU inputs](assets/20261207041851.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Connect the output ports directly to the input ports, then use the dependence detection logic to control the MUXes that select the input data

##### ⑥ Forwarding Control Logic
Data can be forwarded from the MEM or WB stage to the EX stage.

**6.1 Conditions that trigger Forwarding**
- A source register of the instruction currently in the EX stage is the same as the destination register of the instruction in the MEM or WB stage.
- `RegWrite = 1` in the corresponding stage, meaning that the instruction really does need to write back to a register.
- The source register is not `$0` (the register that is always 0 in MIPS).

**6.2 Priority of Forwarding**\
If the destination registers of both the MEM and WB stages match the source register of the EX stage, the data from the MEM stage is chosen first, because the instruction in the MEM stage is newer than the one in the WB stage.

**6.3 Hardware control signals**\
The two inputs of the ALU are controlled by `ForwardAE` and `ForwardBE` respectively.

![The MUX controlled by ForwardAE: 00 selects ID/EX, 10 selects EX/MEM, 01 selects MEM/WB, and the output goes to the ALU](assets/20261207042402.png)

![Table of control signal values: 00 is ID/EX, 01 is MEM/WB, 10 is EX/MEM](assets/20261207042413.png)

**6.4 Pseudocode of the control logic**
```text
# forward from Memory stage
if (rsE != 0 AND rsE == WriteRegM AND RegWriteM)
    ForwardAE = 10
  
# forward from Writeback stage
else if (rsE != 0 AND rsE == WriteRegW AND RegWriteW)
    ForwardAE = 01
  
# no forwarding
else
    ForwardAE = 00
```

The control logic of `ForwardBE` is the same; just replace `rsE` with `rtE`

![Variable table: the meanings of rsE, rtE, WriteRegM, WriteRegW, RegWriteM and RegWriteW](assets/20261207042848.png)

#### (4) Load-use Hazard
Data forwarding has its limits; Forwarding cannot solve every RAW data hazard.

##### ① For example:
```text
lw  $s0, 40($0)
and $t0, $s0, $s1
or  $t1, $t4, $s0
sub $t2, $s0, $s5
```

![Timing diagram in which the and after lw stalls once in cycle 4, and \$s0 is forwarded from WB to EX in cycle 5](assets/20261207043847.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Because the `lw` instruction only gets the data at the end of the MEM stage, while the next instruction, `and`, needs it in the EX stage in the same cycle, it must Stall for one cycle and then use Forwarding.

![Timing diagram of lw and and: and Stalls for one cycle in C4, and the data is forwarded from MEM to EX in C5](assets/20261207043544.png)

**Hint:**\
Here you can rely entirely on compiler optimization to change the execution order of the instructions (see above); there is no need to force a stall

### 5. Control dependence
#### (1) Concept
Control dependence is a special kind of data dependence: a dependence on the PC (Program Counter).

The pipeline needs to fetch the next instruction in every clock cycle, but the address of the next instruction may depend on the result of earlier instructions.

For MIPS:
- Non-control-flow Instruction: the address of the next instruction is usually `PC + 4`.
- Control-flow Instruction: the address of the next instruction depends on the jump target and the branch condition.

Because the pipeline has to keep fetching before a branch instruction has finished executing, it may fetch the wrong instructions, causing a **Control Hazard**.
#### (2) Branch prediction
Before the result of a branch instruction is known, predict the address of the next instruction and keep the pipeline running.

The simplest branch prediction method:

**Always Not Taken**

Predicts that the address of the next instruction is `PC + 4`.

If the prediction is correct, the pipeline runs normally; if it is wrong, all instructions on the wrong path have to be invalidated (Flush) and fetching restarts from the correct address

**Datapath implementation:**\
A branch predictor can be seen at the upper right of the ALU; for a detailed explanation, see the branch instructions in LEC 11.

![Five-stage pipeline datapath with dependence detection logic; the detection logic at the bottom outputs StallF, StallD, FlushE, ForwardAE and ForwardBE](assets/20261207050914.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

**eg. the beq instruction**

![beq is resolved in MEM in C4, and, or and sub are flushed, and the correct instruction is fetched in C5](assets/20261207045748.png)

If the branch is found to be mispredicted in the MEM stage, three instructions need to be flushed

![beq is determined to be taken in the MEM stage; the three instructions and, or and sub in the red box are flushed, and then slt is fetched](assets/20261207045958.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

**Branch Misprediction Penalty:** the extra cycles caused by a wrong prediction. In this example from the slides, it shows up as the number of instructions flushed.

#### (3) Early Branch Resolution
##### ① Concept:
To reduce the Branch Misprediction Penalty, the branch decision can be moved from the MEM stage to the ID stage.

![Originally the branch result is determined in MEM: Flush 3 instructions; after moving it to ID: Flush 1 instruction](assets/20261207051136.png)

##### ② Hardware implementation
Add in the ID stage:
- Branch Condition Comparator.
- Branch Target Address Calculation circuit.

![Datapath for early branch resolution, with red circles marking the comparator and the branch target address adder added in the ID stage](assets/20261207050157.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

##### ③ **Advantages:**
Reduces the branch misprediction penalty, lowers the average CPI and reduces the number of instructions flushed

##### ④ **Disadvantages:**
Increases hardware cost, may increase the delay of the ID stage and may lengthen the Clock Period

Early branch resolution does not necessarily improve overall performance; this has to be judged with the performance formula:
$$
\text{CPU Time} =\text{IC}\times\text{CPI}\times T_{\text{cycle}}
$$

##### ⑤ A more complex early branch prediction circuit

![Two MUXes added before the comparator, with red lines forwarding ALUOutM from the MEM stage to the ID stage](assets/20261207051814.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Two MUXes are added in front of the Equality Comparator in the ID stage, so that the two operands of the branch comparison circuit can come from the Register File or from `ALUOutM` in the MEM stage

![Table of new signals: ForwardAD and ForwardBD control the two inputs of the branch comparator](assets/20261207051849.png)

The design idea is exactly the same as for `ForwardAE` and `ForwardBE` before; only the destination of the forwarding changes from EX to ID.

##### ⑤ Drawbacks of early branch prediction:
Consider the instructions
```text
add $s0, $s1, $s2
beq $s0, $s3, target
```
Even with MEM → ID Forwarding added, one cycle of waiting is still needed.

![beq after add: ID waits one cycle in C3, then compares in C4 after getting the data through Forward](assets/20261207052428.png)

Now consider another instruction
```text
lw $s0, 40($0)  
beq $s0, $s3, target
```

![beq after lw: ID waits two cycles in C3 and C4, then compares in C5 after reading the data from the RF](assets/20261207052536.png)

Two cycles of stall are needed

#### (4) Hardware control of forwarding and stalling
##### ① Verilog implementation
```text
// Forwarding logic:
assign ForwardAD = (rsD != 0) & (rsD == WriteRegM) & RegWriteM;
assign ForwardBD = (rtD != 0) & (rtD == WriteRegM) & RegWriteM;

// Stalling logic:
assign lwstall = ((rsD == rtE) | (rtD == rtE)) & MemtoRegE;

assign branchstall = (BranchD & RegWriteE &
                     (WriteRegE == rsD | WriteRegE == rtD))
                     |
                     (BranchD & MemtoRegM &
                     (WriteRegM == rsD | WriteRegM == rtD));

// Stall signals:
assign StallF = lwstall | branchstall;
assign StallD = lwstall | branchstall;
assign FLushE = lwstall | branchstall;
```
**New signals:**

![Signal table: the functions of ForwardAD, ForwardBD, BranchD, branchstall and MemtoRegM](assets/20261207052657.png)

**When Branchstall is triggered**

See the part on the drawbacks of early branch prediction:
- The branch instruction in the ID stage depends on a result that has not yet been produced in the EX stage.
- The branch instruction in the ID stage depends on a memory read that has not yet completed in the MEM stage.
### 6. The complete pipelined processor design

![Five-stage pipeline datapath with complete hazard handling: the ID stage has an equality comparator and two forwarding MUXes, and the detection logic at the bottom generates all forwarding and stall signals](assets/20261207052903.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Includes all hazard handling, not-taken branch prediction, early branch prediction, data forwarding and stalling
### 7. More advanced branch prediction
To improve pipeline performance further, the accuracy of branch prediction has to be improved, which reduces how often Flushes happen.

**(1) Static Branch Prediction**

Predicts from the characteristics of the branch instruction itself, without relying on run-time history.

For example, a branch that jumps backwards (Backward Branch) usually appears in a loop, so it can be predicted as taken.

**(2) Dynamic Branch Prediction**

Predicts future branch behaviour from the past results of the branch instruction.

**(3) Advanced Branch Prediction**

Modern processors use more complex branch prediction techniques, and can even use simple machine learning algorithms such as the Perceptron.

## I. Multi-Cycle Execution
### 1. Out-of-Order Completion

![Timing diagram of seven instructions: the first, a DIV, executes from cycle 3 to cycle 10 and writes back in cycle 11; five of the later instructions write back in cycles 5, 6, 7, 9 and 10](assets/out-of-order-completion.svg " | Redrawn after the ETH Zürich DDCA lecture slides")

Suppose we create an error in the first line by making the divisor of the division equal to 0; then this line of code is wrong;

But with out-of-order execution, the wrong code in the first line has not produced its result yet, while the correct code after it has already finished executing and has written the registers;

What we actually require is that, when an error is found, the steps after it should not be executed and the run should be interrupted directly.
## II. Exceptions and Interrupts
Both an Exception and an Interrupt make the processor pause the current program and execute the corresponding handler instead.
### 1. Exceptions
Triggered by internal events that arise while the current program is executing.

For example:
- Divide by Zero
- Arithmetic Overflow
- Undefined Opcode: an illegal instruction
- Access Protection: an illegal access
- Page Fault

An Exception is usually related to one specific instruction.
### 2. Interrupts
Triggered by events outside the current program.

For example:
- Keyboard input
- An I/O Device requests service
- The System Timer expires
- Notification of a hardware failure

An Interrupt is usually not directly related to any instruction currently being executed.
### 3. Comparison
|       | Exception    | Interrupt       |
| ----- | ------------ | --------------- |
| Source | Inside the program | External event |
| Relation to an instruction | Usually related | Usually unrelated |
| Nature of the trigger | Usually synchronous | Usually asynchronous |
| When it is handled | After the excepting instruction is confirmed to be non-speculative | At a suitable instruction boundary |
| Example | Page Fault   | Timer Interrupt |

Some exceptions do not mean that the program itself is written wrongly; for example, a Page Fault can be a normal part of the virtual memory mechanism.
## III. Architectural State
**Architectural State** is the processor state that is defined by the ISA and visible to the programmer.

It mainly includes:

![The three parts of the architectural state: Registers (R0 to R5), PC (0x0040) and Memory (M\[0\] to M\[5\])](assets/architectural-state.png)

Its counterpart is the **Microarchitectural State**.

|Architectural State|Microarchitectural State|
|---|---|
|Architectural Registers|Pipeline Registers|
|Program Counter|Reorder Buffer|
|Memory State|Branch Predictor|
|ISA-defined Status Registers|Register Alias Table|

The ISA specifies what result a program should produce after it runs, but it does not specify how the processor must compute these results internally.

Therefore, the CPU can execute out of order internally, as long as its final external behaviour conforms to the ISA.
## IV. Precise Exceptions
### 1. Definition
**Precise Exception**: when the processor is about to handle an exception, the Architectural State must correspond to one definite instruction boundary in the sequential execution of the program.

Suppose instruction $I_n$ raises an exception that has to be handled at that instruction:
1. All instructions earlier than $I_n$ have completed and committed.
2. No instruction later than $I_n$ has committed.
3. For exceptions that require the faulting instruction to be re-executed, the faulting instruction itself should not leave an incomplete update of the architectural state either.

![Five instructions in program order: I1 and I2 are Committed, I3, a DIV, is the Exception, I4 and I5 are Discard; a red dashed line runs between I2 and I3](assets/precise-state-boundary.png)

The boundary of the precise state: committed instructions and instructions that have not committed yet can be clearly separated.

For an Interrupt, such a boundary is usually established between two instructions.
### 2. Execute, Complete, Commit
|Stage|Meaning|
|---|---|
|Execute|Perform the operation|
|Complete|The operation has finished and the result is available|
|Commit / Retire|Formally commit the result, making it architectural state|

An instruction can already be Complete but not yet Commit.

**Having computed the result does not mean that the instruction has formally taken effect.**
### 3. Exception Handling
When the oldest instruction waiting to commit raises an exception:
1. **Detect the exception**: the excepting instruction reaches the head of the ROB.
2. **Guarantee a precise architectural state**: all older instructions have committed; the excepting instruction and younger instructions have not committed.
3. **Flush the pipeline**: discard the excepting instruction and the instructions after it, and undo the speculative state.
4. **Save the exception context**: record the cause of the exception and the related PC.
5. **Transfer control flow**: jump to the Exception Handler.
6. **Handle the exception**: the exception handler performs the corresponding operations.
7. **Resume execution**: if the exception allows recovery, return to the program and continue executing.
### 4. Why are precise exceptions needed?
- They guarantee the execution semantics of the ISA.
- They make program debugging easier.
- They make recovery from exceptions easier.
- They support re-executing the program.
- They support handling certain instructions and events in software.

For example, when a Load instruction has a Page Fault, after the operating system has handled the missing page, this Load can be re-executed without worrying that later instructions have already modified the program state.

## V. Precise exceptions in single-cycle and multi-cycle designs
### 1. Single-cycle CPU
A single-cycle processor executes only one instruction per cycle.

Since there are never several instructions executing at the same time, it is relatively easy to implement Precise Exceptions: when an exception is detected, just disable the state update of the faulty instruction and transfer to the exception handler.
### 2. Multi-cycle CPU
Although one instruction may span several cycles in a multi-cycle processor, it usually still processes only one instruction at a time.

Therefore, exception handling states can be added directly to the Control FSM.

![A loop of Fetch, Decode, Execute and Write Back; Decode goes to Exception through Illegal Opcode, and Execute through OV](assets/multicycle-exception-path.png)

Add exception handling paths to the original Multi-Cycle FSM.
### 3. Datapath changes

![Control state machine of the multi-cycle processor, with the added states S12 Undefined, S13 Overflow and S14 MFC0 marked in blue](assets/multicycle-exception-fsm.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

The following components are added:

|Component|Function|
|---|---|
|EPC Register|Holds the instruction address related to the exception|
|Cause Register|Holds the cause of the exception|
|New input of the PC MUX|Selects the Exception Handler address|
|Overflow Signal|Detects ALU overflow|
|EPCWrite|Controls writing of EPC|
|CauseWrite|Controls writing of Cause|

In the course, the entry address of the Exception Handler is `0x80000180`; this depends on the design, and each one is different.

When an exception occurs:

```text
EPC   ← Faulting Instruction PC
Cause ← Exception Code
PC    ← Exception Handler Address
```

The `mfc0` instruction can read the contents of special registers such as EPC and Cause into general-purpose registers.

There is no need to redesign the whole CPU here; it is enough to add the corresponding control paths to the original Datapath and Control FSM.

## VI. Precise exceptions in a pipeline
The problem with a pipeline is that several instructions can be executing at the same time.

One of the simplest solutions is: **give the execute stage of all instructions the same latency.**

![Timing diagram of DIV, ADD and MUL: ADD writes back in cycle 5 and MUL in cycle 7, and both then wait to commit; in cycle 10 DIV raises an exception and the pipeline is flushed; the Handler starts fetching in cycle 11](assets/exception-pipeline-flush.png)

This way instructions do not overtake each other, and Write Back can stay in order.

But the drawbacks are very obvious:
- The latency of all instructions is determined by the slowest instruction.
- An ADD may clearly finish in one cycle, yet it has to wait eight cycles.
- The latency of a Memory Access may be impossible to determine in advance.

Therefore, this method severely limits performance.

Better solutions:

1. Reorder Buffer (ROB)
2. History Buffer (HB)
3. Future Register File (FF)
4. Checkpointing

This lecture mainly explains the ROB; the other solutions are in the Backup Slides.
## VII. Reorder Buffer
### 1. Basic idea
The **Reorder Buffer (ROB)** is a hardware structure that tracks instructions that have not committed yet and guarantees that instructions commit in program order.

**Core idea:**\
Allow instructions to complete out of order, but put them back into program order before formally updating the architectural state.

![I-Cache and Decode, then a split into ADD, MUL and DIV; the results enter the ROB, which updates the Arch. State through In-order commit](assets/rob-overview.png)

Basic process:
1. When an instruction is Decoded, a ROB Entry is allocated in program order.
2. Instructions execute in different Functional Units.
3. After an instruction finishes executing, its result is written into the corresponding ROB Entry.
4. Once this instruction becomes the oldest one in the ROB and has no exception, its result is committed.
### 2. ROB Structure
The ROB is usually implemented as a **Circular Queue**.
- Head Pointer: points to the oldest instruction.
- Tail Pointer: points to the next Entry that can be allocated.

![A circular queue of eight entries arranged in a ring: Head points to entry 0 and Tail to entry 5; entries 0 to 4 are Occupied, 5 to 7 are Free](assets/rob-circular-queue.png)

If the ROB is full, the front end must stop allocating new instructions until an Entry commits and is released.
### 3. What happens inside a reorder Entry?
|Field|Description|
|---|---|
|Valid|Whether the Entry is occupied|
|DestRegID|Destination register number|
|DestRegVal|Execution result|
|Ready / Completed|Whether the instruction's result has been produced|
|StoreAddr|Destination address of the Store|
|StoreData|Data written by the Store|
|PC|Instruction address|
|Exception|Whether an exception has been detected|
|Control Bits|Other control information|

This is the ROB design introduced in the course, which stores result values; not every modern processor's ROB has to contain the data fields above.
### 4. How does the ROB solve the earlier DIV problem?

```text
I1: DIV R4 ← R1, R2
I2: ADD R3 ← R1, R2
```

Introduce an extra R stage:
- R: Completion, the result is written into the ROB.
- W: Retirement, the result is formally committed.

![DIV enters R in cycle 11 and W in cycle 12; ADD enters R in cycle 5, its result stays in the ROB waiting to commit, and it reaches W in cycle 13](assets/rob-commit-timing.png)

ADD completes in Cycle 5, DIV commits in Cycle 12, and ADD commits in Cycle 13. Assume at most one instruction commits per cycle.

Although ADD computed its result early, it cannot commit early, because DIV is at the ROB Head.

Suppose DIV raises an exception:

| ROB Entry | Instruction | Ready | Exception |
| --------- | ----------- | ----- | --------- |
| 0 (Head)  | DIV         | Yes   | Yes       |
| 1         | ADD         | Yes   | No        |

At this point, simply discard the excepting instruction and the instructions after it that have not committed, and jump to the Exception Handler.

Since ADD has not formally modified the Architectural Register File, there is no need to undo a register update.
## VIII. How to Access ROB Results
After the ROB is introduced, a new problem appears.

```text
I1: MUL R3 ← R1, R2
I2: ADD R5 ← R3, R4
```

Suppose I1 has completed but has not committed yet.

At this point:
- R3 in the Register File is still the old value.
- The ROB holds the new R3.
- I2 needs the new R3 before it can execute.

If it had to wait for I1 to Commit, performance would drop.

Therefore, later instructions need to be allowed to read uncommitted results directly from the ROB.
### 1. Solution I: CAM

**Content Addressable Memory (CAM)**

An ordinary Register File accesses the specified location directly by Register ID.

If the ROB has no additional mapping structure, the Entries in the ROB have to be searched by destination register number.

For example, find the latest R3:

|ROB Entry|Destination|Value|
|---|---|---|
|0|R3|20|
|1|R5|40|
|2|R3|60|
|3|R7|80|

Here Entry 2 should be read, not Entry 0, because Entry 2 is the more recent definition of R3 in program order.

The problem with a CAM is that it has to compare several Entries in parallel and also select the correct latest definition; as the capacity of the ROB grows, the hardware complexity and access cost rise as well.
### 2. Solution II: Indirection
**Indirection**: instead of searching the whole ROB, directly record the ROB Entry that a register currently corresponds to.

![On the left, Register File / Mapping: R1, R2 and R4 are Valid, R3 has Tag 2 and R5 has Tag 1; arrows point to entry 2 (R3 = 60) and entry 1 (R5 = 40) of the ROB on the right](assets/rob-indirection.png)

The Tag leads directly to the ROB Entry that is currently needed, without going through the whole ROB.

Access process:
1. First read the Register File or the corresponding mapping structure.
2. If the register value is valid, use it directly.
3. If the register currently corresponds to an uncommitted result, read the Tag.
4. Use the Tag to locate the ROB Entry.
5. If the result is Ready, read it; otherwise wait.

This kind of structure, which records the location an Architectural Register corresponds to, is closely related to the concept of the **Register Alias Table (RAT)**.

Intel Pentium Pro / Pentium III are examples of related designs.
## IX. Register Renaming
This part is very important, and it is also the key to moving from an ordinary pipeline to an out-of-order processor.
### 1. Review of data dependences
| Dependence | Full Name         | Type             |
| ---------- | ----------------- | ---------------- |
| RAW        | Read After Write  | True Dependence  |
| WAR        | Write After Read  | False Dependence |
| WAW        | Write After Write | False Dependence |
#### (1) RAW — True Dependence

```text
I1: ADD R3 ← R1, R2
I2: MUL R5 ← R3, R4
```

I2 must use the result computed by I1.

This dependence really exists and cannot be eliminated by Register Renaming.
#### (2) WAR — Anti Dependence

```text
I1: ADD R3 ← R1, R2
I2: MUL R1 ← R4, R5
```

I1 needs to read the old R1, while I2 needs to write the new R1.

If I2 overwrites R1 too early, I1 will read the wrong value.
#### (3) WAW — Output Dependence

```text
I1: MUL R3 ← R1, R2
I2: ADD R3 ← R5, R6
```

Both instructions write R3.

If I2 completes early, and I1 completes later and overwrites R3, the final result will be wrong.

WAR and WAW do not arise because there is a real transfer of data between the instructions, but because they use the same register name.
### 2. The principle of register renaming
Suppose the following instructions:

```text
I1: MUL R3  ← R1, R2
I2: MUL R11 ← R3, R4
I3: ADD R3  ← R5, R6
I4: ADD R12 ← R3, R8
```

There are actually two completely different R3s:
- The R3 produced by I1 should be used by I2.
- The R3 produced by I3 should be used by I4.

![The MUL of I1 writes R3, which corresponds to ROB Entry 0 (R3 version 1) and is used by I2; the ADD of I3 writes R3, which corresponds to ROB Entry 2 (R3 version 2) and is used by I4](assets/renaming-versions.png)

The same Architectural Register ID is renamed to different internal storage locations.

If an independent ROB Entry is allocated for every instruction:

|Instruction|Source Tags|Destination Tag|
|---|---|---|
|I1|R1, R2|ROB0|
|I2|ROB0, R4|ROB1|
|I3|R5, R6|ROB2|
|I4|ROB2, R8|ROB3|

Now I1 and I3 do not overwrite each other, because their results are stored in ROB0 and ROB2 respectively.

**Architectural Register ID → Internal Register ID**

This is Register Renaming.

In the design in the slides, the internal name is the ROB Entry ID; in a processor that uses a separate Physical Register File, it is the Physical Register ID.

### 3. An example of register renaming
Suppose the following example:

```text
I1: LD  R0(0)  → R3
I2: LD  R3, R1 → R10
I3: MUL R1, R2 → R3
I4: MUL R3, R4 → R11
I5: ADD R5, R6 → R3
I6: ADD R3, R8 → R12
```

Suppose ROB0–ROB5 are allocated in order.

| Instruction | R3 used | Destination | Latest R3 mapping after Decode |
| ----------- | ------ | ----------- | ---------------- |
| I1          | —      | ROB0        | R3 → ROB0        |
| I2          | ROB0   | ROB1        | R3 → ROB0        |
| I3          | —      | ROB2        | R3 → ROB2        |
| I4          | ROB2   | ROB3        | R3 → ROB2        |
| I5          | —      | ROB4        | R3 → ROB4        |
| I6          | ROB4   | ROB5        | R3 → ROB4        |

![Three independent groups of instructions: I1 to I2 through ROB0, I3 to I4 through ROB2, and I5 to I6 through ROB4](assets/renaming-example.png)

After renaming:
- I2 depends on I1.
- I4 depends on I3.
- I6 depends on I5.
- The conflict over the name R3 between I1, I3 and I5 no longer forms a true data dependence.

As long as the other operands and Functional Units are available, these three groups of operations can potentially execute independently of each other.

## X. In-Order Pipeline with ROB
After the ROB is introduced, the pipeline can be represented as:

![The five stages F, D, E, R and W: F and D are marked In-order, E and R are marked Variable latency and Out-of-order completion, and W is marked In-order](assets/in-order-pipeline-rob.png)

|Stage|Function|
|---|---|
|F — Fetch|Fetch the instruction|
|D — Decode|Read operands, rename registers, allocate a ROB Entry|
|E — Execute|Perform the operation|
|R — Completion|Write the result into the ROB|
|W — Retirement|Check for exceptions, commit in order|

Note: this is not yet a complete Out-of-Order Execution Processor in the true sense.

The processor introduced in this lecture is still:
- **In-Order Dispatch**
- **Out-of-Order Completion**
- **In-Order Retirement**

If Decode meets an instruction whose operands are not ready, it may still block the instructions behind it.

A real OoO Processor also needs to allow later instructions that are already ready to go past these waiting instructions and execute. This is the content of Lecture 14.

### (1) **Advantages and disadvantages of the ROB**

|Advantages|Disadvantages|
|---|---|
|Precise Exceptions are easy to implement|Needs extra hardware storage|
|Supports out-of-order completion|Accessing the ROB adds hardware complexity|
|Can implement Register Renaming|Needs a CAM or Indirection|
|Guarantees in-order commit|A blocked ROB Head may cause the whole ROB to fill up|
## XI. History Buffer

The **History Buffer (HB)** uses exactly the opposite approach to the ROB.

ROB: stores the new value and does not update the Register File for now.

HB: updates the Register File immediately, but stores the old value so that the update can be undone when an exception occurs.

![Comparison of the Reorder Buffer and the History Buffer, both with an execution result of 20: the former stores the new value 20 in the ROB and waits for Commit, while the Register File still holds the old value 10; the latter stores the old value 10 in the History Buffer and immediately updates the Register File to 20](assets/rob-vs-history-buffer.png)

When an exception occurs, the HB starts from the latest Entry and restores, in reverse, all old values that need to be undone.

For example:

```text
Initial R3 = 10

I1 updates R3 = 20   HB saves 10
I2 updates R3 = 30   HB saves 20
I3 updates R3 = 40   HB saves 30
```

Recovery:

```text
R3 = 40 → 30 → 20 → 10
```

The recovery must go from back to front; otherwise, several modifications of the same register cannot be undone correctly.

|Advantages|Disadvantages|
|---|---|
|The latest register value can be read more directly|Old values must be stored|
|The HB does not need to take part in normal result reads|Entries have to be restored one by one on an exception|
|Reduces the need to read the ROB|Recovery Latency is higher|

A real implementation still needs to handle multiple register versions and data dependences correctly; writing the Register File early is not enough by itself to solve all out-of-order problems.
## XII. Future Register File
Can the advantages of the ROB and the HB be combined?

The idea of the **Future File** is to use two Register Files.

| Register File               | Function      |
| --------------------------- | ------------- |
| Future Register File        | Holds the latest speculative register state |
| Architectural Register File | Holds the correct architectural state that has been committed |

![The Functional Units connect to the Future File (Speculative) and the ROB; the ROB updates the Architectural File (Committed) through Commit; on Recovery, the Future File is restored from the Architectural File](assets/future-file.png)

During normal execution:

- Instructions read the Future File.
- After an instruction completes, its result is written into the Future File and the ROB; the result in the Future File must match the latest register definition.
- After an instruction Commits, its result is written into the Architectural File.

When an exception occurs:

```text
Future File ← Architectural File
Flush Pipeline
```

This restores the correct architectural state directly, without undoing entries one by one as the History Buffer does.
### (1) Future Map
Two complete Register Files waste storage space.

Therefore, Indirection can be used as a further step:

- Keep only one Physical Register File.
- Use a Speculative RAT to record the speculative register mapping.
- Use an Architectural RAT to record the committed register mapping.

![The Speculative RAT records R3 → P5 and R4 → P6, the Architectural RAT records R3 → P1 and R4 → P2; both point into the same Physical Register File (P0 to P6)](assets/future-map.png)

On recovery, there is no need to copy the actual data of all registers; instead, the register mapping is restored, and physical registers that are no longer used are reclaimed correctly.

This is already very close to the modern processor structure of **Register Renaming, Physical Register File and Free List** learned earlier.

## XIII. Branch Misprediction & State Recovery
Branch Misprediction and Exceptions are handled in similar ways in the microarchitecture.

Because both of them need to discard instructions that should not take effect.

![Flowchart: Branch, Predicted Path, Speculative Instructions, Misprediction Detected, Flush Wrong-Path Instructions, Correct Path; another line runs directly from Branch to Correct Path](assets/branch-misprediction.png)

But there are important differences between the two:

||Exception|Branch Misprediction|
|---|---|---|
|Software Visible|Yes|No|
|When it is handled|Usually waits until the excepting instruction reaches the ROB Head|Can recover immediately when the branch is resolved|
|Whether a Handler is entered|Usually needed|Not needed|
|Recovery target|The precise exception boundary|The correct branch path|
|Frequency|Relatively low|More common|

A Branch Misprediction is a Microarchitectural Event, not an architectural exception visible to the programmer.

Therefore, recovery from a branch misprediction does not have to wait until the branch instruction formally Commits.

However, with a simpler state recovery mechanism, restoring the register mapping of the front end may still require a long wait.
## XIV. Checkpointing
**Checkpointing** can reduce the recovery latency of a Branch Misprediction.

Basic idea:

When the processor meets a Branch, it saves a copy of the current speculative register state or register mapping.

![A timeline with I1, Branch, I3, I4 and I5 in order; a Checkpoint (Saved RAT) is saved at the Branch, and after a Misprediction is detected the RAT is restored and the correct path resumes](assets/checkpointing.png)

Suppose that at Branch Decode:

```text
Checkpoint:
R1 → P5
R2 → P8
R3 → P9
```

After instructions on the wrong path have executed:

```text
Current RAT:
R1 → P11
R2 → P12
R3 → P9
```

When the branch misprediction is found, it is enough to restore the mapping in the Checkpoint and undo the related resource allocations of the wrong path.

### 1. Advantages and disadvantages
#### (1) Advantage:
Reduces State Recovery Latency.
#### (2) Disadvantage:
Extra storage space and more complex Checkpoint management logic.

If the Checkpoint stores register data rather than the physical register mapping, it must also be ensured that the results produced by unfinished instructions before the branch are correctly reflected in the saved state.
## XV. Maintaining Speculative Memory State
The content so far has mainly discussed Register State, but the processor also needs to guarantee the correctness of Memory State.
### 1. Registers and memory
|Registers|Memory|
|---|---|
|The register number is fixed in the instruction|The address usually has to be computed at run time|
|The state is small|The state is large|
|Usually used by the current thread|May be shared by several threads or processors|

If a Store on the wrong path has already really been written into shared memory, recovery is much harder than restoring one register.

Other processors may already have observed this wrong value.
### 2. Store Buffer
The **Store Buffer (SB)** holds the data of Store instructions that has not been formally written into memory yet.

![A Store Instruction enters the Store Buffer (Address, Data, Status); only after Commit permits the write does it reach Cache / Memory](assets/store-buffer.png)

Basic process:

1. Allocate a Store Buffer Entry when the Store is Decoded.
2. Compute the Store Address and Store Data.
3. Save the result into the Store Buffer.
4. Only after it is confirmed that the Store can commit is the data allowed to be formally written into Cache / Memory.

If an exception occurs, uncommitted Stores can simply be discarded.

Another question is: what if a later Load needs to read the data of an earlier Store that has not been written into the Cache yet?

```text
SW R1, 0(R2)
LW R3, 0(R2)
```

This is where **Store-to-Load Forwarding** is needed: the buffer provides the correct data directly to the later Load.

The related mechanisms will be explained in detail later, in Load-Store Handling.
## XVI. Summary
| Mechanism         | Core Idea            |
| ----------------- | -------------------- |
| Precise Exception | Guarantees that the architectural state at an exception conforms to the semantics of sequential execution |
| Reorder Buffer    | Stores new results and commits them in program order |
| History Buffer    | Updates early and stores old values for undoing |
| Future File       | Separates the speculative state from the committed state |
| Register Renaming | Gives different register definitions different internal names |
| Checkpointing     | Saves the state or the mapping for fast recovery |
| Store Buffer      | Delays memory updates that cannot be undone at will |

How the topics of this lecture build on each other:

![Flowchart: from Multi-Cycle Execution and Out-of-Order Completion to the Imprecise Exception Problem, which splits in two: one branch is the Reorder Buffer, leading to In-Order Commit and, through Access Uncommitted Results and Register Renaming, to Out-of-Order Execution; the other is State Recovery, leading to Checkpointing](assets/lecture-overview.png)

## A friendly reminder: if you know nothing before this lecture, read the H&H book first

## I. Multi-cycle microarchitecture
### 1. Design goal
We know that executing an instruction may go through the following datapath: IF → ID → EX → MEM → WB\
Cut the complete datapath into shorter stages, and the clock period is then determined by the slowest stage. If MEM is the slowest, the period is determined by MEM.
### 2. The lw instruction

![I-Type instruction format: op 6 bits, rs 5 bits, rt 5 bits, imm 16 bits](assets/20261021224048.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Loads the value at rs + imm into rt. This looks counterintuitive, as the order is completely different from how MIPS assembly is written
#### (1) IF stage

![IF stage: the PC connects to the memory address port, and the instruction read out is written to a register controlled by IRWrite](assets/20261021224115.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

On the one hand PC + 4 has to be computed; on the other hand the instruction at the current PC has to be stored in the IR (Instruction Register), which is controlled by an enable line, IRWrite
#### (2) ID stage

![The PC connects to the address port of the unified memory and the instruction read out is written to the IR; bits 25:21 of the IR connect to A1 of the register file, and the value read out is written to register A](assets/20261021224826.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

From the instruction obtained from the IR, take the rs part and send it into the memory to get the value of rs, then send that into a temporary pipeline register, which serves here as the Base Register. This register is of course also controlled by an enable line; the control logic is left aside for now
#### (3) EX stage

![Register A and the sign-extended immediate enter the ALU, and the ALU result is written to ALUOut](assets/20261021225154.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Take the lower 16 bits of the IR as the immediate and send it into the ALU for an addition together with the value of rs that the ID stage put in the base register. The ALU's result is stored in the ALU output register
#### (4) MEM stage

![The IorD MUX selects ALUOut as the memory address, and the data read out is written to the Data register](assets/20261021225430.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Here the ALU's result has to be sent into the instruction memory module, which conflicts with the PC, so a MUX is added after the PC. In this stage, the enable line IorD selects the ALU's result to be sent in. The value coming out of the memory module is then stored in the Data Register

This may be confusing: the memory module holds instructions and also data that comes out when you send in an address. Can these be together? Will they get mixed up? The answer is **yes, they can be together**. How this is controlled is explained later under multi-level memory management. In short, this is also a strength of multi-cycle: everything can be put in one memory block, instead of being split into one memory for this and another for that as in single-cycle. In multi-cycle, as long as different things are not used in the same cycle, they can be integrated into one.
#### (5) WB stage

![The Data register connects to WD3 of the register file, bits 20:16 of the IR connect to A3, and RegWrite enables the write](assets/20261021231209.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Take the value in the Data Register, get the address of the rt part from the IR, and turn on the RegWrite enable line, all applied to the register memory block at the same time. This completes the write.

**A very important detail**: why can the address of rt still be obtained from the IR? Because the IR has never been updated during this process. It still holds the previous instruction, so you can just take it out and use it
#### (6) Counter update stage

![The ALUSrcA MUX selects the PC, the ALUSrcB MUX selects the constant 4, the ALU result goes straight back to the PC, and PCWrite controls the enable of the PC](assets/20261021231650.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Two numbers are sent into the ALU: one is the immediate, the other is the number to be updated / calculated.

The immediate input needs a MUX to choose whether the immediate sent in is the 4 needed for PC + 4 or the 16-bit offset needed to calculate the full address.

A MUX is also needed before the input for the number to be updated / calculated, to choose whether the current PC or the base address used to calculate the address is sent in.

Then a write function is added to the PC module, controlled by the PCWrite enable line. The ALU's result is connected not only to the ALU output register but also directly to the PC module. This also means that the PC module may be written with a full address or with PC + 4, and that is controlled by the logic of the PCWrite enable line

By adding many MUXes, the whole flow is completed with only one ALU in the multi-cycle case
### 3. The sw instruction

![Bits 20:16 of the IR connect to A2 of the register file, the value read out is written to register B, B connects to the memory's write data port WD, and MemWrite enables the write](assets/20261021234139.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

The same as lw, except that this time, instead of writing to a register, it writes to memory. Writes to the memory block are controlled by MemWrite
### 4. R-type instructions

![The RegDst MUX selects the write register number, the MemtoReg MUX selects the write-back data between ALUOut and Data, and register B connects to input 00 of ALUSrcB](assets/20261021234920.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Add a pipeline register after the register block, so that the values of two registers can be read at the same time.

Add a MUX where values are written to the register block, to tell whether the written value comes directly from the ALU (R-type instruction) or from the memory block after an address calculation (I-type instruction).

Also add a MUX where the write address enters the register block, to tell whether the write address is taken from an R-type or an I-type instruction
### 5. Branch instructions

Only beq is used as an example here:

![Machine code fields of beq: opcode is beq, rs is \$t0, rt is \$t1, imm is 3](assets/20261022211405.png)

MIPS machine code and assembly code are written differently. Assembly code contains the target address of the jump, but machine code does not. After the assembler's conversion, the machine code represents the target address with an offset, which is the difference between the target address and the initial address. The assembler is not discussed here, only the machine code.

When the CPU executes an instruction, the next instruction is normally at PC + 4. The designers of MIPS also specified that the offset is counted from PC + 4, so the way to calculate the target address is:
$$
(imm << 2) +(PC + 4)
$$

**PC + 4 has been explained, but why imm << 2?**\
In MIPS every address takes 4 Bytes, which is also why the counter uses PC + 4 to calculate the location of the next address. So legal instruction addresses are usually: 0, 4, 8, 12 ... To let a 16-bit offset represent more addresses, and not just $\frac{2^{16}}{4}$ valid addresses, the assembler directly divides by 4 when it converts the target address into an offset:

![Assembler: imm = (116 − (100 + 4)) / 4 = 3; CPU: Target = (100 + 4) + (3 << 2) = 116](assets/20261022212905.png)

So in the end the 4 has to be multiplied back, which in binary arithmetic is a left shift by two bits

Next, how the circuit implements the beq branch operation

![SignImm is shifted left by two bits and connected to input 11 of ALUSrcB; the PCSrc MUX selects the new PC between ALUResult and ALUOut; Branch is ANDed with Zero and the result is ORed with PCWrite to give PCEn](assets/20261022000554.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

What we need to compare is whether the values of the two registers rs and rt are equal. The temporary pipeline registers after the register block already hold the values of these two registers. One is sent into the ALU normally, taking the route of temporary register A, and the other takes the route of temporary register B.

Earlier we placed a 4-channel MUX on route B. One of its inputs is the 16-bit immediate and another is the constant 4 needed for PC + 4. Here we add two options: one is the imm << 2 that beq needs to calculate the target address, and the other is the value in register B. With this, the MUX is fully implemented.

In the first stage (IF), first calculate PC + 4 and update the counter to PC + 4.

Then in the second stage (ID), send the values of temporary register A and temporary register B into the ALU for a subtraction. At the same time calculate the target address, that is, also send in imm << 2.

The third stage makes the branch decision, sending the result into the blue branch decision module, which uses one AND gate and one OR gate.

First the AND gate: if the result input from the ALU is 0, Zero becomes 1. If this is exactly the branch calculation stage, Branch also becomes 1, which means that this is the moment when a branch is being decided and the condition holds.

Then the OR gate: one side of the OR gate takes the result that the branch condition holds, the other side takes PCWrite, which we use in the counter update stage (above). Back then we connected PCWrite directly to the PC. Here we connect both PCWrite and the branch-condition result to an OR gate. If either of the two holds, the PC needs to be updated. We represent this with a new result, PCEn, and then connect PCEn to the PC to control its update.

For example, suppose this is the branch decision stage, PCWrite is 0, and the decision fails so its result is also 0. Then the result of the OR gate, PCEn, is also 0 and the PC is not changed. The PC keeps the value PC + 4, and the code continues to run in order.

Another example: whether or not the decision succeeds, in this stage PCSrc selects the target address calculated by the ALU. It is just that on failure, PCEn does not let the counter update.

It is easy to see that no branch prediction is used here, yet it still manages to continue in order or jump to the branch.

## II. Multi-cycle control logic
### 1. Finite state machine

![The main state machine of the multi-cycle processor, with 12 states. After S0 fetch and S1 decode it splits by opcode into five routes, lw/sw, R-type, beq, addi and j, and each route returns to S0 at the end](assets/20261026084526.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

In short, write out all the logic, in enough detail to write out the state of the enable lines in every state, and finally write it in the form of a finite state machine. That is all; there is not much to say here
### 2. Hardwired control and microcode control
In the previous parts we built the datapath and the finite state machine. This is complicated, so how do we implement it?
#### (1) Hardwired control
One method is hardwired control: add a clock to every signal and then implement that extremely large and complex finite state machine. For example, if we specify that `RegWrite` is enabled in S4 and S7, we need to write $RegWrite = [ RegWrite=(State=S4)\lor(State=S7) ]$. Of course, this is only the tip of the iceberg.

#### (2) Microcode control
Another, very simple method is microcode control. Take a different approach: instead of complex combinational logic, write the internal operations that each instruction (such as `lw`, `sw`, `beq`) needs to do in each cycle as "microinstructions" and store them in a **Control Store (a ROM)**.

Microcode control is **just as dependent on the clock**! Here the clock (CLK) drives the **Microsequencer (microprogram counter)** to "turn to the next line of the score" every cycle. The difference is that it does not rely on complex combinational gate circuits to calculate signals in real time, but is **driven by the clock to look things up in a table**.

**eg.**

For example:\
`lw $t0, 8($t1)`

The microcode can be written as control steps in order:
```text
Microinstruction 1 → Fetch
Microinstruction 2 → Decode / Register Read
Microinstruction 3 → Address Calculation
Microinstruction 4 → Memory Read
Microinstruction 5 → Register Write
```

**Core components**:\
**Control Store**: works like a memory table that stores the "execution steps".\
**Microsequencer**: works like a microprogram counter ($\mu PC$). Driven by the clock (CLK), it automatically points to the next microinstruction every cycle. The principle is much the same as an FPGA's lookup table (LUT): it replaces complex logic decisions with storage and table lookup.

This may feel like nesting dolls: the instruction memory module keeps executing new instructions driven by the counter, while the control store keeps executing new microinstructions driven by the microcode counter.
#### (3) Benefits of microcode
##### ① Implements complex instructions with simple hardware:
Only a microcode memory and a counter are needed; there is no need to design a whole set of dedicated hardware for every complex ISA instruction.
##### ② Makes the ISA easier to extend:
Suppose you want to add a new complex instruction. Hardwired control would need an updated circuit and a new tape-out, but microcode control only needs the microcode to be changed.
##### ③ Makes it convenient to fix CPU bugs:
If a problem is found after the CPU has left the factory, and the control store supports updates, it can be fixed with a microcode patch, without manufacturing a new CPU
## III. Pipelining
### 1. How it is implemented
First save each stage's result in a register, and when the next cycle arrives, hand it to the next stage. This register on the one hand serves to control signals, and on the other hand to pass data.
### 2. Control signals

![Datapath and control signals of the five-stage pipeline; a red line marks RegWrite passing through the pipeline registers and returning from WB to the register file](assets/20261026144606.png " | Source: adapted from Patterson & Hennessy, Computer Organization and Design (© 2004 Elsevier), via the ETH DDCA slides")

## I. Single-cycle machine
### 1. Steps
IF - ID - EX - MEM - WB\
Fetch - decode - execute - memory access - write back

![The PC, instruction memory, register file, ALU and data memory connected in sequence, with grey labels marking where the five steps IF, ID/RF, EX/AG, MEM and WB take place](assets/20260929163954.png " | Source: adapted from Patterson & Hennessy, Computer Organization and Design (© 2004 Elsevier), via the ETH DDCA slides")

### 2. ALU datapath
#### (1) R - Type
Operates on the values in two registers and writes the result to a third register

![Machine code of the R-Type instruction add \$s0, \$s1, \$s2: 0, rs, rt, rd, 0, add (32)](assets/20260929164812.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

#### (2) I - Type
Operates on the value in one register and an immediate, and writes the result to a second register

![Machine code of the I-Type instruction addi \$s0, \$s1, 5: addi (0), rs, rt, 16 bits immediate](assets/20260929164856.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

#### (3) R - I combined

![A datapath that supports both R-Type and I-Type, with RegDest and ALUSrc each controlling a MUX](assets/20260929165240.png " | Source: adapted from Patterson & Hennessy, Computer Organization and Design (© 2004 Elsevier), via the ETH DDCA slides")

We know that what enters the ALU is always the value in one register and another value. Whether that other value comes from an immediate or from a register needs a MUX, which is the ALUSrc part in the figure. Which address do we look at when writing? Immediate mode and register mode each have an address, so which one is needed? This needs another MUX, which is the RegDest part in the figure. In short, the control logic has to be sorted out clearly
### 3. Data movement
Basically the same as in assembly, so not explained much here
#### (1) LW load instruction
Loads a value from memory into a register

![I-Type machine code of lw \$s3, 8(\$s0): lw (35), base, rt, offset](assets/20260929170941.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

![LW datapath: the ALU result is the address of the Data memory, and the red line carries the data read out back to the register write port](assets/20260929171417.png " | Source: adapted from Patterson & Hennessy, Computer Organization and Design (© 2004 Elsevier), via the ETH DDCA slides")

After the instruction is input, the ALU calculates the address, then the read line of the memory block is enabled, the corresponding data is read out of it and written into the register. You can see here that this makes the MUX for register writes more complex
#### (2) SW store instruction
Writes the value of a register into memory

![I-Type machine code of sw \$s3, 8(\$s0): sw (43), base, rt, offset](assets/20260929171609.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

![SW datapath: the red lines connect the ALU result to the address port, and Read data 2 to the write port of the Data memory](assets/20260929171622.png " | Source: adapted from Patterson & Hennessy, Computer Organization and Design (© 2004 Elsevier), via the ETH DDCA slides")

Does the data coming out of the register go into the ALU as the second value to operate on, or is it written into memory? The ALUSrc part needs more logic to decide
#### (3) Combining writes and reads

![The datapath combining writes and reads, with a red circle marking the MUX controlled by MemtoReg](assets/20260929172133.png " | Source: adapted from Patterson & Hennessy, Computer Organization and Design (© 2004 Elsevier), via the ETH DDCA slides")

This fills the hole left by SW: which value is actually written? Adding a MUX on the register write line is enough
### 4. Control flow
#### (1) Jump

![Machine code of the J-Type instruction j target: j (2) 6 bits, immediate 26 bits](assets/20260929174224.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

![Jump datapath: the concat module at the lower left assembles the address, and the PCSrc MUX selects the next PC](assets/20260929174122.png " | Source: adapted from Patterson & Hennessy, Computer Organization and Design (© 2004 Elsevier), via the ETH DDCA slides")

We know that an instruction is 32 bits, but a Jump instruction only has a 26-bit address, so it needs padding. That is the concatenate module at the lower left of the figure.

**But how does it concatenate them?**\
This comes down to the design of MIPS, which specifies that the Jump address must be in the same 256 MB region as the current address, meaning the offset is always kept within 256 MB. So it only takes a 28-bit address, because $2^{28} bytes = 256 MB$. This way 28 bits are enough to represent a new address, which makes the encoding compact but loses the ability to jump to any address, so in essence this is also a trade off.

**But if 28 bits are needed, why is the address only 26 bits?**\
So two 0s have to be appended to every 26-bit address

**The final way of concatenating is**\
4 bit - 26 bit - 2bit\
Take the top four bits from PC + 4, the 26-bit address in the jump instruction goes in the middle, and append two 0s at the end

**Why are these 4 bits taken from PC + 4 and not from PC?**\
This is what MIPS specifies
#### (2) Conditional branch
Only beq is used as an example here

![I-Type machine code of beq \$s0, \$s1, offset: beq (4), rs, rt, 16 bits offset](assets/20260929180336.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

A conditional branch also produces an address. Usually it is multiplied by 4 and added to the address `PC + 4`; multiplying by 4 is a left shift by 2 bits, which is the upper right part of the figure below.

![Conditional branch datapath: at the upper right, the offset is shifted left by 2 bits and added to PC + 4 to give the Branch target, and the ALU outputs bcond](assets/20260929180343.png " | Source: adapted from Patterson & Hennessy, Computer Organization and Design (© 2004 Elsevier), via the ETH DDCA slides")

So as more and more addresses are produced, the address MUX on the far left becomes more and more complex
### 5. Complete datapath design

![The complete single-cycle MIPS datapath: the main control unit generates RegDst, Jump, Branch, MemRead, MemtoReg, ALUOp, MemWrite, ALUSrc and RegWrite from instruction bits 31–26, and ALU control generates the ALU operation from ALUOp and instruction bits 5–0](assets/20260929180723.png " | Source: adapted from Patterson & Hennessy, Computer Organization and Design (© 2004 Elsevier), via the ETH DDCA slides")

### 6. Logic control

![Control signal table: the effect of RegDst, ALUSrc, MemtoReg and RegWrite when deasserted and asserted, with their logic expressions](assets/20260929181030.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

![Control signal table: the effect of MemRead, MemWrite, PCSrc1 and PCSrc2 when deasserted and asserted, with their logic expressions](assets/20260929192115.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

## II. Evaluating the single-cycle structure
## 1. Datapath analysis
Assume the mem delay is 200 ps, the ALU delay is 100 ps, the register delay is 50 ps, and everything else is ignored. From the steps included in one execution of each instruction, the following delays are calculated:

![Delay of each type of instruction (ps): R-type 400, I-type 400, LW 600, SW 550, Branch 350, Jump 200](assets/20260929193010.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

It is easy to see: **memory is the slowest**
## III. Microarchitecture design principles
### 1. Critical Path design
#### (1) Find and reduce the maximum combinational logic delay
#### (2) If a single path is too long, split it into multiple cycles
Clearly, a single-cycle processor does not follow this design principle
### 2. Basic optimization (Bread and Butter)
#### (1) Spend time and resources where they matter
Optimize for the things the machine is designed to do
#### (2) Common and special cases
If the machine often does addition, optimize addition more
### 3. Balanced design
#### (1) Keep the flow of data and instructions balanced in the hardware
#### (2) Eliminate bottlenecks
Balance / optimize according to the bottlenecks in the work
### 4. System design
#### (1) Keep it simple
The single-cycle design completely violates this principle
#### (2) Keep the overhead low

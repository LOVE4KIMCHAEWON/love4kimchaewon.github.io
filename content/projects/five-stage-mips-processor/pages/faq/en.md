These are short answers to questions that come up when you read the code, look at a waveform or think about reusing the design. Problems with starting the script are covered in [Getting started](project:five-stage-mips-processor/getting-started).

## Behaviour of the processor

### Why is PCSrcD 1 while the branch is still stalled?

The comparator produces a result in every cycle, including cycles in which its operands are not final. The design does not mask that result. While `StallD` is 1, the PC and IF/ID registers hold their values and ignore `PCSrcD`. Only the decision in a cycle with `StallD` = 0 counts. [Hazard handling](project:five-stage-mips-processor/hazard-handling) follows a recorded example.

### Why does a load sometimes stall an instruction that does not need the loaded value?

The load-use check compares the `rt` field of the next instruction even if that field is only a destination, as it is for `addi` and `lw`. This keeps the equation from the lecture. It costs one cycle in such cases and does not affect the result.

### Is there a branch delay slot?

No. When a branch is taken, the instruction behind it is cleared and never executes. A program that relies on a delay slot gives a different result on this core.

### Why is there no jump instruction?

Figure 7.58 has two inputs for the next PC, `PCPlus4F` and `PCBranchD`. The jump on slides 97–99 of the lecture belongs to a separate CPI exercise. An unconditional branch can be written as `beq $0,$0,offset`; the loop in `tb/branch.hex` does this.

### What happens to an unsupported instruction?

It moves through the pipeline without writing a register or memory and without branching. There is no exception. The all-zero word behaves the same way and can serve as a no-operation.

### Can I run compiled C code?

Not directly. The core supports nine instructions, each memory holds 256 words, and the repository contains no assembler or compiler setup. The existing programs are hexadecimal files with the assembly in comments. [Usage](project:five-stage-mips-processor/usage) explains the format.

## Simulation

### Why do I see x values in the recorded waveforms?

Icarus Verilog simulates four-state logic, and registers other than `$0` are unknown until an instruction writes them. Reading one earlier gives `x`. In the branch test, `PCSrcD` is unknown in C11, in C21 and in the first half of C17. The branch is held in all three cycles, so the value has no effect. It is also unknown in the first half of C23, until the load writes its register on the falling edge; the decision is settled before the next rising edge. If `PCSrcD` were still unknown at a sampling point with `StallD` = 0, `tb_branch` would report an error.

### Were the results reproduced for this site?

No. All numbers on these pages come from the record in the repository, which covers one run on Icarus Verilog and one on Verilator. You can repeat them with `sh run.sh`.

## Hardware and reuse

### Does it run on an FPGA, and how fast is it?

Neither question has been examined. The repository contains no synthesis script, constraint file, timing report or board design, and it states no clock frequency. The 10 ns clock period in the testbenches is a simulation setting, not a measurement. If you plan a hardware version, note two properties of the RTL: both memories are read combinationally, and the register file uses the falling clock edge.

### Under which licence is the code published?

None is stated. The repository has no licence file, so do not assume open-source terms just because the code is publicly readable. Ask the owner through the [GitHub repository](https://github.com/LOVE4KIMCHAEWON/ddca-mips-pipeline) before you copy, modify or redistribute it.

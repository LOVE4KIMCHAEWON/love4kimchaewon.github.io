The processor has been checked in simulation with four self-checking testbenches. Each one drives the design, compares it with expected values written into the testbench, and ends either with `PASS` or with an error. Nobody has to inspect a waveform to know whether a run succeeded.

The results on this page are quoted from the record in the repository. They were not run again for this site.

## Method

- **Directed programs.** `tb_data`, `tb_branch` and `tb_reset` each run a short hand-written program from `tb/`. The programs are built to reach specific hazard situations. Some use values chosen so that a decision made too early differs from the correct one.
- **Expectations for every cycle.** `tb_data` and `tb_branch` know in which cycles a stall has to occur, and `tb_branch` also knows the cycles in which a branch has to redirect Fetch. They compare `StallF`, `StallD`, `FlushE` and `PCSrcD` in every cycle, so a superfluous stall is an error just like a missing one.
- **Checks on the effect as well as the decision.** In the cycle after a stall, the PC and IF/ID must be unchanged and Execute must hold a bubble. After a taken branch, `tb_branch` requires the target address in the PC and an empty IF/ID register. In all other cycles it requires the sequential instruction.
- **Final state.** At the end, registers, memory words and event counts must match.
- **Unknown values are errors.** Comparisons with expected values use `!==`, so an `x` fails the check in a four-state simulator. The only place where an unknown `PCSrcD` is accepted is a held branch, where it has no effect.
- **Sampling point.** `tb_data` and `tb_branch` sample 1 ns after the falling edge: after Writeback has written the register file and before the next rising edge.

## What each testbench checks

### tb_decode: control signals

This testbench applies all 4,096 combinations of the 6-bit fields `Op` and `Funct` to `controller`. For each combination it checks `RegWriteD`, `MemWriteD`, `BranchD` and `MemtoRegD`. For the supported R-type functions, `addi`, `lw` and `sw`, it also checks the operand selection and the ALU operation.

The totals must be 133 register writes, 64 stores and 64 branches. The number 133 is 5 R-type functions plus 64 combinations each for `addi` and `lw`, whose opcodes make `Funct` irrelevant.

### tb_data: ALU, forwarding and loads

| Cycle | Situation | Expected behaviour |
|---|---|---|
| C4 | Memory and Writeback both hold a value for `$1` | Both operands come from Memory, the sum is 14 |
| C5, C6 | The two operands come from different stages | `ForwardAE` and `ForwardBE` are 10 and 01, then 01 and 10 |
| C6 | Decode reads the register that Writeback is writing | `RD1D` is 14 |
| C12 | Store with a forwarded base and a negative offset | Address 16, store data 15 |
| C13, C17, C26 | A load directly in front of an instruction that needs its value | One stall cycle each |
| C15, C28 | The loaded word is needed as operand A, then as operand B | Forwarded from Writeback |
| C16, C19 | Store data produced by the ALU, then by a load | Forwarded from Memory, then from Writeback |
| C20 | A load in front of an `addi` that only writes the same register | The conservative stall occurs |
| C24 | A write to `$0` is waiting in Memory | It is not forwarded |

At the end, 18 registers and four memory words must be correct. The program also runs `slt` on the smallest and the largest signed number, in both orders.

### tb_branch: interlocks, redirects and wrong paths

The program makes nine branch decisions:

| Branch at | Held in | Decided in | Decision | What it exercises |
|---|---|---|---|---|
| 24 | C7 | C8 | Not taken | The old register values are equal, the new one from Memory is not |
| 36 | C11 | C12 | Taken, to 44 | Operand B from Memory |
| 52 | C16, C17 | C18 | Not taken | Operand A from a load |
| 64 | C21, C22 | C23 | Taken, to 72 | Operand B from a load |
| 80 | C27 | C28 | Not taken | Loop condition, first iteration |
| 84 | – | C29 | Taken, to 76 | Backward branch |
| 80 | C32 | C33 | Taken, to 92 | Loop exit |
| 96 | – | C36 | Not taken | Operands already in the register file |
| 108 | – | C39 | Taken, to 116 | Both operands from Memory, without a stall |

Four of the five instructions that these branches discard would leave a visible trace: two write `$20`, and two store to byte addresses 16 and 24. The testbench requires that `$20` keeps the value 77, that both memory words keep their initial contents, and that only the two intended stores reach Memory.

### tb_reset: cold start and warm restart

After the cold start has been checked, the program runs until a register write is waiting in Writeback, a store in Memory, a load in Execute and a stalled branch in Decode. Then `reset` goes high. `$3` must keep the value 91, memory word 1 must keep `cafef00d`, and after the next rising edge the PC and the pipeline must be empty. Finally, the program has to run to completion from address 0.

## Recorded results

All four testbenches passed on both simulators.

| Simulator | Version given in `sim/results.txt` |
|---|---|
| Icarus Verilog / VVP | WebAssembly build, `@veriflow/iverilog-wasm` 0.1.4 |
| Verilator | Python distribution 5.48.0, simulation banner 5.49 |

Both runs report the same totals:

| Testbench | Recorded result |
|---|---|
| `tb_decode` | 4,096 combinations, 133 register writes, 64 stores, 64 branches |
| `tb_data` | 18 registers checked, 4 stalls, 4 stores. Memory words 4, 5, 6 and 9 hold 15, 16, 16 and 1 |
| `tb_branch` | 8 held cycles, 5 taken, 4 not taken, 2 stores |
| `tb_reset` | Cold start, warm reset during a stall, suppressed writes and restart. Memory words 1 and 2 hold 12 and 55 after the restart |

The waveforms in `sim/` come from Icarus Verilog, which simulates four-state logic. `sim/results.txt` also contains the branch trace of that run, line by line. [Usage](project:five-stage-mips-processor/usage) explains its format.

## What is not covered

The repository contains no random test programs, no comparison with a reference model, no formal proof and no coverage report. There is also no synthesis, gate-level simulation, timing analysis or FPGA run, so the results say nothing about clock frequency or area.

Some implemented behaviour is not exercised by any test program:

- a load and its consumer with exactly one independent instruction between them;
- a stall that is triggered only by register 0;
- signed overflow in `add`, `addi` or `sub`;
- misaligned addresses and data addresses above 1020;
- unsupported instructions in the running pipeline, apart from the all-zero word. `tb_decode` checks their control signals at the controller only;
- a reset that arrives at another point of the clock cycle. `tb_reset` raises `reset` right after a rising edge.

These are gaps in the tests, not known errors. To close one of them, [Usage](project:five-stage-mips-processor/usage) describes how to add a program and a testbench.

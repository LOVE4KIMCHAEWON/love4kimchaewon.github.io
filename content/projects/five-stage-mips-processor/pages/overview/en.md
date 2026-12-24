This project is a 32-bit, in-order, five-stage MIPS processor written in SystemVerilog. It implements the pipelined processor of Figure 7.58 in Harris & Harris, *Digital Design and Computer Architecture*, which appears on slide 87 of Lecture 12 of the [DDCA course](column:ddca).

A textbook figure shows which blocks and wires exist. It does not settle every question a working circuit has to answer: which clock edge the register file writes on, what happens when a stall and a flush arrive in the same cycle, or what reset does to a store that is already halfway through the pipeline. The RTL in this project answers those questions explicitly, and four self-checking testbenches hold it to the answers in simulation.

![Block diagram of the stages Fetch, Decode, Execute, Memory and Writeback, separated by the IF/ID, ID/EX, EX/MEM and MEM/WB registers. PCSrcD and PCBranchD return from Decode to Fetch, ALUOutM returns from Memory to Decode and Execute, and ResultW returns from Writeback to Decode and Execute.](assets/datapath.svg "Five stages, four pipeline registers and three return paths | Source: project repository")

## What is implemented

The source files are in `rtl/`, the testbenches in `tb/`.

| Area | What the RTL does | Source files | Checked by |
|---|---|---|---|
| Instruction set | `add`, `sub`, `and`, `or`, `slt`, `addi`, `lw`, `sw`, `beq` | `maindec.sv`, `aludec.sv`, `alu.sv` | `tb_decode`, `tb_data`, `tb_branch` |
| Five stages | Fetch, Decode, Execute, Memory and Writeback, separated by four register banks that load on the rising edge | `datapath.sv`, `if_id.sv`, `id_ex.sv`, `ex_mem.sv`, `mem_wb.sv` | `tb_data`, `tb_branch`, `tb_reset` |
| Forwarding into Execute | ALU operands and store data come from Memory or Writeback when the register value read in Decode is out of date. The younger result, in Memory, wins | `hazard.sv`, `execute.sv` | `tb_data` |
| Load-use interlock | One stall cycle between a load and an instruction right behind it that needs the loaded value | `hazard.sv` | `tb_data` |
| Branch resolution | `beq` compares its operands and computes its target in Decode, with forwarding from Memory on both operands | `decode.sv` | `tb_branch` |
| Branch interlock | One stall cycle directly behind an ALU producer, two directly behind a load | `hazard.sv` | `tb_branch` |
| Wrong-path discard | A taken branch clears the one instruction fetched behind it | `if_id.sv`, `flopenrc.sv` | `tb_branch` |
| Reset | Synchronous and active high. Empties the pipeline and suppresses pending register and memory writes | `flopenrc.sv`, `regfile.sv`, `dmem.sv` | `tb_reset` |

## What makes it interesting

- **Early branch resolution creates a new data hazard.** Deciding a branch in Decode keeps the cost of a taken branch down to one discarded instruction. The comparator then needs its operands one stage earlier than the ALU does, so Decode has its own pair of forwarding multiplexers and its own interlock.
- **A waiting branch can show the wrong decision.** While a branch is held, the comparator already produces an answer from operands that are not final. The design does not mask this raw `PCSrcD`. It relies on register priority: the PC and IF/ID registers check their enable first, so a held register ignores both a new value and a clear. [Hazard handling](project:five-stage-mips-processor/hazard-handling) follows a recorded case in which `PCSrcD` is 1 in two consecutive samples and the final answer is 0.
- **A register is written and read in the same cycle.** Writeback writes on the falling clock edge and Decode reads the new value before the next rising edge, so no bypass from Writeback to Decode is needed. [Pipeline datapath](project:five-stage-mips-processor/pipeline-datapath) shows the recorded timing.
- **The RTL can be read next to the figure.** The 25 modules have one file each, every pipeline field is its own register instance, and signal names carry their stage as a suffix: `RsD` in Decode, `RsE` in Execute, `ALUOutM` in Memory.

## Scope and status

These pages describe commit `7c11063` of 7 December 2026.

- **Implemented:** the nine instructions and the mechanisms in the table above. Fetch always continues with the sequential instruction.
- **Tested:** in simulation only. The repository records a passing run of all four testbenches on Icarus Verilog (a WebAssembly build) and on Verilator, and it includes the Icarus waveforms.
- **Not supported:** jumps, exceptions, interrupts and caches. Figure 7.58 selects the next PC from two inputs only, `PCPlus4F` and `PCBranchD`, so no jump belongs to this design. An opcode or R-type function outside the list writes nothing and does not branch.
- **Not in the repository:** synthesis scripts, timing reports, FPGA projects and a licence file. No clock frequency is stated anywhere.

## Where to go next

| If you want to | Read |
|---|---|
| run the testbenches and see four `PASS` lines | [Getting started](project:five-stage-mips-processor/getting-started) |
| run a single bench, read its output and waveform, or load your own program | [Usage](project:five-stage-mips-processor/usage) |
| find a module, an encoding or a control signal | [Architecture](project:five-stage-mips-processor/architecture) |
| follow values through the stages and pipeline registers | [Pipeline datapath](project:five-stage-mips-processor/pipeline-datapath) |
| understand forwarding, stalls and branch timing | [Hazard handling](project:five-stage-mips-processor/hazard-handling) |
| see what was tested and what was not | [Simulation and verification](project:five-stage-mips-processor/verification) |
| check limits, common surprises and reuse terms | [FAQ](project:five-stage-mips-processor/faq) |

For the theory behind the design, start with [pipelining fundamentals](article:ddca-lec-12), then read about [data hazards](article:ddca-lec-12) and [control hazards](article:ddca-lec-12).

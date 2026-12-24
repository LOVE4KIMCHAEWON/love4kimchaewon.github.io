The design has two boundaries. `top` connects the processor core to two separate memories. Inside the core, `mips` connects a controller, which decodes each instruction once, to a datapath, which carries values and control signals through the five stages. All hazard logic sits in one combinational module inside the datapath.

This page is a reference for modules, encodings and control signals. The movement of data through the stages is described in [Pipeline datapath](project:five-stage-mips-processor/pipeline-datapath).

## Module hierarchy

Every module has its own file in `rtl/`. In the tree below, the first word is the module name and the second is the instance name; the building blocks of each stage are listed on the right. Instance names matter when you look for a signal in a waveform: the comparator result of the branch testbench is `tb_branch.dut.core.dp.decode_stage.EqualD`.

```text title="Modules and instances"
top dut
├── mips core
│   ├── controller control
│   │   ├── maindec main_decoder
│   │   └── aludec alu_decoder
│   └── datapath dp
│       ├── fetch fetch_stage        adder, mux2, flopenrc
│       ├── if_id fd                 2 x flopenrc
│       ├── decode decode_stage      regfile regs, signext, sl2, adder, 2 x mux2, eqcmp
│       ├── id_ex de                 12 x flopenrc
│       ├── execute execute_stage    2 x mux3, 2 x mux2, alu
│       ├── ex_mem em                6 x flopenrc
│       ├── mem_wb mw                5 x flopenrc
│       ├── mux2 writeback
│       └── hazard hazards
├── imem im
└── dmem dm
```

| Module | Responsibility |
|---|---|
| `top` | Connects the core to the memories. Exposes `PCF`, `ALUOutM`, `WriteDataM` and `MemWriteM` to a testbench |
| `mips` | Connects controller and datapath through `Op`, `Funct` and the Decode-stage control signals |
| `controller` | Decodes the opcode and function field in Decode |
| `datapath` | Wires the stages, the four register banks and the hazard unit together |
| `fetch` | PC register, PC + 4 and next-PC selection |
| `decode` | Field extraction, register file, sign extension, branch target and branch comparison |
| `execute` | Forwarding multiplexers, ALU and selection of the destination register |
| `if_id`, `id_ex`, `ex_mem`, `mem_wb` | The four pipeline register banks |
| `hazard` | Forwarding selects, stalls and the Execute flush. Contains no registers |
| `flopenrc` | Register with reset, enable and clear, used for the PC and for every pipeline field |

There is no module for the Memory stage. The datapath brings its signals out to the ports of the core, and `dmem` sits outside.

## Core and memories

| Port of `mips` | Direction | Meaning |
|---|---|---|
| `clk`, `reset` | in | Common clock and synchronous, active-high reset |
| `PCF` | out | Byte address of the instruction being fetched |
| `InstrF` | in | Instruction word at that address |
| `ALUOutM` | out | Data address |
| `WriteDataM`, `MemWriteM` | out | Store data and store enable |
| `ReadDataM` | in | Word read from data memory |

Instruction memory and data memory hold 256 words each and are indexed by `A[9:2]`. Both read combinationally; data memory writes on the rising edge. Programs should use aligned byte addresses from 0 to 1020. The other address bits are ignored, so an address outside this range selects a word inside it.

A [multi-cycle processor](article:ddca-lec-11) can reuse one memory and one ALU in different cycles of an instruction. Here, all five stages can be busy in the same cycle. Fetch and Memory therefore have separate memories, and Fetch and Decode have their own adders for PC + 4 and for the branch target.

## Instruction set

`Op` and `Funct` are hexadecimal.

| Instruction | `Op` | `Funct` | Operation |
|---|---|---|---|
| `add rd, rs, rt` | 00 | 20 | `rd = rs + rt` |
| `sub rd, rs, rt` | 00 | 22 | `rd = rs - rt` |
| `and rd, rs, rt` | 00 | 24 | `rd = rs & rt` |
| `or rd, rs, rt` | 00 | 25 | `rd = rs \| rt` |
| `slt rd, rs, rt` | 00 | 2A | `rd = 1` if `rs < rt` as signed numbers, otherwise 0 |
| `addi rt, rs, imm16` | 08 | – | `rt = rs + sign_ext(imm16)` |
| `lw rt, imm16(rs)` | 23 | – | Load the word at `rs + sign_ext(imm16)` into `rt` |
| `sw rt, imm16(rs)` | 2B | – | Store `rt` at `rs + sign_ext(imm16)` |
| `beq rs, rt, imm16` | 04 | – | If `rs` equals `rt`, continue at `PCPlus4D + (SignImmD << 2)` |

Results of additions and subtractions wrap to 32 bits; there is no overflow exception. The subset consists of the instructions used in the examples on slides 6, 54, 65, 72 and 80–82 of the lecture.

## Control signals

The main decoder turns the opcode into control signals. All outputs default to 0, so a signal that an instruction does not need is 0 rather than unknown.

| Instruction | `RegWrite` | `RegDst` | `ALUSrc` | `Branch` | `MemWrite` | `MemtoReg` | `ALUOp` |
|---|---|---|---|---|---|---|---|
| R-type | 1 | 1 | 0 | 0 | 0 | 0 | 10 |
| `addi` | 1 | 0 | 1 | 0 | 0 | 0 | 00 |
| `lw` | 1 | 0 | 1 | 0 | 0 | 1 | 00 |
| `sw` | 0 | 0 | 1 | 0 | 1 | 0 | 00 |
| `beq` | 0 | 0 | 0 | 1 | 0 | 0 | 01 |
| Any other | 0 | 0 | 0 | 0 | 0 | 0 | 00 |

The ALU decoder combines `ALUOp` with the function field:

| `ALUOp` | `Funct` | `ALUControl` | ALU operation |
|---|---|---|---|
| 00 | ignored | 010 | Add |
| 01 | ignored | 110 | Subtract. `beq` does not use the result, because it compares in Decode |
| 10 | 20 | 010 | Add |
| 10 | 22 | 110 | Subtract |
| 10 | 24 | 000 | And |
| 10 | 25 | 001 | Or |
| 10 | 2A | 111 | Signed set-less-than |
| 10 | other | 010 | Result not used, `ALUValid` is 0 |

`ALUValid` closes a gap between the two decoders. The main decoder sees only the opcode and would allow every R-type word to write a register. The controller therefore combines both results:

```systemverilog title="rtl/controller.sv"
// An unsupported R function, including a cleared instruction word, cannot write.
assign RegWriteD = RegWrite && ALUValid;
```

The all-zero word is such a case. It writes nothing, stores nothing and does not branch, which is what allows the pipeline to turn an instruction into a bubble by clearing the IF/ID register.

All control signals are produced in Decode and used in different stages:

| Signal | Used in | Effect when 1 |
|---|---|---|
| `BranchD` | Decode, hazard unit | The instruction is a `beq` |
| `RegDstE` | Execute | The destination register is `rd` instead of `rt` |
| `ALUSrcE` | Execute | The second ALU operand is `SignImmE` instead of a register value |
| `ALUControlE` | Execute | 3-bit code, see the table above |
| `MemWriteM` | Memory | Data memory stores `WriteDataM` |
| `MemtoRegW` | Writeback | `ResultW` is the loaded word instead of the ALU result |
| `RegWriteW` | Writeback | The register file writes `ResultW` into `WriteRegW` |

The hazard unit also reads `RegWriteE`, `RegWriteM`, `RegWriteW`, `MemtoRegE` and `MemtoRegM`. The article on the [single-cycle datapath](article:ddca-lec-10) introduces these control signals without a pipeline.

## Names in the RTL and in the figure

The last letter of a pipeline signal is the stage in which the value is valid: F, D, E, M or W. If you read the RTL next to Figure 7.58, note three differences in naming:

| In the figure | In the RTL |
|---|---|
| `RdE` on both sides of ID/EX | `RdD` before the register, `RdE` after it |
| `PC'` | `PCNextF` |
| Clear pin of IF/ID | `FlushD`, connected to `PCSrcD` |

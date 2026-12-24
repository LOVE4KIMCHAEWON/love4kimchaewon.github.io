A pipeline starts an instruction before the previous ones have finished. An instruction can therefore need a value that is not in the register file yet, or it can have been fetched from the wrong address. This processor answers with three measures: it forwards results that already exist, it stalls when a result does not exist yet, and it discards the instruction fetched behind a taken branch.

The articles on [data hazards](article:ddca-lec-12) and [control hazards](article:ddca-lec-12) cover the theory. This page describes what the RTL does. Cycle numbers such as C16 refer to the recorded waveforms in `sim/`.

## Stall cycles by distance

The cost of a dependency depends on the producer, on the consumer, and on the number of instructions between them.

| Producer | Consumer | Instructions between | Stall cycles | The value arrives through | Recorded example |
|---|---|---|---|---|---|
| ALU instruction | ALU operand or store data | 0 | 0 | `ALUOutM`, select 10 | `tb_data`, C4 |
| ALU instruction | ALU operand or store data | 1 | 0 | `ResultW`, select 01 | `tb_data`, C5 |
| `lw` | ALU operand or store data | 0 | 1 | `ResultW`, select 01 | `tb_data`, C13 to C15 |
| `lw` | ALU operand or store data | 1 | 0 | `ResultW`, select 01 | None |
| ALU instruction | `beq` | 0 | 1 | `ALUOutM` | `tb_branch`, C7 and C8 |
| ALU instruction | `beq` | 1 | 0 | `ALUOutM` | `tb_branch`, C39 |
| `lw` | `beq` | 0 | 2 | Register file | `tb_branch`, C16 to C18 |
| `lw` | `beq` | 1 | 1 | Register file | None |
| Either | Either | 2 or more | 0 | Register file | `tb_data`, C6 |

The two rows without a recorded example follow from the equations in `rtl/hazard.sv`. A taken branch costs one additional cycle for the discarded instruction. These are the penalties that enter a CPI calculation such as the one in [pipeline performance analysis](article:ddca-lec-12-supplement); the repository itself does not report a CPI.

## Forwarding into Execute

![Operand selection in Execute. A three-input multiplexer controlled by ForwardAE selects RD1E, ResultW or ALUOutM as SrcAE. A second one controlled by ForwardBE selects RD2E, ResultW or ALUOutM as WriteDataE, which goes to EX/MEM as store data and to the ALUSrcE multiplexer in front of the ALU.](assets/execute-forwarding.svg "Execute has one forwarding multiplexer per operand. Store data leaves before the immediate is selected | Redrawn from the repository documentation")

`ForwardAE` compares `RsE` with the destination registers in Memory and Writeback. `ForwardBE` does the same for `RtE`.

```systemverilog title="rtl/hazard.sv"
if (RsE != 5'd0 && RsE == WriteRegM && RegWriteM)
    ForwardAE = 2'b10;
else if (RsE != 5'd0 && RsE == WriteRegW && RegWriteW)
    ForwardAE = 2'b01;
else
    ForwardAE = 2'b00;
```

Memory is tested first because it holds the younger instruction. In C4 of `tb_data`, `add $2,$1,$1` is in Execute, and both instructions in front of it write `$1`: the older value 3 is in Writeback, the newer value 7 is in Memory. The sum is 14, so both operands came from Memory.

Register 0 never matches. A pending write to `$0` will be dropped, so forwarding its value would be wrong. C24 of `tb_data` checks this case.

## Load-use interlock

While a load is in Memory, `ALUOutM` carries its address. The loaded word appears on `ResultW` one cycle later. An instruction directly behind the load would reach Execute too early, so the hazard unit detects the pair while the load is in Execute and the next instruction is in Decode:

```systemverilog title="rtl/hazard.sv"
// Keep the lecture's field comparisons, including their conservative stalls.
assign lwstall = MemtoRegE && ((RsD == RtE) || (RtD == RtE));
```

After one stall cycle, the consumer enters Execute just as the load enters Writeback, and forwarding with select 01 supplies the word.

The test is conservative. It compares both register fields of the instruction in Decode without asking whether the instruction reads them. In C20 of `tb_data`, `lw $13,4($9)` is followed by `addi $13,$0,21`. The `addi` only writes `$13`, yet the pipeline stalls. The equation comes from slide 86 of the lecture, and the testbench expects this stall. The stall equations also make no exception for register 0. Both effects cost time but never change a result.

## Branches in Decode

![Branch circuit in Decode. ForwardAD selects RD1D or ALUOutM, ForwardBD selects RD2D or ALUOutM. The equality comparator produces EqualD, and BranchD AND EqualD produces PCSrcD, which controls the PC multiplexer and the IF/ID clear.](assets/branch-resolution.svg "The comparator has its own forwarding multiplexers. The target is computed in parallel | Source: project repository")

`beq` is decided in Decode. Each comparator input takes either the register file output or `ALUOutM`:

```systemverilog title="rtl/hazard.sv"
// Slide 86. Only ALUOutM is wired back to the D comparator.
assign ForwardAD = (RsD != 5'd0) && (RsD == WriteRegM) && RegWriteM;
assign ForwardBD = (RtD != 5'd0) && (RtD == WriteRegM) && RegWriteM;
```

This path cannot help in two situations. The result of an instruction in Execute is not stored in a pipeline register yet, and for a load in Memory, `ALUOutM` is an address. The branch has to wait in both:

```systemverilog title="rtl/hazard.sv"
// An E result is too early for D. A load in M still has only its address on ALUOutM.
assign branchstall =
    (BranchD && RegWriteE && ((RsD == WriteRegE) || (RtD == WriteRegE))) ||
    (BranchD && MemtoRegM && ((RsD == WriteRegM) || (RtD == WriteRegM)));
```

A load directly in front of a branch meets the condition twice, first in Execute and then in Memory. In the third cycle the load is in Writeback, and the comparator reads the new value from the register file after the falling edge.

When the branch is taken, the PC receives `PCBranchD` and the IF/ID register is cleared. One instruction is lost. There is no delay slot: the instruction behind a taken branch never executes.

## Stall and flush priority

`StallF`, `StallD` and `FlushE` are all equal to `lwstall || branchstall`. Together with `PCSrcD` and `reset`, they decide what each register does on the next rising edge:

| Situation | PC | IF/ID | ID/EX | EX/MEM and MEM/WB |
|---|---|---|---|---|
| No stall, `PCSrcD` = 0 | Loads `PCPlus4F` | Loads the fetched instruction | Loads | Load |
| Stall, any value of `PCSrcD` | Holds | Holds | Cleared, a bubble | Load |
| No stall, `PCSrcD` = 1 | Loads `PCBranchD` | Cleared, a bubble | Loads the branch | Load |
| `reset` = 1 | 0 | 0 | 0 | 0 |

The second row is the subtle one. `PCSrcD` is not masked during a stall, so it can be 0, 1 or, in a four-state simulation, unknown. This is safe only because the pipeline register checks its enable before its clear. With the opposite order, a provisional 1 would erase the waiting branch from IF/ID before its operand arrives.

## A branch that waits for a load

This excerpt from the branch program puts the priority rule to the test:

```text title="tb/branch.hex (excerpt)"
20070004  //  44  addi $7,$0,4
8c080004  //  48  lw $8,4($0)       address 4 holds the value 9
11070002  //  52  beq $8,$7,2       address equals $7, load value differs
ac05000c  //  56  sw $5,12($0)      must store after the comparison resolves
```

Every value that shows up too early is 4: the old content of `$8`, which an earlier instruction has set, and the address of the load. `$7` is 4 as well. Only the loaded word is different, it is 9. Acting on an early comparison would take a branch that must not be taken.

![Recorded waveform from 165 to 195 ns with the rows clk, CmpAD, CmpBD, ForwardAD, StallD / FlushE and PCSrcD. CmpAD changes from 4 to 9 at 190 ns and PCSrcD goes from 1 to 0 at the same time. CmpBD and PCSrcD are unknown from 175 to 180 ns.](assets/load-branch-trace.svg "Recorded with Icarus Verilog. PCSrcD is high while the branch is held and falls when the loaded value arrives | Source: project repository")

| Sample | The load is in | Comparator A | Comparator B | `StallD` | `PCSrcD` | On the next rising edge |
|---|---|---|---|---|---|---|
| C16, 171 ns | Execute | 4, the old `$8` | 4, forwarded from Memory | 1 | 1 | PC and IF/ID hold, ID/EX is cleared |
| C17, 181 ns | Memory | 4, the load address | 4, from the register file | 1 | 1 | The same again |
| C18, 191 ns | Writeback | 9, from the register file | 4, from the register file | 0 | 0 | The store at address 56 enters Decode |

From 175 to 180 ns, comparator B is unknown because `$7` is in Writeback and its write waits for the falling edge. IF/ID is held during that time, so the unknown value has no effect. The branch finally falls through, and the store writes 33 to byte address 12, which the testbench checks.

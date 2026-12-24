Up to five instructions are in the processor at the same time. Every value that an instruction needs later has to travel with it, so the datapath stores that value in a register at each stage boundary. All of these registers load on the rising clock edge.

The register file is the exception. It writes on the falling edge, in the middle of the cycle, and this one decision determines how Writeback and Decode work together.

![Block diagram of the five stages. PCSrcD and PCBranchD run from Decode back to Fetch. ALUOutM runs from Memory back to the Decode comparator and the Execute operands. ResultW runs from Writeback back to the Decode register file and the Execute operands.](assets/datapath.svg "Values move left to right through the register banks. The three lines running back are the branch decision, ALUOutM and ResultW | Source: project repository")

## What each stage does

| Stage | Modules | Work in one cycle |
|---|---|---|
| Fetch (F) | `fetch`, `imem` | Reads the instruction at `PCF`, computes `PCPlus4F` and selects the next PC |
| Decode (D) | `decode`, `controller` | Reads two registers, extends the immediate, produces the control signals, computes `PCBranchD` and compares the operands of `beq` |
| Execute (E) | `execute` | Selects the forwarded operands, runs the ALU and selects the destination register |
| Memory (M) | `dmem` | Reads the word at `ALUOutM`. A store writes `WriteDataM` there on the edge that ends the cycle |
| Writeback (W) | `mux2`, `regfile` | Selects `ResultW` from the ALU result or the loaded word, and writes it to the register file |

A load uses all five stages. In the recorded run of `tb_data`, `lw $10,-4($9)` at byte address 44 moves as follows:

| Cycle | Stage | Recorded values |
|---|---|---|
| C11 | F | `PCF` is 44 |
| C12 | D | The base register number is 9, the offset is −4 |
| C13 | E | The ALU adds the offset to the base 20, which is forwarded from Writeback. `ALUOutE` is 16 |
| C14 | M | `ALUOutM` is 16. This is the **address** of the load, not its data |
| C15 | W | `ResultW` is 15, the loaded word, and is written to `$10` |

The entry for C14 explains much of the hazard logic. The path from Memory back to Decode and Execute carries `ALUOutM`, so while a load is in Memory, that path does not offer the loaded value.

## Pipeline registers

| Bank | Data fields | Control fields | Width | On a rising edge without reset |
|---|---|---|---|---|
| IF/ID | `InstrF`, `PCPlus4F` | None | 64 bits | Holds if `StallD` is 1. Otherwise clears if `PCSrcD` is 1. Otherwise loads |
| ID/EX | `RD1D`, `RD2D`, `SignImmD`, `RsD`, `RtD`, `RdD` | `RegWriteD`, `MemtoRegD`, `MemWriteD`, `ALUControlD`, `ALUSrcD`, `RegDstD` | 119 bits | Clears every field if `FlushE` is 1. Otherwise loads |
| EX/MEM | `ALUOutE`, `WriteDataE`, `WriteRegE` | `RegWriteE`, `MemtoRegE`, `MemWriteE` | 72 bits | Always loads |
| MEM/WB | `ReadDataM`, `ALUOutM`, `WriteRegM` | `RegWriteM`, `MemtoRegM` | 71 bits | Always loads |

Each field is an instance of the same register, `flopenrc`. The PC is one as well.

```systemverilog title="rtl/flopenrc.sv"
always_ff @(posedge clk) begin
    if (reset)
        q <= '0;
    else if (en) begin
        // A disabled IF/ID bank holds a waiting branch, even if clear is high.
        if (clear)
            q <= '0;
        else
            q <= d;
    end
end
```

The order of the conditions is part of the design: reset first, then enable, then clear. [Hazard handling](project:five-stage-mips-processor/hazard-handling) shows a recorded case in which checking clear before enable would discard a waiting branch. Because reset comes first, it also works while the pipeline is stalled.

ID/EX stores the raw register values `RD1D` and `RD2D`, not the forwarded values that the branch comparator sees. Execute does its own forwarding, and `RsE` and `RtE` travel along so that the hazard unit can compare them.

## Two clock edges in one cycle

Writeback and Decode share the register file in every cycle. Writeback writes on the falling edge, and Decode reads combinationally, so a value written in the middle of the cycle reaches the ID/EX register on the next rising edge.

```systemverilog title="rtl/regfile.sv"
always_ff @(negedge clk) begin
    if (!reset && WE3 && A3 != 5'd0)
        rf[A3] <= WD3;
end

assign RD1 = (A1 == 5'd0) ? 32'd0 : rf[A1];
assign RD2 = (A2 == 5'd0) ? 32'd0 : rf[A2];
```

![Timing diagram from 60 to 85 ns. In cycle C6 ResultW is 14 for register 2. RD1D is unknown until the falling edge at 70 ns and 14 afterwards. RD1E holds 14 from the rising edge at 75 ns.](assets/register-file-half-cycle.svg "Cycle C6 of tb_data: register 2 is written on the falling edge and read in the same cycle. X means that no value has been written yet | Redrawn from the repository documentation")

The figure uses the recorded values of `tb_data`. In C6, `add $2,$1,$1` is in Writeback while `or $5,$2,$3` is in Decode. `$2` has never been written before, so 14 can only come from the write in the same cycle. The testbench checks exactly this.

As a result, the design needs no bypass from Writeback to Decode. In exchange, the value reaches Decode only in the second half of the cycle, and the branch comparison has to finish in the time that is left. The repository does not measure what this means for the clock period.

Register 0 is hardwired. A write to it is dropped, and a read returns 0.

## Selecting the next PC

By default, Fetch continues with the sequential instruction, and the next PC is `PCPlus4F`. If Decode reports a taken branch through `PCSrcD`, the next PC is `PCBranchD`, which a separate adder in Decode computes as `PCPlus4D + (SignImmD << 2)`. While `StallF` is 1, the PC keeps its value whatever `PCSrcD` says.

## Reset

`reset` is active high and synchronous. It empties the pipeline but does not erase results that have already been written.

| State | While `reset` is 1 |
|---|---|
| PC and all four register banks | Set to 0 on the rising edge, even during a stall |
| Register file | Keeps its contents. A write waiting in Writeback is blocked on the falling edge |
| Data memory | Keeps its contents. A store waiting in Memory is blocked on the rising edge |
| Instruction memory | Not affected |

After reset, execution starts at address 0. Registers other than `$0` hold no defined value until an instruction writes them, so a program must not expect them to be 0.

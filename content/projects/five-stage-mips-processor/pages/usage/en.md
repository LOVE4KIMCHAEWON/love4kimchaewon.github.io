`run.sh` checks the whole repository in one go. When you change the RTL or study a single mechanism, it is more convenient to run one testbench, read its trace lines and open its waveform. The core can also run a program of your own, as long as it uses only the nine supported instructions.

## Run a single testbench

Run every command from the repository root, because the testbenches open `tb/*.hex` and `sim/*.vcd` through relative paths. The commands below are the ones `run.sh` issues, with the testbench name filled in. With Icarus Verilog:

```bash
mkdir -p build sim
iverilog -g2012 -s tb_branch -o build/tb_branch.vvp tb/tb_branch.sv rtl/*.sv
vvp build/tb_branch.vvp
```

With Verilator 5:

```bash
mkdir -p build sim
verilator --binary --timing --trace --timescale 1ns/1ps \
    --top-module tb_branch --Mdir build/tb_branch tb/tb_branch.sv rtl/*.sv
build/tb_branch/Vtb_branch
```

The script has no switch for choosing the simulator. If both are installed, it always takes Icarus Verilog, so use the second set of commands to run Verilator.

| Testbench | Circuit under test | Program | Checked cycles | Waveform |
|---|---|---|---|---|
| `tb_decode` | `controller` alone | None. It drives `Op` and `Funct` directly | No clock | None |
| `tb_data` | `top` | `tb/data.hex`, 25 words | 34 | `sim/data.vcd` |
| `tb_branch` | `top` | `tb/branch.hex`, 30 words | 45 | `sim/branch.vcd` |
| `tb_reset` | `top` | `tb/reset.hex`, 8 words, started twice | Selected points | `sim/reset.vcd` |

## Read the console output

A `PASS` line appears only after every check of that testbench has held. On a mismatch, `$fatal` prints a message that names the failed check and ends the simulation.

`tb_branch` also prints one line for each cycle in which a `beq` is in Decode. These three lines come from the recorded Icarus Verilog run:

```text title="sim/results.txt (excerpt)"
C16 D_PC=52 StallD=1 ForwardAD=0 ForwardBD=1 PCSrcD=1
C17 D_PC=52 StallD=1 ForwardAD=1 ForwardBD=0 PCSrcD=1
C18 D_PC=52 StallD=0 ForwardAD=0 ForwardBD=0 PCSrcD=0
```

| Field | Meaning |
|---|---|
| `C16` | Cycle number. In cycle 1 the first instruction of the program is in Decode |
| `D_PC` | Byte address of the branch, computed as `PCPlus4D - 4` |
| `StallD` | 1 while the branch waits for an operand |
| `ForwardAD`, `ForwardBD` | 1 if comparator input A or B takes `ALUOutM` instead of the register file output |
| `PCSrcD` | The raw branch decision. It takes effect only when `StallD` is 0 |

The branch at address 52 was therefore held for two cycles and then fell through, although the raw decision was 1 in both held cycles. In C11 and C21 the recorded trace shows `PCSrcD=x`. There the branch reads a register that no instruction has written yet. It is held in those cycles as well, so the unknown value has no effect.

To find a printed cycle in the waveform, use the sampling rule of `tb_data` and `tb_branch`: the clock period is 10 ns, and cycle N is sampled at (N + 1) × 10 + 1 ns. C16 is therefore the state at 171 ns.

## Open a waveform

```bash
gtkwave sim/branch.vcd
```

| To follow | Open the scope | Add these signals |
|---|---|---|
| Branch waiting for a load | `tb_branch.dut.core.dp` in `sim/branch.vcd` | `PCF`, `InstrD`, `ForwardAD`, `StallD`, `FlushE`, `PCSrcD`, `decode_stage.EqualD` |
| Forwarding into Execute | `tb_data.dut.core.dp` in `sim/data.vcd` | `ForwardAE`, `ForwardBE`, `ALUOutM`, `ResultW`, `ALUOutE` |
| Register writes | `dut.core.dp` under the testbench, in any of the files | `RegWriteW`, `WriteRegW`, `ResultW` |
| Stores | `dut.core.dp` under the testbench, in any of the files | `MemWriteM`, `ALUOutM`, `WriteDataM` |

The recorded files contain signals but not the arrays `rf` and `RAM`. Follow register and memory contents through the write signals in the last two rows.

## Check a hand trace

The last part of `tb/branch.hex` is a short loop that is easy to trace on paper. It sets `$10` to 2, counts down to zero and stores the result at byte address 20.

```text title="tb/branch.hex (excerpt)"
200a0002  //  72  addi $10,$0,2
214affff  //  76  addi $10,$10,-1
11400002  //  80  beq $10,$0,2      exit on the second iteration
1000fffd  //  84  beq $0,$0,-3      back to byte PC 76
2014ffff  //  88  addi $20,$0,-1    wrong path on both iterations
ac0a0014  //  92  sw $10,20($0)
```

The table shows the recorded waveform `sim/branch.vcd` from C26 to C34. Numbers are byte addresses, and a dash is a bubble. Address 64 belongs to the code before the loop.

| Cycle | F | D | E | M | W | What happens |
|---|---|---|---|---|---|---|
| C26 | 80 | 76 | 72 | – | 64 | The counter value 2 is computed in Execute |
| C27 | 84 | 80 | 76 | 72 | – | `beq` needs the result of 76, which is still in Execute: stall |
| C28 | 84 | 80 | – | 76 | 72 | `ForwardAD` supplies 1 from Memory: not taken |
| C29 | 88 | 84 | 80 | – | 76 | `beq $0,$0,-3` is taken; the next PC is 76 |
| C30 | 76 | – | 84 | 80 | – | The instruction at 88 has been discarded |
| C31 | 80 | 76 | – | 84 | 80 | Second iteration |
| C32 | 84 | 80 | 76 | – | 84 | Stall, as in C27 |
| C33 | 84 | 80 | – | 76 | – | `ForwardAD` supplies 0: taken, the next PC is 92 |
| C34 | 92 | – | 80 | – | 76 | The instruction at 84 has been discarded |

The store at 92 reaches Memory in C37 and writes 0 to byte address 20.

## Load your own program

A program is a text file with one 32-bit word per line in hexadecimal. Comments after `//` are allowed. The repository contains no assembler, so you encode the words yourself, using the opcodes in [Architecture](project:five-stage-mips-processor/architecture) and these fields:

```text
R-type               Op[31:26]  rs[25:21]  rt[20:16]  rd[15:11]  0[10:6]  Funct[5:0]
addi, lw, sw, beq    Op[31:26]  rs[25:21]  rt[20:16]  imm16[15:0]
```

For example, `add $2,$1,$1` is `00211020` and `addi $1,$0,3` is `20010003`. The offset of `beq` counts instructions from the one after the branch: `1000fffd` at address 84 leads to 88 − 3 × 4 = 76.

The program is loaded by the testbench, so a new program needs a new testbench:

1. Save the program as `tb/<name>.hex`.
2. Copy `tb/tb_data.sv` to `tb/tb_<name>.sv` and rename the module to `tb_<name>`, also in the `$dumpvars` call. `tb_data` requires that no branch is ever taken, so start from `tb/tb_branch.sv` if your program contains `beq`.
3. Adapt the copy:

   | In the testbench | Change to |
   |---|---|
   | `$readmemh("tb/data.hex", dut.im.RAM, 0, 24);` | Your file and the index of its last word |
   | `dut.dm.RAM[7]` and `dut.dm.RAM[8]` | The data words your program loads |
   | `$dumpfile("sim/data.vcd");` | `sim/<name>.vcd` |
   | `cycle <= 34` | Enough cycles for your program, see below |
   | Expected stalls, the `case (cycle)` checks and the final register and memory checks | The results you worked out by hand |

4. Run it with the commands at the top of this page, or add `<name>` to the list in `run.sh` that reads `decode data branch reset`.

To choose the number of cycles, count *executed instructions + 3 + stall cycles + taken branches*. In that cycle the last instruction is in Writeback. Both recorded runs agree with this rule: `data.hex` executes 25 instructions with 4 stall cycles, and its last instruction is in Writeback in C32. `branch.hex` executes 28 instructions with 8 stall cycles and 5 taken branches, and ends in C44.

> [!important] Keep the loop that clears instruction memory
> There is no halt instruction. After the last word, the PC keeps running through instruction memory. The existing testbenches first fill all 256 words with zero, and a zero word has no effect. Without that loop, a four-state simulator would execute unknown words. The memory is indexed by `A[9:2]`, so after 256 words the program starts again from its first word.

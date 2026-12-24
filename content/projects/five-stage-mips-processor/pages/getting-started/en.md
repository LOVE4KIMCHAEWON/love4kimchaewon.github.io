One script compiles and runs all four testbenches. With a simulator installed, checking the processor takes a single command, and success means four lines that start with `PASS`.

## Requirements

You need a POSIX shell and one of two simulators. The repository documents Linux, macOS and WSL as environments.

| Item | Purpose | Notes |
|---|---|---|
| Icarus Verilog (`iverilog` and `vvp`) | Simulator, first choice of the script | Both commands must be on the `PATH` |
| Verilator 5, Make and a C++ compiler | Simulator, used when Icarus Verilog is not found | The script accepts `verilator` or `verilator-cli` as the command name |
| GTKWave (`gtkwave`) | Opening the waveforms | Optional. The testbenches run without it |

## Run the testbenches

```bash
git clone https://github.com/LOVE4KIMCHAEWON/ddca-mips-pipeline.git
cd ddca-mips-pipeline
sh run.sh
```

Start the script through `sh`, as shown. It is stored without the executable bit, so `./run.sh` is refused on a fresh clone.

A successful run contains these lines. They are quoted from the recorded results in `sim/results.txt`:

```text title="sim/results.txt (excerpt)"
PASS decode | 4096 Op/Funct pairs, 133 RF writes, 64 stores, 64 branches
PASS data | 18 registers checked, 4 stalls, 4 stores
RAM words 4, 5, 6, 9 = 15 16 16 1
PASS branch | 8 held cycles, 5 taken, 4 not taken, 2 stores
PASS reset | cold start, stalled warm reset, suppressed W/M writes, restart
Restart RAM words 1, 2 = 12 55
```

Your console shows more than that. `tb_branch` prints one line for every cycle in which a `beq` is in Decode, and the simulator adds messages of its own, such as the name of the waveform file. [Usage](project:five-stage-mips-processor/usage) explains how to read the branch lines.

## What the script does

1. It changes to its own directory, because the testbenches open their program and waveform files through relative paths.
2. It creates `build/` and `sim/` if they do not exist.
3. It selects a simulator in the order given above, and stops with a message if there is none.
4. It compiles and runs `tb_decode`, `tb_data`, `tb_branch` and `tb_reset`, in that order.

The script runs under `set -eu`, so it ends at the first command that fails. A testbench that finds a mismatch calls `$fatal`, which means that a failed check also ends the run and the remaining testbenches do not start.

| Path | Content after a run | Tracked by Git |
|---|---|---|
| `build/` | Compiled simulations | No, listed in `.gitignore` |
| `sim/data.vcd`, `sim/branch.vcd`, `sim/reset.vcd` | Waveforms of this run | Yes. The recorded versions are overwritten |
| `sim/results.txt` | Recorded console results | Yes. The script does not write this file |

> [!note] Your run replaces the recorded waveforms
> After a run, `git status` lists the three VCD files as modified. `git checkout -- sim` discards your versions and restores the recorded ones.

## If it does not run

| What you see | Cause | What to do |
|---|---|---|
| `Install Icarus Verilog (iverilog and vvp) or Verilator 5 with a C++ toolchain.` | No supported simulator is on the `PATH` | Install one. An installation with `iverilog` but without `vvp` does not count |
| `./run.sh` is refused | The file has no executable bit | Use `sh run.sh` |
| The shell stops at the `set -eu` line, for example under WSL | Git for Windows checked the files out with CRLF line endings. The repository stores LF but has no `.gitattributes` file to enforce it | Clone inside WSL, so that the files keep LF |
| A testbench ends with an error message instead of `PASS` | A check failed. The recorded runs pass, so look at your own changes to the RTL or the testbench first | The message names the failed check. Open the matching waveform as described in [Usage](project:five-stage-mips-processor/usage) |

## Next steps

To see the processor at work, open the branch waveform with `gtkwave sim/branch.vcd`, or trace the short countdown loop described in [Usage](project:five-stage-mips-processor/usage) by hand. [Simulation and verification](project:five-stage-mips-processor/verification) explains what the four `PASS` lines stand for.

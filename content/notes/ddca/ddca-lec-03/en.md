## I. Combinational blocks
### 1. 4-bit Comparator

![4-bit equality comparator: on the left, a box symbol with an equals sign; on the right, four XNOR gates feeding a four-input AND gate](assets/20260828163023.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

### 2. Arithmetic Logic Unit (ALU)
Gathers arithmetic and logic operations into one unit\
Example of an ALU that can perform 8 operations:

![On the left, the ALU operation table: F2:0 from 000 to 111 gives A AND B, A OR B, A + B, not used, A AND NOT B, A OR NOT B, A − B, SLT; on the right, an N-bit ALU circuit](assets/20260830131309.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

The explanation here is rather hard to follow and is only meant as an introduction; you can try building an ALU yourself
#### 3. Tri-State Buffer / switch
**Truth table**

![Symbol and truth table of a tri-state buffer: Y is Z when E is 0, and Y equals A when E is 1](assets/20260830131511.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

**Use**\
Connecting all inputs to one port would normally cause a short circuit, but switches make it possible to connect several inputs at once: by controlling the switches you decide which one drives and which do not, so there is no short circuit and they can all share the same path

**Circuit diagram**

![CMOS tri-state inverter: A controls the two outermost transistors, EN and its complement control the two middle ones; when EN is 0 the switches are open and Y is Z, when EN is 1 the switches are closed and Y is the complement of A](assets/20260830131945.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

This is a switch structure with an inverted output, and the switch is made of a PMOS on top and an NMOS below. If EN is 0, the PMOS input is 1, so it is off, and the NMOS input is 0, so it is off too; both ends of the switch are disconnected and there is no input. If it is 1, the input is $\bar{A}$
## II. Simplifying Boolean algebra
### 1. Simplifying with theorems
**eg.**
$$
\begin{align*}
F\ &=\ A\bar{B}+AB \\
&=\ A(\bar{B}+B) \\
&=A
\end{align*}
$$

### 2. Priority circuit

![Block diagram of a Priority Circuit, and the complete truth table with inputs A3 to A0 and outputs Y3 to Y0](assets/20260830135451.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

This is a buffer with 4 switches. The output priority goes from $A_3$ to $A_0$; only when no higher level is selected does it move on to the next level. Implementing it takes a great deal of work

**Simplifying the priority circuit**

![Truth table of the priority circuit with Xs, and the simplified circuit made of three AND gates](assets/20260830135746.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

It takes only 3 3-input AND gates
## III. Sequential circuits
### 1. Comparison
**Combinational circuits:**\
The output is determined entirely by the inputs

**Sequential circuits:**\
The output is determined by the inputs and the previous outputs\
So they have memory and can be used for storage
### 2. Capturing data
#### (1) Cross-Coupled Inverters

![Two inverters I1 and I2 connected head to tail; the output of I1 is Q and the output of I2 is the complement of Q](assets/20260830140549.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

The input of each gate is connected to the output of the other gate
#### (2) SRAM

![SRAM cell: a pair of cross-coupled inverters in the middle, connected on each side through a transistor controlled by the wordline to two complementary bitlines](assets/20260830140901.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

The most basic cross-coupled inverters give no way to change the values at the $Q$ and $\bar{Q}$ ends, so they have no practical value. SRAM solves this: both the $Q$ end and the $\bar{Q}$ end are connected to inputs. This is explained in detail later
#### (3) Types of memory
**Latches and Flip-Flops:**\
Fastest and most expensive; one needs 10 transistors

**SRAM:**\
Very fast; one needs 6 transistors

**DRAM:**\
Slower, but needs only one transistor and one capacitor

#### (4) R-S latch (Reset-Set Latch)
**Cross-coupled NAND gate version**

![R-S latch: two cross-coupled NAND gates; the upper gate takes S and outputs Q, the lower gate takes R and outputs Q′](assets/20260830151034.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

We assume that Q is 1 and Q' is 0; where this assumption comes from is explained in a moment.\
First compute S with Q', then use the new output Q to compute with R, which outputs the new Q'. This gives the following results:

| S   | R   | Q   | Q'  |
| --- | --- | --- | --- |
| 0   | 0   | 1   | 1   |
| 0   | 1   | 1   | 0   |
| 1   | 0   | 0   | 1   |
| 1   | 1   | 1   | 0   |

The first, second and fourth rows are not explained; you can work them out yourself.\
Here is an **explanation of the second row:**

Computing S = 1 with Q' = 0 gives the new Q = 1, and computing R = 0 with Q = 1 gives the new Q' = 1. This conflicts with Q = 0, Q' = 1 in the table, because it has not reached a steady state yet.

Put Q = 1, Q' = 1 back in and continue: this gives Q = 0, Q' = 1. From here on, however many more rounds you substitute, Q and Q' no longer change. The other rows can be verified in the same way; after the first round they no longer change and have entered the steady state.

So it is not hard to arrive at the following properties:

| S   | R   | Q   |
| --- | --- | --- |
| 0   | 0   | illegal  |
| 0   | 1   | 1   |
| 1   | 0   | 0   |
| 1   | 1   | unchanged  |

You can see that when S and R differ, it is in the Set / Reset state, and when S and R are both equal to 1, it is in the Hold state.

**Why are they called Set and Reset?**

Reset means clearing to zero, so it sets the value to zero, making Q = 0; Set is the reverse.

**About the assumption:**\
At the very beginning Q and Q' have no value at all and are completely empty. Set the initial state to S = 0, R = 1: even in this situation you still get Q = 1, and substituting on gives Q' = 0. Then immediately switch to the stable state S = R = 1, and initialization is done.

#### (5) Gated D Latch
Why does this thing exist? In the S-R latch we ran into the illegal case S = 0, R = 0, and the gated D latch is a structure that solves this problem perfectly

![Gated D latch: D and write enable go through two NAND gates to produce S and R, with D inverted at the input of the lower gate, followed by an R-S latch](assets/20260830160638.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

If write = 0, then S = R = 1, and nothing changes;\
If write = 1, then Q = D, which implements writing.

![Truth table of the gated D latch: Q keeps Qprev when WE is 0, and Q equals D when WE is 1](assets/20260830160946.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

#### (6) Register
**eg. 4-bit register**

![4-bit register: four gated D latches side by side sharing one write enable line, with inputs D3 to D0 and outputs Q3 to Q0](assets/20260830161616.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

It is built by putting four gated D latches together.

The simplified drawing looks like this:

![Simplified drawing of a register: a box labelled Register x, a 4-bit D input at the top, a 4-bit Q output at the bottom and WE on the left](assets/20260830161706.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

#### (7) Memory
**Readable memory structure with a 1-bit address**\
There are only two addresses, 0 and 1, and each address stores 3 bits

![Memory with a 1-bit address and 3 bits per address: Addr\[0\] selects a row, and AND and OR gates output D\[2\], D\[1\], D\[0\]](assets/20260830165648.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

The output is connected to the Q output of the latches, which implements reading.

**Writable memory structure with a 1-bit address**\
The input is connected to the D input of the latches, which implements writing, and the WE end is connected at the same time to control writing.

![The write part of a memory with a 1-bit address: Addr\[0\] and WE select a row of latches, and Di\[2:0\] connects to the input of each latch](assets/20260830165246.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

**Memory structure with a 1-bit address**\
Combines the two structures above

![The complete structure of a memory with a 1-bit address: the read and write circuits together](assets/20260830165907.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

**Memory structure with a 2-bit address**\
There are 4 addresses in total

![Memory with a 2-bit address: the decoder on the left selects one of 4 rows of 3 bits, and the OR gates at the bottom output D\[2\], D\[1\], D\[0\]](assets/20260830165834.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

Because a gated D latch can only store 1 bit, the output end can use a simple MUX structure to choose which one outputs. If the stored data is 4 bits, 8 bits or larger, every path needs its own switch, and these switches are then all connected to the output end.

**Note:** In reality these diagrams are all somewhat inaccurate. For example, the output $D[2]$ cannot possibly be connected to this many inputs at once and then select an output. When I built the circuit myself, I put two switches around each register, one before and one after, and all the switches were connected to the decoder, which is the left part of this diagram. In other words, the circuit at the output end has actually been left out entirely.
### 3. Sequential logic circuits
#### (1) State
**eg. Opening a safe**\
Suppose a safe is set to turn left to 10 -> turn right to 6 -> turn left to 11. This is sequential logic, and it has four states:\
A: initial state\
B: initial -> turned left to 10\
C: initial -> turned left to 10 -> turned right to 6\
D: initial -> turned left to 10 -> turned right to 6 -> turned left to 11

**Intuitive explanation**\
Code runs in order from top to bottom, which means its steps have sequential logic: only when this if fails does it go on to check the next else if. Circuits do not work this way. All the checks happen at the same time, so the concept of state has to be introduced
#### (2) Asynchronous and Synchronous machines
**Difference**\
A synchronous machine is controlled by a clock. In each clock cycle it can only do what is specified, so there is a state for every cycle.

An asynchronous machine is controlled by progress, with no restrictions.

**Intuitive explanation**\
Summer homework covers three subjects: Chinese, maths and English. A synchronous machine is controlled by the clock and only lets you do one subject a day, so finishing takes three days. An asynchronous machine says that once Chinese is done you can do maths, and once maths is done you can do English, so all the homework can be finished within one day.

**Why are asynchronous machines bad?**\
A whole processor is a huge structure. If nobody follows orders and everyone does their own thing, operations fall into chaos, so the clock is very important.
#### (3) Clock
The choice of clock is related to the maximum combinational circuit delay\
Synchronous circuits are implemented through the clock, which also brings delay

**Why are synchronous machines good?**\
The design is simple: you only need to focus on the state in each clock cycle and do not need to consider complicated situations
### 4. Finite State Machine
#### (1) Components
States, number of inputs, number of outputs, definition of the transitions between states, definition of the outputs
#### (2) State machine with latches

![Gated D latch with write enable connected to CLK, input D and output Q](assets/20260830180025.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

A latch is **level-sensitive**, unlike a flip-flop, which samples only at one particular moment.

So it has a fatal **flaw:** the output changes along with the input

![Timing diagram of CLK, Register Input and Register Output: the output follows the input while the clock is 1](assets/20260830180250.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

Here we assume that writing happens when the clock is 1, that is, the write switch is open for writing.

By our expectation, the output would copy the input completely, only shifted later as a whole because of the delay. It is easy to see that the flaw of the latch makes the output differ from the input: the second half of the output changes because the input changed, so the input is not copied completely.

### 5. D flip-flop
Connects two gated D latches together, which fixes the flaw of the latch

![D flip-flop: two gated D latches in series; the enable of the first connects to inverted CLK, the enable of the second directly to CLK](assets/20260830180919.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

When the clock input is 0, the first D latch performs the write and saves the result into the second D latch.\
When the clock input is 1, the second D latch is activated and performs the output.

**Why does this structure fix the flaw of a single latch?**\
The second latch only receives the value of the first latch after the first latch has closed and the data is stable. The output is always determined only by the second D latch; it is a relay station and does not change when the first D latch changes.

**4-bit register built from D flip-flops**

![4-bit D flip-flop register: four dashed boxes each contain two latch stages; the first stages share the inverted Clock and the second stages share Clock](assets/20260830182647.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

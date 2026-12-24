## Lesson 1: CPU-GPU-FPGA-ASIC
### I. System architecture:
CPU → GPU → FPGA → ASIC
#### CPU:
Sacrifices performance for generality
#### ASIC:
Sacrifices generality for performance

### II. How logic gates are built
#### 1. NAND gate
Made of two PMOS transistors in parallel and two NMOS transistors in series

![CMOS NAND gate circuit: P1 and P2 in parallel to 3 V, N1 and N2 in series to 0 V; A controls P1 and N1, B controls P2 and N2](assets/nand-gate.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

#### 2. NOT gate
A PMOS and an NMOS transistor in series

![CMOS NOT gate circuit: the PMOS connects to 3 V, the NMOS to 0 V, both gates connect to input A, and output Y is taken from the midpoint](assets/not-gate.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

## Lesson 2

### I. SOP expressions
Written as a sum of products\
$F$ is the $OR(+)$ of all input terms whose output is $1$.
$$
F=\bar{A}BC + A\bar{B}\bar{C} + A\bar{B}C +AB\bar{C} + ABC
$$

Where:\
 $+$ means $OR$\
$\cdot$ means $AND$
### II. De Morgan's laws

$$
\overline{X+Y+Z}\ =\ \bar{X}\cdot\bar{Y}\cdot\bar{Z}
$$

$$
\overline{X\cdot Y\cdot Z}\ =\ \bar{X}+\bar{Y}+\bar{Z}
$$

### III. Standard shorthand for SOP

$$
F\ =\ \sum m(3,4,5,6,7)
$$

Written with a lowercase m. Here $3$ means that the value of $ABC$ is $011$, and so on for the rest
### IV. Simplest form
Take
$$
F=\bar{A}BC + A\bar{B}\bar{C} + A\bar{B}C +AB\bar{C} + ABC
$$

and simplify it:

$$
F = A+BC
$$

### V. POS expressions
$$
F = (A+B+C)(A+B+\bar{C})(A+\bar{B}+C)
$$

The opposite of SOP: written as a product of sums\
$F$ is the $AND(\cdot)$ of all input terms whose output is $0$.
### VI. Standard shorthand for POS
$$
F\ =\ \prod M(0,1,2)
$$

Written with an uppercase M. Here $1$ means that the value of $ABC$ is $001$, and so on for the rest
### VII. Common logic gates

![Symbols and truth tables of eight logic gates: Buffer, AND, OR, XOR, Inverter, NAND, NOR, XNOR](assets/logic-gate.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

### VIII. Combinational blocks
#### 1. 2-to-4 Decoder
**Truth table**

![Truth table of a 2-to-4 decoder: when A1A0 is 00, 01, 10 or 11, only Y0, Y1, Y2 or Y3 respectively is 1](assets/20260828152716.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

**Structure**

![Gate-level circuit of a 2-to-4 decoder: four AND gates output 1 when A and B are 00, 01, 10 and 11 respectively](assets/20260828152900.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

**Uses**\
-> Represents a memory address\
-> Used as an opcode
#### 2. 2-to-1 Multiplexer (MUX)
**Truth table**

![Truth table of a 2-to-1 multiplexer: Y equals D0 when S is 0, and D1 when S is 1](assets/20260828153259.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

**Structure**

![Gate-level circuit of a 2-to-1 multiplexer: A with inverted S, and B with S, enter AND gates; their outputs a and b go through an OR gate to give C](assets/20260828153450.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

**Use**\
Selects one of the inputs and outputs it
#### 3. 4-to-1 multiplexer
**Structure**\
It has two select lines, $S_0$ and $S_1$

The logic on the left is built from 3 2-to-1 multiplexers; the actual circuit on the right has only 4 three-input AND gates and 1 OR gate

In essence, both are deciding when it is 0 (00), 1 (01), 2 (10) or 3 (11)

![Two structures of a 4-to-1 multiplexer: on the left, three 2-to-1 multiplexers in two levels; on the right, four three-input AND gates, one OR gate and two inverters](assets/mux-4to1.svg " | Redrawn after Harris & Harris, Digital Design and Computer Architecture")

#### 4. 4-bit Full Adder
**Structure**\
A Full Adder operation is done on every bit, and each step takes the carry as an input

![Four full adders cascaded from right to left; the rightmost carry input is 0, carries c1 to c4 pass to the left, and each stage outputs one sum bit](assets/20260828155531.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

#### 5. Programmable Logic Array (PLA)
Made of many AND gates and OR gates; you program which lines are enabled

![PLA structure: an AND gate array connects through Connections to OR gates; below is the full adder truth table, and on the right a full adder built with a PLA](assets/20260828160751.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

When you design a circuit yourself, you use many AND gates and OR gates. A PLA uses even more AND gates, OR gates and NOT gates to represent every possible piece of logic once, and then you program which gates are enabled and which are not

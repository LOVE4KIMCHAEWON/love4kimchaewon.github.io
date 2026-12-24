## I. Finite State Machine
### 1. Black box

![Block diagram of a traffic light controller: inputs TA and TB on the left, CLK at the top, Reset at the bottom, outputs LA and LB on the right](assets/20260902191523.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Reset puts the whole device into its initial state
### 2. Moore FSM
A circular flow

![On the left, a sketch of a crossroads marking the sensors TA and TB and the lights LA and LB of the two roads; on the right, a state transition diagram with four states S0 to S3](assets/20260902192025.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

There is absolutely no need to understand this diagram thoroughly, because the concept of a finite state machine is very abstract and boring
### 3. Moore machine vs Mealy machine

![Snail state machines that recognize 1101: the Moore FSM at the top has five states S0 to S4, the Mealy FSM at the bottom has four states S0 to S3](assets/20260902212727.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Suppose the snail outputs 1 when it has read 1101.

A Moore machine lists all the states step by step, but has a large number of states.\
A Mealy machine reduces the number of states and uses the output to determine the new input, which achieves the optimization.

But trade-offs are still very important.
## II. Encoding finite state machines
### 1. Fully (binary) encoded
#### (1) Number of bits
n states need $log_2(n)$ bits

**For example:**\
4 states → 2 bits\
5–8 states → 3 bits\
9–16 states → 4 bits
#### (2) Characteristics
Encodes all states with as few flip-flops (that is, bits) as possible, so it saves register resources.

**Disadvantage:**\
As the number of states grows, determining the current state and computing the next-state logic / output logic need more complex combinational logic.

It is a trade-off between the number of flip-flops and the number of states
### 2. 1-Hot encoding
#### (1) Number of bits
If there are n states, use n bits
#### (2) Characteristics
Only one bit is 1 and all the rest are 0, which greatly increases the number of flip-flops

**For example:**\
0001 is case 1\
0010 is case 2\
0100 is case 3\
1000 is case 4
### 3. Output encoding
#### (1) Characteristics
Each bit usually corresponds to an independent output signal. A bit of `1` means the corresponding output is active, and a bit of `0` means the corresponding output is inactive.

**Example:**

001 is the red light\
010 is the yellow light\
100 is the green light

Then 011 means the red and yellow lights are both on, and 110 means the yellow and green lights are on

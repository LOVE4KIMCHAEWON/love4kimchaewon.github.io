## I. Delay
### 1. Determining factors
Determined by design method, temperature and voltage

![Appearance, pinout and propagation delay table of the 74HC00 chip; the delay varies with voltage and temperature](assets/20260912203100.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

### 2. Maximum delay and minimum delay (propagation delay)

![A circuit of three gates, AND, OR and AND: the blue critical path from A and B through three gates, and the grey shortest path from D through only the last AND gate](assets/20260912202911.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

How to calculate the delay:

![Critical Path: t\_pd = 2 t\_pd\_AND + t\_pd\_OR; Shortest Path: t\_cd = t\_cd\_AND](assets/20260912202953.png " | Source: ETH Zürich DDCA lecture slides (SAFARI Research Group)")

### 3. Glitches

![Glitch circuit: input B changes from 1 to 0; the red slow path goes through three gates (an inverter, an AND gate and an OR gate), the blue fast path through two gates (an AND gate and an OR gate), and the output is 1, 0, 1 in turn](assets/20260912204010.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Because the blue line is shorter than the red line and has a lower delay, when the blue line's input has become 0 the red line's input is still 1, so there is a moment in between when the output is 0

**One solution:**

![The circuit and Karnaugh map after adding the green AND gate (NOT A and C): Y stays 1 when B changes from 1 to 0](assets/20260912204240.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Adding an extra AND gate and changing the output to a 3-input OR gate avoids the glitch. But this is not the simplest circuit, so it takes up more chip area, increases power consumption and so on.

**Do glitches always have to be fixed?**\
Not necessarily. If you only care about the long-term steady-state output, brief glitches can be ignored

## II. Sequential Circuit Timing
### 1. Clock Edge

![The time window on both sides of the rising edge of CLK: D stays stable during t_setup before the edge and t_hold after it; together they make t_a](assets/20260920175704.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Because a real flip-flop cannot finish changing in an instant, the input must stay stable before and after the clock edge. The stability requirement before the edge is $t_{setup}$, and the one after the edge is called $t_{hold}$; you can think of them as the wind-up and recovery of casting a skill in a game. It is not hard to see that the total stable window is $t_a = t_{setup} + t_{hold}$. Suppose $t_{setup} = 2ns\ , \ t_{hold} = 1ns$ and CLK has a rising edge at $10ns$; then we only need to keep the input stable over the interval $8ns \sim 11ns$.
### 2. Designing the period of combinational logic circuits

![The upper half is a path made of R1, combinational logic and R2; the lower half is a timing diagram: after the clock edge Q1 changes first, then D2 changes, and it is stable before the next clock edge](assets/20260920182120.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

This shows a transfer from R1 to R2, which brings in the delay of the combinational logic circuit:
- **Arrives too early**: the new value comes before R2's hold has ended → **hold violation**
- **Arrives in the middle**: hold has ended, and it can be stable before the next setup → **normal**
- **Arrives too late**: it is still not stable within the next setup → **setup violation**
## III. Timing design requirements
### 1. Period requirement

![The timing diagram divides one period Tc into t_pcq, t_pd and t_setup; a red box marks the final t_setup](assets/20260920182451.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

From the above, it is not hard to see that the design of the period $T_c$ should satisfy
$$
T_c > t_{pcq} + t_{pd} + t_{setup}
$$

 Where:
$$
t_{pd}
$$

is the delay period of the combinational circuit;
$$
t_{pcq}
$$

is the **maximum clock-to-Q propagation delay** of register R1, contamination delay from clock to Q;

Its opposite is
$$
t_{ccq}
$$

the **minimum clock-to-Q delay**, propagation delay from clock to Q

**Implementation / solution** for meeting the timing design requirement: increase the clock period / lower the clock frequency, but this reduces circuit performance

We already know that $T_c$ is related to $t_{pcq} \ , \ t_{pd} \ , \ t_{setup}$. Within this whole time, only $t_{pd}$ is useful time, and the other two are not, so we call them sequencing overhead. It is time wasted in every cycle because of the requirements of the sequential elements; every cycle has to wait this long for the flip-flops to work properly
### 2. Summary of delay types
#### (1) $t_{pcq}$: the **maximum clock-to-Q propagation delay** of R1. After the clock edge arrives, the latest time by which Q has settled to its new value.
#### (2) $t_{ccq}$: the **minimum clock-to-Q delay** of R1. After the clock edge arrives, the earliest time at which Q starts to change.

#### (3) $t_{pd}$: the **maximum propagation delay** of the combinational logic; look at the slowest case.
#### (4) $t_{cd}$: the **minimum contamination delay** of the combinational logic; look at the fastest case.
#### (5) $t_{setup}$: how long R2 requires the input to be stable **before** the sampling edge.
#### (6) $t_{hold}$: how long R2 requires the input to stay stable **after** the sampling edge.
### 3. $t_{pd}$ requirement

![A circuit of three gates: the blue Critical Path from A and B through n1 and n2 to Y, and the grey Short Path from D to Y](assets/20260920184303.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

Taking a figure that appeared above, $t_{pd}$ is the longest delay in the combinational circuit
- It determines the maximum operating frequency and the minimum clock period
- If it is too long, the circuit runs too slowly
- If it is too short, the share of useless time grows, there is less useful time within the period, and time is used less efficiently
### 4. $t_{setup}$ requirement
From the formula
$$
T_c > t_{pcq} + t_{pd} + t_{setup}
$$

you can see that increasing the clock period avoids a setup violation
### 5. $t_{hold}$ requirement

![The timing diagram marks t_ccq and t_cd after the clock edge; their sum is greater than t_hold measured from the same clock edge](assets/20260920190123.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

How soon at the earliest does the new value of R1 reach R2? You can see that it is related to $t_{ccq}$ and $t_{cd}$, so $t_{hold}$ must satisfy the following requirement:
$$
t_{hold} > t{ccq} \ + \ t{cd}
$$

There is no way to change $t_{hold}$ directly here; it can only be done by changing the circuit structure.
### 6. Summary

![Table of the meanings of t\_ccq / t\_pcq, t\_cd / t\_pd, t\_setup, t\_hold and T\_c, and two timing diagrams of the path from R1 to R2](assets/20260920190808.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

### 7. Example of timing analysis

![Circuit and parameters of the timing analysis example: t\_ccq = 30 ps, t\_pcq = 50 ps, t\_setup = 60 ps, t\_hold = 70 ps, and t\_pd = 35 ps, t\_cd = 25 ps per gate](assets/20260920191008.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

#### (1)
The maximum delay of each gate is 35ps and the longest path is three gates, so
$$
t_{pd} = 3 \times 35 = 105 ps
$$

#### (2)
The shortest path is one gate and the minimum delay of each gate is 25ps, so
$$
t_{cd} = 25ps
$$

#### (3)
The clock period must satisfy
$$
T_c > 50 \ + \ 105 \ + \ 60 = 215ps
$$

The maximum frequency is
$$
f_{max} = \frac1T_c =4.65 GHz
$$

#### (4)
$$
t_{ccq} \ + \ t_{cd} = 30 \ + \ 25 = 55ps
$$

does not satisfy
$$
55ps > t_{hold} = 70ps
$$

So there is a hold violation here, but it can be fixed by changing the logic circuit. The method used here is adding buffers:

![The example circuit after the fix: the outputs of C and D each go through a blue buffer before entering the OR gate and the NOR gate; the rest is unchanged](assets/20260920191927.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

The new $t_{cd}$ becomes 50ps and nothing else changes at all, so the hold violation is solved very simply
## IV. Clock Skew
### 1. Rebuilding Setup Time

![Setup timing diagram with clock skew: T\_c > t\_pcq + t\_pd + t\_setup + t\_skew](assets/20260920193559.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

The clock does not reach every register at the same time; there is a certain time offset. So for the second register, the Setup Time that is actually in effect is:
$$
t_{setup,effective} = t_{setup} + t_{skew}
$$

### 2. Rebuilding Hold Time

![Hold timing diagram with clock skew: t\_cd + t\_ccq > t\_hold + t\_skew](assets/20260920194018.png " | Source: Harris & Harris, Digital Design and Computer Architecture, via the ETH DDCA slides")

In the same way as above, for the first register, the Hold Time that is actually in effect is:
$$
t_{hold,effective} = t_{hold} + t_{skew}
$$

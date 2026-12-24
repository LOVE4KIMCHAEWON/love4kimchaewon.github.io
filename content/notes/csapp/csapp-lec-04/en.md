## Floating point
## I. Representing precision
### 1. Mathematical form
$$
v=(-1)^SM2^E
$$

### 2. Encoding form
s - exp - frac\
sign bit - exponent bits - fraction bits
### 3. IEEE standard
#### ·Single precision, 32bits
1-bit sign bit\
8-bits exp field\
23-bits frac field
#### ·Double precision, 64bits
1-bit sign bit\
11-bits exp field\
52-bits frac field
### 4. Intel standard
#### ·80bits
1-bit sign bit\
15-bits exp field\
63 or 64-bits frac field
### 5. Normalized Value
#### (1) Exponent
##### ·$E = Exp - Bias$
##### ·$Exp$: the unsigned form of the exponent
##### ·$Bias = 2^{k-1}-1$ ($k$ is the number of bits of the exponent)
$$
\begin{cases}
\text{single precision: } Bias = 127\ (Exp = 1...254,\ E = -126...127)\\
\text{double precision: } Bias = 1023\ (Exp = 1...2046,\ E = -1022...1023)
\end{cases}
$$

##### ·Why use a bias?
###### The designers of IEEE-754 said:
We deliberately did not store the exponent in two's complement and used a bias instead, so that the whole 32 bits can be compared directly as an unsigned number.
###### So the design goal of floating point numbers is:
Comparing two floating point numbers should be as fast as possible, and the fastest way is to compare the whole 32 bits directly as one unsigned integer, done in a single instruction.
###### This raises a problem
If the exponent is represented as a signed number, comparing it directly as unsigned goes wrong
###### Example:
Suppose no bias is used and the exponent is stored directly in two's complement. Compare these two numbers
$$
\begin{align*}
2^3 &= 0\ 00000011\ ... \quad \text{exponent stores 3} \\
2^{-1} &= 0\ 11111111\ ... \quad \text{exponent stores -1}
\end{align*}
$$

Now compare these two 32-bit unsigned numbers directly:
$$
\begin{align*}
0\ 00000011 ...\\
0\ 11111111 ...
\end{align*}
$$

The second is larger! But in fact $2^3 = 8$ is much larger than $2^{-1} = 0.5$, so the result is reversed\
After adding the bias of 127:
$$
\begin{align*}
2^3  \rightarrow \text{exponent stores } 3+127=130  = 0\ 10000010 ...\\
2^{-1} \rightarrow \text{exponent stores } -1+127=126 = 0\ 01111110 ...
\end{align*}
$$

Now the first is larger, and the result is correct
#### (2) Significand
##### Binary scientific notation

When any binary number is written in scientific notation, the point is moved to just after the first 1. In other words, the digit in front of the point **is always 1**
$$
M = 1.xxxx_2
$$

Example
$$
\begin{align*}
1101.01  \rightarrow 1.10101 × 2^3 \\
0.00101  \rightarrow 1.01    × 2^{-3} \\
0.1      \rightarrow 1.0     × 2^{-1} \\
\end{align*}
$$

Since this 1 is always there, it is simply left out and not stored, and that bit is used for a little more mantissa precision. This is why M only stores the part **after** the point, with a 1 in front by default

This omitted 1 is called the **implicit leading 1**\
The remaining stored bits are the **significand**, which is $frac$
$$
\begin{align*}
\text{the minimum of } M \text{ is at}\ frac =000...0\ (M=1.0) \\
\text{the maximum of } M \text{ is at}\  frac = 111...1\ (M=2.0-\varepsilon)
\end{align*}
$$

### 6. Denormalized Value
Used to represent **fractions very close to 0**, which normalized numbers cannot represent\
Representation:\
->Exp = 0\
->$E = 1-Bias$

Shortcomings of normalized numbers:\
->There is an implicit 1 before the point by default\
->So the smallest normalized number is about $1.000...× 2^{-126}$

When Exp = 0, the smallest number is reached\
->The implicit bit changes from 1 to **0**, that is $0.xxx × 2^{-126}$
### 7. Special values
Exp = 255, M = 000...0  → infinity (±∞)\
Exp = 255, M ≠ 000...0  → NaN (Not a Number)\
Exp = 0,   M = 000...0  → zero (because normalized numbers are signed, it is ±0)\
Exp = 0,   M ≠ 000...0  → denormalized number (the very small fractions mentioned above)
### ps. The difference between the kinds of numbers in one figure

![Distribution of floating point numbers on the number line: −0 and +0 in the middle, then denormalized numbers, normalized numbers and positive and negative infinity towards both sides, with NaN drawn outside the number line](assets/20260528180350.png " | Source: CMU 15-213 lecture slides (Bryant & O’Hallaron)")

## II. Arithmetic
### 1. Rounding
Round up, round down, round toward zero, round to even (default)
#### (1) Round to even
->Normally, round to nearest\
->At the halfway point, for example $2.5$, round to even, giving $2.0$\
->Definition of round to even: the last digit is even
#### (2) Round to even in binary
Definition of round to even in binary: the last bit is 0

Suppose you have an n-bit fraction. The spacing between two adjacent representable values is $2^{-n}$, and the midpoint is half the spacing, $2^{-n-1}$.

Written in binary, $2^{-n-1}$ is:

```text
0.000...01  (n+1 bits after the point: the first n bits are 0 and the last bit is 1)
```

In other words, the fraction part is exactly `0.000...1` followed by all 0s, that is, **a 1 after the least significant bit, followed by all 0s**.

A concrete example with a 3-bit fraction:

```text
spacing between adjacent values = 2^(-3) = 0.001
midpoint                        = 2^(-4) = 0.0001 = 0.000 1000...
```

Here, "exactly in the middle" means that the lowest bit of the fraction part is followed by `1000...`, that is, a 1 followed by all 0s.

So to decide in binary whether a value is in the middle, just check: **the first truncated bit is 1, and everything after it is 0**.
### 2. FP Multiplication
The result of $(-1)^{S_1}M_12^{E_1} \times (-1)^{S_2}M_22^{E_2}$ is $(-1)^sM2^E$\
Where:\
$S = {S_1}$ ^ ${S_2}$ (XOR)\
$M = M_1 \times M_2$\
$E = E_1 + E_2$
### 3. FP Addition
**Steps of floating point addition:**

For example, $1.010 × 2^3 + 1.001 × 2^1$:

**Step 1: align the exponents (the smaller moves to the larger)**

$$
\begin{gather*}
1.010 × 2^3 \\
0.01001 × 2^3 &\text{shift the second number right by 2 bits; its exponent goes from 1 to 3}
\end{gather*}
$$

**Step 2: add the mantissas**

```text
  1.010 00
+ 0.010 01
-----------
  1.100 01
```

**Step 3: normalize the result**

The result is already in the form 1.xxx, so no adjustment is needed\
Final: $1.10001 × 2^3$

**Step 4: round**

If the mantissa has more than 23 bits, cut it off with round to even

**The most important conclusion:**

Floating point addition **is not associative**:

$$
\begin{gather*}
(1e20 + -1e20) + 1  = 0 + 1 = 1 \\
1e20 + (-1e20 + 1)  = 1e20 + 1e20 ≈ 1e20  \text{ (the 1 is blown away)}
\end{gather*}
$$

Because the smaller number loses precision when the exponents are aligned, a different order loses something different, and the results are not the same.

**Likewise, multiplication is not associative**
### 3. Converting between types of numbers
We know that `int` has 32 bits, `float` has 23 significant bits (the mantissa) and `double` has 52 significant bits\
Because of precision and range,\
->`int`->`float` loses information\
->`double`->`int` loses information\
->`double`->`float` loses information\
->The remaining conversions lose nothing
### 4. Some exercises
$$
\begin{align*}
&f == -(-f) \\
&2/3 == 2/3.0 \\
&d < 0.0 \Rightarrow (d \times 2) < 0.0 \\
&d > f \Rightarrow -f > -d \\
&d \times d >= 0.0 \\
&(d+f)-d == f
\end{align*}
$$

Answers one by one:

**1. $f == -(-f)$: true** Negating twice returns to the original value, and flipping a floating point number's sign bit twice changes nothing. $NaN$ is an exception, but $NaN==NaN$ is false anyway, so it is true.

**2. $2/3 == 2/3.0$: false** $2/3$ is integer division, with the result 0. $2/3.0$ is floating point division, with the result $0.666...$. The two are not equal.

**3. $d < 0.0 ⟹ d*2 < 0.0$: true** A negative number times a positive number is still negative.

**4. $d > f ⟹ -f > -d$: true** Negating both sides flips the direction of the inequality: $d > f$ becomes $-d < -f$, that is $-f > -d$, so it is true.

**5. $d * d >= 0.0$: true** The square of any number is non-negative, and the same goes for floating point numbers, except $NaN$: $NaN>=0.0$ is false and $NaN*NaN$ is still $NaN$, so $NaN$ does not satisfy it. But the question asks about the general case, so it is **true**.

**6. $(d+f)-d == f$: false** Floating point addition is not associative. In $d+f$, f may be swallowed by the loss of precision, and subtracting $d$ does not necessarily restore $f$. For example, if $d$ is extremely large and $f$ is very small, $d+f == d$, and then $d-d == 0 ≠ f$.

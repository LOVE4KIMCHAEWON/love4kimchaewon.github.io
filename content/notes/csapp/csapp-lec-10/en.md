## Program Optimization
## Simple optimization methods
### 1. Code Move
#### First compute the value that needs to be computed, then keep using that value afterwards
eg. Find the address offset of [i,j], with n elements per row
```text
for (int k = 0; k < j; k++) {
	address = i * n + j;
}
```
There is a problem here: `i * n` is a constant inside the loop, and doing the multiplication every time around causes unnecessary computation, so move it outside the loop
```text
int in = i * n;
for (int k = 0; k < j; k++) {
	address = in + j;
}
```
### 2. Reduction in Strength
#### Simplify a higher-level computation into a more elementary one
eg. Replace one level of multiplication in the loop with addition
```text
for (int i = 0; i < n; i++) {
	for (int j = 0; j < n; j++) {
		address[i][j] = n * i + j;
	}
}
```
After the first simple code move, it becomes this
```text
for (int i = 0; i < n; i++) {
	int in = i * n
	for (int j = 0; j < n; j++) {
		address[i][j] = in + j;
	}
}
```
But there is still room for optimization, because the outermost loop is still doing multiplication over and over
```text
for (int i = 0; i < n; i++) {
	int ni = 0
	for (int j = 0; j < n; j++) {
		address[i][j] = ni + j;
		ni += n;
	}
}
```
Now there is no more multiplication in the loops; everything has been reduced to the simplest addition
### 3. Share Common SubExpressions
#### If several expressions use the same subexpression, extract that subexpression
eg. A simple convolution operation: find the sum of the four pixels above, below, left and right of a pixel
```text
up = val[(i - 1) * n + j];
down = val[(i + 1) * n + j];
left = val[i * n + (j - 1)];
right = val[i * n + (j + 1)];
sum = up + down + left + right;
```
It is easy to see that `i * n + j` is computed repeatedly when finding the four different values, so extract it
```text
long inj = i * n + j;
up = val[inj - n];
down = val[inj + n];
left = val[inj - 1];
right = val[inj + 1];
```
## Obstacles to optimization
### 1. Memory Aliasing
eg. Suppose there is a two-dimensional array a, and we want the sum of each row written into a one-dimensional array b
```text
for (int i = 0; i < n i ++) {
	b[i] = 0;
	for (int j = 0; j < n; j++) {
		b[i] += a[i * n + j]
	}
}
```
At the assembly level, the line `b[i] += a[i * n + j]` accesses `b[i]` once for every `a[m]` it passes. Repeatedly accessing `b[i]` from the register limits the program's performance because of memory reads and writes. In other words, every row accesses `b[i]` `n` times. To optimize this code so that each row accesses `b[i]` only once, we can use a temporary variable `value` to store the result
```text
for (int i = 0; i < n; i++) {
	int value = 0;
	for (int j = 0; j < n; j++) {
		value += a[i * n + j];
	}
	b[i] = value;
}
```
## Optimization in hardware
### 1. Pipelining (parallelism)
Turns one whole operation on a single piece of hardware into a pipeline with several steps\
This does not mean opening many identical pipelines to improve efficiency

eg. Compute $(a\times b)\times(a \times c)$, assuming the multiplication pipeline needs three steps in total

![Timetable of a three-stage multiplication pipeline: a\*b and a\*c enter Stage 1 in cycles 1 and 2, and p1\*p2 enters in cycle 5](assets/20260710161732.png " | Source: CMU 15-213 lecture slides (Bryant & O’Hallaron)")

It is easy to see that cycles two to four clearly behave like a pipeline: when $a\times b$ reaches Stage 2, $a \times c$ enters Stage 1. In the traditional view a multiplier can only do one operation at a time, and $a \times c$ cannot be computed until $a \times b$ is done. But by splitting the whole multiplier into many small steps, we can compute in parallel. Of course, implementing a pipeline involves a very important concept: **registers**, which hold the result at the end of every Stage

#### Why are pipelines useful?
Again take the example in which one multiplication needs 3 cycles.\
Without a pipeline, two multiplications need 6 cycles to complete. Split into three stages, only 4 cycles in total are needed for two multiplications; in the figure above, the two most basic multiplications are already done at Time 4.
### 2. Loop unrolling
eg. Compute $x \times d[0] \times d[1] \times d[2] ... \times d[n]$

Normally we would first compute $x \times d[0]$, then use this result, the new $x$, to compute $x \times d[1]$, and so on. But there is a big problem here: this is a serial computation that must go one step after another, so the multiplier can only run one computation at a time. The next computation cannot start until the previous result is out, because it needs the new $x$

Here we can unroll the loop: while iterating over `n`, also multiply in $d[n + 1]$, and use `n += 2` at the end to move forward two numbers in each iteration

The computation now becomes:
$$
x \times (d[0] \times d[1]) \times (d[2] \times d[3])...\times (d[n - 1] \times d[n])
$$

First put $d[0] \times d[1]$ into the multiplier, and when it has finished, compute $x \times (d[0] \times d[1])$. Here comes the key point: $x$ is still being computed in the multiplier and there is no result yet, but we go straight into the next iteration and put $d[2] \times d[3]$ into the multiplier, and so on. This achieves parallel computation

If one multiplication has 100 steps or even more, it may be that $x \times (d[0] \times d[1])$ has no result yet while $d[n - 1] \times d[n]$ has already entered the computation queue in the multiplier. This also shows what a **pipeline** does
### 3. Parallel computation with multiple arithmetic units
Take the example $x \times d[0] \times d[1] \times d[2] ... \times d[n]$ again, but use one multiplier for the odd-numbered terms and another multiplier for the even-numbered terms, and multiply them together at the end. The effect only shows up well for **integer addition**, though
### 4. The AVX2 instruction set
16 YMM registers (%ymm), 32 Bytes each

Equivalent to:\
32 1 Byte integers\
16 16 bit integers\
8 32 bit integers\
8 single-precision (32 bit) floating point numbers\
4 double-precision (64 bit) floating point numbers

Using several registers at the same time for several operations can improve efficiency by 400% for double-precision multiplication
### 5. Branch prediction
A loop in assembly code is implemented with a jump back to the beginning of the loop.

eg.
```text
cmp eax,100
jne loop
```
The CPU knows that there is a jump step below, but the result of `cmp eax,100` has not been computed yet. Because the CPU runs in parallel, it guesses whether to continue downwards or to jump straight back to the beginning of the loop. If there really is a loop, continuing downwards is wrong, and the CPU jumps back to several cycles earlier.

The CPU has a **Reorder Buffer (ROB)**. For a given register, there may be several hundred **Register Renaming** copies in it. These are virtual copies of the register, used to resolve register conflicts in out-of-order execution. Results computed during branch prediction are saved in these copies; in the end, the results of the wrong branch are deleted and the correct results are updated into the registers

## Cache Memory
## I. General cache structure
### 1. Design

![Organization of a cache: S sets with E lines each; an enlarged line consists of the valid bit v, the tag and data bytes numbered 0 to B−1](assets/cache-organization.svg " | Redrawn after the CMU 15-213 lecture slides, Bryant & O’Hallaron")

It is divided into rows and columns like a matrix and made of many blocks. Each block consists of three parts: valid, tag and offset. The size of each block is B, so the total size of the Cache is $S \times E \times \ B$
### 2. Reading from the cache
#### eg. Direct-mapped cache

![Direct-Mapped Cache Simulation: reads 0, 1, 7, 8, 0 in turn; the first four are miss, hit, miss, miss](assets/38aeea30-0522-4877-9bd4-efc46c235f08.png " | Source: CMU 15-213 lecture slides (Bryant & O’Hallaron)")

###### (1) Overall structure
**Cache structure**: here we use 4bit binary to **represent** integers. The clever thing about this example is that we can treat this binary number as an address. According to the example, the size of each Block is 2 Bytes, and since each integer is 4 bits, that is 1Byte, each Block holds two integers. Here we put two adjacent integers into one Block.\
**Address structure**: the 4 bit of the address are four positions, made up of the tag in the first bit, the set in the second and third bits, and the offset in the fourth bit
##### (2) Reading in the order 0-1-7-8-0
① Reading 0: the whole Cache is empty, so it misses. Put it into set 0 (because the second bit is 0). The valid of set 0 now becomes 1, because there is data in it, and the Tag becomes 0 (because the first bit is 0). Since one Block contains two addresses at once, we have actually put both integers 0 and 1 into set 0

② Reading 1: set 0 has a Block that contains 1, so this is a hit. But here the **rule for verifying a Cache hit needs to be clarified**. It is not as simple as having 1 in there; both valid and Tag have to be compared. If `valid = 1` (meaning this place is valid and holds data) and `Tag = 0` matches the 0 in [0001], then it is a hit. We only need to read `offset = 1` in this Block, that is, the value of the second Byte, which is the 1 we want

③ Reading 7: set 3 is empty, so it misses. Put in the Block that contains 7, which puts in both 6 and 7

④ Reading 8: set 0 only has 0 and 1 and no 8, so it misses. Replace set 0 with the Block that contains 8 and 9

⑤ Reading 0 again: set 0 was replaced in the previous step, so it still misses. This is the **conflict miss** mentioned before

#### eg. Two-way set associative cache

![2-Way Set Associative Cache Simulation: Set 0 holds both M\[0-1\] and M\[8-9\], and Set 1 holds M\[6-7\]](assets/20260729075127.png " | Source: CMU 15-213 lecture slides (Bryant & O’Hallaron)")

It is easy to observe that the fourth step of the previous example no longer causes a replacement; both are put into set 0, because here E = 2 and one set can hold two Blocks at once
### 3. Searching the cache
Not taught here; it has to do with hardware algorithms
### 4. Writing to the cache
| Combination                                | Behaviour                             |
| --------------------------------- | ------------------------------ |
| Write-through + No-write-allocate | On a hit, write both Cache and memory; on a miss, write memory directly |
| Write-back + Write-allocate       | On a miss, load into the Cache first; after modification, write back on replacement      |

**through/back decides when main memory is written; allocate/no-allocate decides whether a write miss is loaded into the Cache**\
A problem that is likely to appear: on multi-core systems, very fast caches such as L1 and L2 are not shared, so if changes are made only inside the Cache and not returned to memory, data conflicts will occur.
## II. Characteristics of caches
### 1. Evaluating performance
##### Miss Rate
##### Hit Time
A search by algorithm is needed; on Intel processors, L1 needs 4 cycles and L2 needs 10 cycles
##### Miss Penalty
If a whole hit time is spent and it still misses, the data has to be read from memory in the end, which takes hundreds of cycles. This extra time is the miss penalty, and the **total time** actually spent is **hit time + miss penalty**
##### eg. A 97% hit rate actually takes 2 times as long as a 99% hit rate
Assume the miss penalty is 100 cycles and the hit time is 1 cycle. Taking misses into account, a 97% hit rate takes $1~cycle + 0.03 \times 100~cycles = 4~cycles$, and a 99% hit rate takes $1~cycle + 0.01 \times 100~cycles = 2~cycles$

### 2. Expected value: why can the **hit rate be put directly into the cycle calculation?**
#### It is most intuitive to look at 100 accesses

Assume 100 accesses in total, with a hit rate of 97%.

Then on average:

- 97 hits: each takes only $1~cycle$
- 3 misses: each takes $1+100=1011+100=1011+100=101~cycles$

Total time:

$$
97×1+3×101=400~cycles
$$

Average per access:

$$
\frac{400}{100}=4~cycles
$$

Expanding it:
$$
\begin{align*}
\frac{97\times1+3\times(1+100)}{100}\\
=\frac{100\times1+3\times100}{100}\\
=1+0.03\times100=4
\end{align*}
$$

So multiplying by the probability does not mean that "one miss only takes 3 cycles", but rather:

> the 100 cycle cost that occurs in a few cases is spread evenly over every access, contributing 3 cycles on average.
## III. Program optimization
### 1. Matrix multiplication and spatial locality
Given the matrices `a[i][k]` and `b[k][j]`, put the answer in `c[i][j]`
##### The usual way:
```text
for (int i = 0; i < n; i++) {
	for (int j = 0; j < n; j++) {
		sum = 0;
		for (int k = 0; k < n; k++) {
			sum += a[i][k] * b[k][j];
			c[i][j] = sum;
		}
	}
}
```
This way is fine and strictly follows the mathematical idea of matrix multiplication, but array b is traversed by column, so its spatial locality is poor
##### The optimized way
```text
for (int i = 0; i < n; i++) {
	for (int k = 0; k < n; k++) {
		sum = 0;
		r = a[i][k];
		for (int j = 0; j < n; j++) {
			sum += r * b[k][j];
			c[i][j] = sum;
		}
	}
}
```
Now in the innermost loop, array a stays fixed, array b changes the value of j and is traversed along the row, and array c is also written along the row. In the second loop, array a changes the value of k and is also traversed along the row. In the end all three arrays achieve spatial locality
### 2. Matrix multiplication and temporal locality
##### Idea: reuse data repeatedly by blocking
>Divide the large matrix into small matrices. The biggest advantage of multiplying small matrices is that as much of the needed data as possible is loaded into the cache, which raises the hit rate and reduces read time

>If you rely only on spatial locality or do not optimize at all, some data may already have been evicted from the cache after one pass, and there is no temporal locality at all

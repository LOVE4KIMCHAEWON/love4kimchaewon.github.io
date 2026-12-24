## **CSAPP Lecture 03 Notes: Arithmetic, Type Conversion and Memory Addressing**

### **1\. Integer arithmetic and overflow**

#### **1.1 Integer addition**

* **Rule**: add the two binary numbers directly; if the result has more bits than the type allows, the high bits are simply **truncated**.  
* **Overflow (signed numbers)**:  
  * **Positive Overflow**: two positive numbers are added and the result is too large and exceeds the maximum, so the sign bit is overrun and the result suddenly becomes **negative (towards the minimum)**.  
  * **Negative Overflow**: two negative numbers are added and the result is too small and falls below the minimum, so the sign bit flips and the result suddenly becomes **positive (towards the maximum)**.  
  * *Note*: because of overflow, it is entirely possible at the machine level for two positive numbers to add up to a negative number and for two negative numbers to add up to a positive number.

#### **1.2 Negation**

* **Method**: first invert every bit (\~), then add 1. That is, **$-x = \sim x + 1$**.  
  * *Example (4 bit)*: find the negation of 1010 (-6).  
    1. Invert: 0101 (5)  
    2. Add 1: 0101 \+ 0001 \= 0110 (6).  
* **Mathematical proof**:  
  For any binary number $x$, adding its bitwise inverse $\sim x$ to itself always gives all 1s (that is, $-1$):  
  $$
  x + \sim x = -1
  $$

  
  Rearranging gives:  
  $$
  -x = \sim x + 1
  $$

  
* **Special case: the asymmetry of $T_{min}$ (extremely important)**  
  * The negation of $T_{min}$ (the signed minimum) **is still itself**.  
  * *Proof*: taking 8 bit as an example, $T_{min}$ is 1000 0000 (-128).  
    Inverting gives 0111 1111 (127).  
    Adding 1 gives 1000 0000 (-128).  
  * *Summary*: apart from 0 and $T_{min}$, whose negations equal themselves, negation works normally for all other signed numbers.

### **2\. Optimizing multiplication and division (shifts)**

At the machine level, multiplication and division (especially division) take a large number of CPU cycles, so compilers usually use **shift operations** to optimize them.

#### **2.1 Multiplication and left shift**

* **Rule**: multiplying a number by $2^k$ is equivalent to **shifting its binary form left by $k$ bits** (filling $k$ 0s on the right).  
  * *Example*: $X \cdot 2$ is the same as adding one 0 at the end; $X \cdot 4$ is the same as adding two 0s at the end. $0101 \cdot 4 = 010100$.  
* **Mathematical explanation**:  
  An $n$-bit number can be written as

  $$
  \sum_{i=0}^{n-1} x_i \cdot 2^i
  $$

  
  Multiplying by 2 means doubling every weight, which becomes $2^{i+1}$:  
  $$
  \sum_{i=0}^{n-1} x_i \cdot 2^{i+1} = \sum_{i=0}^{n} x_{i} \cdot 2^i
  $$

  
  In binary this shows up as shifting the whole number left by one bit and filling the low bit with zero. Finally, if it exceeds the word length, it is **truncated**.

#### **2.2 Division and right shift**

* **Rule**: dividing by $2^k$ is equivalent to **shifting its binary form right by $k$ bits** (arithmetic right shift for signed numbers, logical right shift for unsigned numbers).  
* **Rounding and truncation**:  
  * When shifting right, the lowest $k$ bits are simply discarded.  
  * *For example, $3 / 2$*: binary 0011 shifted right by one bit becomes 0001 (1). The discarded last bit 1 originally had weight $2^0=1$; after the shift it is effectively divided by 2 and becomes $0.5$, but because integer types cannot represent fractions, it is simply truncated and lost. The result is rounded down (towards negative infinity).  
* **Correction for signed division (adding a bias)**:  
  * In C, integer division usually requires **rounding toward zero** (Truncate toward zero).  
  * For positive numbers, shifting right directly and rounding down is no problem. But for **negative numbers**, an arithmetic right shift also rounds down (for example, shifting $-3/2$ right gives $-2$ rather than the $-1$ of rounding toward zero).  
  * *Correction*: for negative numbers, before shifting right by $k$ bits, first add a **Bias** of $2^k - 1$, which in concrete terms means adding $n$ 1s in front of the original number, to correct the rounding direction of the arithmetic right shift of negative numbers.

### **3\. Pitfalls of signed and unsigned numbers**

**Core advice: use unsigned numbers (unsigned) as little as possible in control flow or mixed expressions, to avoid bugs caused by infinite loops or implicit conversions.**

#### **3.1 Dangerous reverse loops (the underflow trap)**

If you write the following loop:  
`for (unsigned i = 10; i >= 0; i--)`

* **Error analysis**: when `i` has decreased to `0`, `i--` is executed next. Because `i` is unsigned, it does not become `-1`; instead it **underflows** and suddenly becomes the type's maximum $U_{max}$ (such as 4294967295). The condition `i >= 0` still holds (an unsigned number is always $> 0$), which causes an **infinite loop** and an array out-of-bounds error.  
* **Solution**: use a signed `int i` as the loop variable.

#### **3.2 The implicit type conversion trap (sizeof)**

If you write the following loop:  
`for (int i = k; i - sizeof(int) >= 0; i--)`

* **Error analysis**: the type returned by the `sizeof` operator is `size_t` (defined as the unsigned long integer `unsigned long` on most systems).  
* In the expression `i - sizeof(int)`, the signed variable i is forced to be **implicitly converted to unsigned**.  
* Once `i` has decreased to a value smaller than `sizeof(int)`, the result of the subtraction should mathematically be negative, but because it is calculated in an unsigned context, the result overflows to a huge positive number, so the condition always holds and causes an **infinite loop**.

#### **3.3 A relatively safe use of unsigned numbers (bounds checking)**

Some particular unsigned decrementing loops are safe, for example:  
`for (unsigned i = count - 2; i < count; i--)`

* **Why it can stop**: when i has decreased to 0 and i-- is executed again, it underflows and becomes $U_{max}$. The condition being checked then becomes $U_{max} < count$ (that is, $4294967295 < 10$). This condition is clearly **false**, and the loop can end normally.

### **4\. Worked example**

**Question**: in the 32bit case, is the expression $(x \mid -x) >> 31 == -1$ always true?  
**Answer**: **not always ($x = 0$ is a special case).**

* **When $x ≠ 0$**: for every bit of $x$ and $-x$, one must be 0 and the other 1. Therefore, after the bitwise OR $x \mid -x$, **all bits must be 1**.  
* Now apply a 31-bit **arithmetic right shift** to it. The high bits are all filled with the sign bit 1, so all 32 bits are still 1, and the corresponding value in two's complement is \-1. The equation holds here.  
* **When $x = 0$**: $-0 = 0$. The bitwise OR gives $0 \mid 0 = 0$.  
* The highest bit of 0 is 0, so after shifting right by 31 bits the result is still 0. Here $0 == -1$ does not hold.

### **5\. Memory addressing and byte order (Endianness)**

#### **5.1 Basic units of memory**

* **1 bit** = one 0 or 1.  
* **1 Byte** = 8 bit. The **smallest addressable unit** of memory is the byte, and every byte has its own address.  
* **Relationship between word length and bytes**:  
  * 32 bit = 4 Byte (takes up 4 consecutive memory addresses).  
  * 64 bit = 8 Byte (takes up 8 consecutive memory addresses).

#### **5.2 Byte order: how multi-byte data is stored**

Take the 32-bit hexadecimal integer 0x01234567 as an example. It contains 4 bytes: from 01 (the high-order byte) to 67 (the low-order byte). Assume the base memory address allocated for it is 0x0000.

* **Big Endian**:  
  * **Rule**: the **high-order byte** is stored at the **low address**.  
  * **Layout**:  
    * 0x0000: 01  
    * 0x0001: 23  
    * 0x0002: 45  
    * 0x0003: 67  
  * **Characteristic**: matches the human habit of reading numbers from left to right.  
* **Little Endian**:  
  * **Rule**: the **low-order byte** is stored at the **low address**.  
  * **Layout**:  
    * 0x0000: 67  
    * 0x0001: 45  
    * 0x0002: 23  
    * 0x0003: 01  
  * **Characteristic**: mainstream chips with the x86 and x86\_64 architectures currently use this by default, which is the opposite of human reading habits.

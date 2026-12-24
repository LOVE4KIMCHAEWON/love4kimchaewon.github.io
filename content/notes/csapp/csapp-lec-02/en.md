## Boolean algebra (& | | | ^ | ~)

### Understanding it mathematically

Boolean algebra operations can be mapped to set logic:

- & (AND): takes the intersection ($A \cap B$). The result is 1 only when both bits are 1.
  
- | (OR): takes the union ($A \cup B$). The result is 1 as long as one bit is 1.
  
- ^ (XOR): takes the exclusive-or set / symmetric difference ($A \oplus B = (A \cup B) \setminus (A \cap B)$). The result is 1 only when the two bits differ.
  
- ~ (NOT): takes the complement ($A^c$). The complement of the union within the universal set, which turns 0 into 1 and 1 into 0.
  

### Understanding it in binary

Truth tables of single-bit Boolean operations:

- AND (&)
  

- 1 & 1 = 1
  
- 0 & 0 = 0
  
- 1 & 0 = 0
  

- OR (|)
  

- 1 | 0 = 1
  
- 0 | 0 = 0
  
- 1 | 1 = 1
  

- XOR (^)
  

- 1 ^ 0 = 1
  
- 1 ^ 1 = 0
  
- 0 ^ 0 = 0
  

- NOT (~)
  

- ~0 = 1
  
- ~1 = 0
  

## Two's complement (converting between binary and decimal)

### Signed numbers (Two's Complement Values)

Computers represent signed numbers in two's complement by default. The key point is that the weight of the highest bit (the sign bit) is negative.

- Representation: let the word length be $w$ and the bit vector be $\vec{x} = [x_{w-1}, x_{w-2}, \dots, x_0]$; the formula for its two's complement value $T$ (Two's complement) is:  
    $$
    B2T_w(\vec{x}) = -x_{w-1} 2^{w-1} + \sum_{i=0}^{w-2} x_i 2^i
    $$

  
  
- Note: when the highest bit $x_{w-1} = 1$ the number is always negative, because the absolute value of the highest bit's negative weight $-2^{w-1}$ is greater than the sum of all the other positive weights $\sum_{i=0}^{w-2} 2^i = 2^{w-1} - 1$.
  
- When the highest bit $x_{w-1} = 0$, the signed value equals the unsigned value, that is $T = U$.
  

### Unsigned numbers (Unsigned Values)

- Representation: let the word length be $w$; the formula for the unsigned value $U$ (Unsigned) of the bit vector $\vec{x}$ is:  
    $$
    B2U_w(\vec{x}) = \sum_{i=0}^{w-1} x_i 2^i
    $$

  
  

### Extreme values and Overflow

Overflow happens when an addition or multiplication goes beyond the range the data type can represent. It shows up as "returning to the minimum on reaching the maximum".

- General form: for $w$-bit two's complement, $TMax = 2^{w-1} - 1$, $TMin = -2^{w-1}$. When positive overflow happens: $TMax + 1 = TMin$.
  
- Counterintuitive example: for a 5-bit signed number ($w=5$), the maximum is $TMax = 15$ and the minimum is $TMin = -16$. Here 15 + 1 = -16.
  

### Converting between signed and unsigned

A cast in C (such as (unsigned)) does not change the underlying binary bit pattern; it only changes how the computer interprets that string of bits.

- General form: for a $w$-bit number, the formula for converting signed $T$ to unsigned $U$ is:  
    $$
    T2U_w(x) = \begin{cases} x + 2^w, & x < 0 \\ x, & x \ge 0 \end{cases}
    $$

  
    Converting unsigned $U$ back to signed $T$:  
    $$
    U2T_w(x) = \begin{cases} x, & x \le TMax_w \\ x - 2^w, & x > TMax_w \end{cases}
    $$

  
  
- 4-bit example: when the first bit gives 0xxx (positive or 0), $U = T$; when the first bit gives 1xxx (negative), $U = T + 16$ (that is, $T + 2^4$).
  

### Some notations and implicit conversions

- 0x means hexadecimal, 0b means binary.
  
- Literal suffix: 0U = (Unsigned) 0.
  
- Cast to (int): (int) 1xxx = (signed) 1xxx.
  
- The bit pattern does not change: (int) -1 = -1. Underneath, it is a bit pattern of all 1s.
  

### Comparing signed and unsigned (a feature of C)

- Rule: if an expression contains both signed numbers (the default) and unsigned numbers (with a U suffix or declared explicitly), C implicitly converts the signed number to unsigned and then compares them.
  
- Conclusion: the comparison is done in an unsigned context. A positive number or 0 keeps its value in the conversion, but a negative number has $2^w$ added and becomes a very large positive number, which leads to counterintuitive results (for example, -1 < 0U is False, because -1 is converted to the unsigned maximum).
  

### Sign Extension

When extending a $w$-bit number to $w+k$ bits, to keep its value unchanged: pad unsigned numbers with 0s on the left (zero extension), and copy the sign bit on the left for signed numbers (sign extension).

- Example: 8-bit 1111 1111 (-1) extended to 32-bit is 32 1s, which is still -1. If you force zero extension to fill it to 32 bits, it becomes 0000...1111 1111, whose value is 255 $\neq$ -1
  
- Mathematical proof of sign extension:  
    Suppose we extend a two's complement number of length $w$ by 1 bit to $w+1$ bits. The highest bit was originally $x_{w-1} = 1$  
    The value before extension is: $-2^{w-1} + \sum_{i=0}^{w-2} x_i 2^i$  
    After extension the top two bits are 11, and the value of these top two bits is $-2^w + 2^{w-1}$\
    Simplify with the formula:  
    $$
    -2^w + 2^{w-1} = -2^{w-1}
    $$

  
    So no matter how many sign bits are added to the left, the sum of the new high-order weights plus the positive weight of the original highest bit is exactly equal to the negative weight of the original highest bit. The two values are equal. QED.
  

### Truncation

When a $w$-bit number is truncated to $k$ bits ($w > k$), the computer directly discards the top $w-k$ bits.

- General form: truncation is equivalent to taking the value modulo $2^k$.
  

- Unsigned truncation: $U' = U \bmod 2^k$
  
- Signed truncation: first take the unsigned modulo $x \bmod 2^k$, then treat the result as a $k$-bit signed number (that is, map it back to two's complement with $U2T_k$).
  

- Example: truncate the 5-bit signed number 10011 (-13) to 4 bits.  
    Remove the highest bit, leaving the 4 bits 0011. In a 4-bit system, the value of 0011 is 3.  
    Verify with the modulo formula: here $k=4$, $2^4 = 16$.  
    $$
    -13 \bmod 16 = 3
    $$

  
    The equation holds. The truncated bit pattern is directly reinterpreted as a number of the new width.

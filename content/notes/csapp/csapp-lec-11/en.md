## Memory Hierarchy
## I. Memory technology
### 1. RAM (Random-Access Memory)
#### DRAM (Dynamic)
Refreshes; 1 transistor stores one bit; used for main memory
#### SRAM (Static)
Does not refresh; 4 transistors store one bit; complex structure and extremely high cost; used for caches
### 2. ROM (Read Only Memory)
## II. Bus Structure

### 1. CPU
The CPU connects to the I/O Bridge (north bridge) through the system bus, and the north bridge connects to memory through the memory bus

### 2. I/O Bus
#### (1) PCI Bus (Broadcast Bus)
One bus connects all devices: the CPU, I/O bridge, hard disk, USB controller, memory and so on
#### (2) PCI Express Bus
Devices are connected point to point
### 3. Reading from a hard disk
#### (1) The triplet of instructions
The CPU and the hard disk are now connected through the bus, and the CPU issues three instructions: read/write, logical block number (the data on a logical block of the disk) and memory address (the address in memory)
#### (2) Transfer between disk and memory
The Disk Controller takes control of the bus and connects directly to memory. Through the I/O bridge it copies the data on the specified logical block to the I/O bus, and then to the specified address in memory. This step does not involve the CPU
#### (3) Interrupt mechanism
Once the copy is complete, the Disk Controller notifies the CPU through the interrupt mechanism. This is done through a pin on the CPU chip: the value of the pin is changed from 0 to 1 to tell the CPU that the copy is complete
#### Why this mechanism is important
Making the CPU stop work and wait for the copy would waste a great deal of time
### 4. Solid state drives
#### (1) Control mechanism
Unlike the Disk Controller of a mechanical hard disk, a solid state drive relies on the Flash Translation Layer (FTL)
#### (2) Storage type
It is all Flash memory, which stores data by constantly writing and erasing Blocks. Over time it wears out, so its life is extended through caching or through the optimization algorithms of the Flash Translation Layer
#### (3) Structure
Divided into many small blocks; a block is made of pages, and reading and writing are done by page
#### (4) How reads and writes work
**How an SSD normally reads and writes**

① Updating data: does not overwrite the old location → finds an empty page to write the new data → marks the old page as invalid (deleted)

② Writing a page: if a block contains pages marked invalid, it can be written to. All the valid pages in the block have to be copied to a new block, and then the original block is written, so one very important point is that **writing requires erasing**

On an SSD the **time taken to erase** is on the order of milliseconds, so the more erasing, the slower it gets

Of course there are **exceptions**: if you buy a brand new SSD, writing to it does not require erasing, because all the pages in it are empty.

If you have used the drive for a long time and there are very few free blocks, later writes depend more and more on erasing blocks, and write latency increases too. This is why a computer gets slower the more it is used: the fuller the disk, the slower the reads and writes.

③ **Sequential reads and writes**\
The data of a single file is laid out contiguously, so when old data is updated or deleted it often forms whole blocks of invalid data:
```text
Block: invalid invalid invalid invalid
```

A whole block is erased, read and written at once, which takes little time.

④ **Small random reads and writes**\
The data of a single file is scattered over different blocks:
```text
Block A: valid invalid valid valid
Block B: invalid valid valid invalid
Block C: valid valid invalid valid
```
Several blocks may have to be erased at the same time, which takes far longer
## III. Program locality
### 1. Locality
#### Spatial locality
A program tends to use data and instructions in nearby memory locations
#### Temporal locality
A program tends to use the data and instructions at a certain memory location repeatedly
#### Example
```text
sum = 0;

for (int i = 0; i < n; i++) {
	sum += a[i];
}

return sum;
```
① Here `a[i]` and the following `a[i+1]` and `a[i+2]` are spatial locality\
② Referencing `sum` again and again in the loop is temporal locality\
③ Every iteration uses the same instructions, which shows temporal locality\
④ But each iteration uses a series of adjacent instructions, which shows spatial locality
### 2. Estimating locality
**Example**
```text
int i, j, sum = 0;

for (int i = 0; i < n; i++) {
	for (int j = 0; j < n; j++) {
		sum += a[i][j];
	}
}

return sum;
```
The spatial locality of this code is very good. Array a is stored in memory row after row, and this code reads one element after another within each row and one row after another, making good use of locality; each move lands on adjacent memory

**What if it is reversed**
```text
int i, j, sum = 0;

for (int j = 0; j < n; j++) {
	for (int i = 0; i < n; i++) {
		sum += a[i][j];
	}
}

return sum;
```
The spatial locality of this code is extremely poor. Reading from `a[0][0]` to `a[1][0]`, and all the reads after that, jump back and forth all over memory and show no spatial locality at all

**A three-dimensional example**
```text
int i, j, k, sum = 0;

for (int i = 0; i < n; i++) {
	for (int j = 0; j < n; j++) {
		for (int k = 0; k < n; k++) {
			sum += a[i][j][k];
		}
	}
}

return sum;
```
This code makes very good use of spatial locality\
Here is the derivation of how addresses in array a are calculated:
$$
address = i\times J \times K + j \times K + k
$$

To make full use of spatial locality, our innermost loop must read memory one location right after another. The only parameter in address for which changing its value moves the address by just **+1** each time is k, so we put k at the innermost level of the nested loops

It is also worth mentioning how array indices work. In general, the further left an index is written, the higher its dimension and the further out it is nested. For example, in `a[i][j]`, i is the row number and represents a line, while j is a point. In three dimensions, i is the layer, j is the row and k is the point. It is best to put the lowest dimension innermost, because changing a lower-dimension index generally changes the address the least

So the final **conclusion** is: **write loops according to how the array is laid out**

## IV. Cache

Why does the Cache exist? Because programs have locality and tend to use things repeatedly, so this data is put in the Cache

### 1. Cache hit
If the CPU needs some data but it is not in the Cache, it has to be fetched from memory; if the Cache happens to have the data, this is a cache hit, and the opposite is a **cache miss**
#### (1) Cold (Compulsory) miss
The cache is empty, so it misses
#### (2) Capacity miss
The cache is too small and the data too large to fit, so it misses
#### (3) Conflict miss
Suppose the algorithm specifies that block number i in memory can only be placed in Cache block i mod 4. If we have three blocks in memory numbered 0, 4 and 8, they all need to be placed in block 0 of the Cache, and there is a conflict. Every time a new block from memory is written into the Cache, the block in the Cache has to be cleared, which causes cache misses due to conflict
### 2. Different types of cache
Registers - TLB (Translation Lookaside Buffer) - L1 - L2 - virtual memory - disk buffer - hard disk cache - network cache - browser cache - web cache

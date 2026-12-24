iPod Manager is one native process: a Win32 window, a worker thread for long tasks, and static libraries for the music library, the device files and the sync. Two parts are worth a closer look: a sync that plans from metadata instead of scanning the device, and a timing rule that decided whether the shuffle played a song at all.

## Modules

| Module | Source in `src/` | Task |
|---|---|---|
| Interface | `main.cpp`, dialog files, `win32_visuals.cpp` | Window, menus, device page. Runs one long task at a time and posts its result back to the window |
| Library | `core`, `library`, `library_delete`, `playlist_files` | Songs, their metadata files, playlists, safe file replacement |
| Import | `itunes` | Read-only readers for `.itl` (AES, zlib) and XML |
| Device files | `shuffle` | Reads and builds Apple's databases |
| Sync | `sync`, `sync_inventory`, `sync_transaction` | Plan, preparation, journaled writes, recovery |
| Windows | `windows_device`, `windows_media` | Device detection, eject, audio inspection, AAC encoding, playback |
| Voice | `voiceover/apple_voiceover` | Loads Apple's VoiceOver Kit when a new announcement is needed |

Everything is linked statically into one executable. Audio goes through Media Foundation, hashing and AES through Windows CNG, XML through XmlLite.

## Files on the device

| In `iPod_Control` | Content |
|---|---|
| `iTunes/iTunesSD` | The database the shuffle plays from: a 64-byte header, one 372-byte record per track, the playlists |
| `iTunes/iTunesDB` | iTunes' own database of the same songs and playlists |
| `iTunes/iTunesStats` | One 32-byte entry per track |
| `iTunes/iTunesPState` | Playback state, reset to just the volume when the databases change |
| `Speakable/VoiceOverDB` | One record per announcement: ID and hash of the spoken phrase |
| `Speakable/Tracks`, `Speakable/Playlists` | Announcements as 22,050 Hz, 16-bit mono WAV |
| `Music/F00` to `F19` | The songs |

## Planning from metadata

A plan compares three sources, and none of them requires reading a song:

- **Catalogue.** Every library song has a stable ID, a revision, codec, duration and bit rate, kept in `Cache/library-media.json`.
- **Inventory.** The databases on the shuffle, plus names, sizes and times from the folders they refer to.
- **Bindings.** `Cache/DeviceSync/<device>/bindings.json` records which library song, encoder setting and announcement each track on the shuffle came from. Tracks without a binding, such as those iTunes wrote, are matched by iTunes ID, or by size, tags and duration.

The difference is a list of files to write and delete. Ticking a playlist recalculates it from memory. The forecast counts whole FAT clusters.

After **Apply & Sync**, the PC first converts songs, generates announcements, builds the new databases in a staging folder and parses them again as a check. Then it compares the real file sizes with the free space. Only after that does it write to the shuffle.

## Write order and recovery

| Order | When | Sequence |
|---|---|---|
| Write first | New files fit beside the old ones | Songs and announcements, databases with `iTunesSD` last, deletions |
| Low space | The result fits, but only once old files are gone | Deletions, files that shrink, other files, databases |

```mermaid
flowchart TD
  A["Keep originals and a journal on the PC"] --> B["Write new files, then databases"]
  B --> C["Save bindings and commit marker"]
  C --> D["Delete files no longer needed"]
  B -. "interrupted" .-> E["Recovery removes new files and restores the originals"]
  D -. "interrupted" .-> F["Recovery finishes the deletions"]
```

The diagram shows the write-first order. A cursor file on the PC is updated before every operation, so recovery knows how far the sync came. It restores databases last and stops if something else changed a file in the meantime. Songs deleted after the commit are not copied to the PC. That keeps deletions fast, and it is also why a finished sync cannot be undone. In low-space order the deletions come first, so those files are kept until the sync ends.

## Rules measured from iTunes

iTunes 12.13.1 served as the reference. Scripts recorded the device files before and after it synced the same shuffle, and the order of its changes. Comparing both programs' output for the same 26 songs left six differences:

| Rule | What iTunes does, and this program since 1.1.0 |
|---|---|
| R1 | Song file names: four capital letters, lower-case extension (`F00/ABCD.m4a`) |
| R2 | Announcement names: the ID as 16 capital hexadecimal digits |
| R3 | Track timing that adds up to the samples in the file, in both databases |
| R4 | A `VoiceOverDB` record per song and playlist, keyed by ID and the FNV-1 hash of `" title , artist "` |
| R5 | `iTunesDB` playlists and items: header fields, dates, IDs, view settings |
| R6 | `iTunesDB` tracks: iTunes' field table, text only for tags that exist |

## The fault that stopped playback

On 17 December 2026 a full sync put a new playlist of 26 converted songs on the shuffle. Played in order, it did nothing. Shuffled, the shuffle played songs from all lists instead. The documents call it "Playlist B".

| Test | Change | Result |
|---|---|---|
| Encoder | Windows had stored each song as one huge chunk. Changed to iTunes' layout: 44.1 kHz, 21 frames per chunk | Still fails |
| A1 | iTunes itself syncs the same 26 files, byte for byte | Plays, so the audio is not the cause |
| F2 | `iTunesSD` layout and ordering now match iTunes | Still fails |
| R4 | Only `VoiceOverDB` replaced | Announced, but still fails |
| R5 | Only the playlist records in `iTunesDB` replaced | Still fails |
| R3 | Only `iTunesSD` replaced: four timing values in the 26 records, and All Songs re-sorted by them | Plays normally |

The hint came after R4: every older playlist played. Only the two lists that contained the 26 new tracks, All Songs and Playlist B, failed.

**Cause.** An AAC-LC file holds whole frames of 1,024 samples. Windows' encoder labels one frame as 1,509 samples long and one as 1,025, so the duration in the file header is 485 or 486 samples too long. The program used that duration and set `pregap` and `postgap` to 0. Every record promised 442 to 494 samples, 10 to 11 ms, that did not exist. The firmware did not play such records and refused a list made only of them.

![Timing of one track record compared with the frames in the AAC file, for iTunes, for versions before 1.1.0 and for 1.1.0](assets/r3-timing.svg "Track timing for AAC files without gapless metadata | Redrawn from the repository documentation")

**Rule.** The values must add up to the frames in the file, and the stop time follows from them. For AAC-LC at 44.1 kHz:

$$
\begin{aligned}
\text{pregap} + \text{samples} + \text{postgap} &= \text{frames} \times 1024 \\
\text{stop time in ms} &= \left\lfloor (\text{samples} + \text{postgap}) \times 1000 / 44100 \right\rfloor
\end{aligned}
$$

`aac_timing` reads only the file's `moov` header. It takes the values of an iTunSMPB tag if there is one. Otherwise `pregap` is 2,112 and all remaining samples count as `samples`. iTunes moves part of the tail to `postgap` by a rule that is still unknown; the sum and the stop time are the same. Records written by earlier versions are corrected at the next sync without copying songs again.

**Why a test missed it.** One test already reproduced four `iTunesSD` files from iTunes byte for byte. It read existing records and wrote them back, so it never built a record for a new song. The current tests check the frame sum on freshly converted files.

## Measurements

The development record gives these figures for the developer's PC. All but the last row used a simulated shuffle on an SSD, so they show the program's own cost, not USB speed.

| Case | Result |
|---|---|
| 40 forecasts, song files locked | Median 0.233 ms, no bytes read |
| Sync without changes | 25 ms, 22,907 bytes read, nothing written |
| Adding ten songs (170 MB) | 890 ms; a plain copy took 709 to 715 ms |
| Real shuffle, read only | Inventory 73 ms, forecast 7.4 ms with 405 library songs |

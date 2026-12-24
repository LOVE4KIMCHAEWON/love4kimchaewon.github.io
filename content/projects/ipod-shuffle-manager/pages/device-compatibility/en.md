The program supports one device: the fourth-generation iPod shuffle from 2010. This page separates what was tested on hardware, what the program accepts by its own checks, what is only stated, and what is not supported.

## Devices

| Device | State |
|---|---|
| iPod shuffle, 4th generation (2010), USB ID `05AC:1303` | Supported. The author accepted version 1.1.0 on one real 2 GB device on 18 December 2026 |
| Other iPod shuffle generations, iPod nano, classic, touch, and iPhone | Not supported. The program looks only for the USB ID above, so other devices never appear in it. There is no error message for them |
| Two or more shuffles at once | Refused. Disconnect all but one |
| A folder on the PC as a simulated shuffle | Meant for trying the program and for tests, see [Installation](project:ipod-shuffle-manager/installation) |

The acceptance covered playback in order and shuffled, playback within a playlist, switching playlists, and VoiceOver announcements for songs and playlists.

## State of the shuffle

The program works on a shuffle that iTunes has already set up. It checks these conditions before it writes:

| Condition | If it is not met |
|---|---|
| The drive is formatted as FAT32 | The sync is refused |
| `iTunesSD` and `iTunesDB` both exist in `iPod_Control/iTunes` | The shuffle cannot be used. The program does not set up an empty or restored device |
| There is no `iTunesCDB` file, and the layout of the databases is known | The shuffle is refused instead of being overwritten |
| iTunes and Apple Devices are closed | The page of the shuffle shows a message, and **Apply & Sync** is greyed out |

It does not format or restore the device and does not touch its firmware. The repository does not record which firmware version the tested device runs.

## Windows

| System | State |
|---|---|
| Windows 10, 64-bit | Developed and tested on Windows 10 22H2 |
| Windows 11, 64-bit | Stated as supported by the user guide in the package. No test is recorded |
| 32-bit Windows | Not supported. The program is built for x64 only |
| macOS, Linux | Not supported |
| PC without iTunes | The release brings its own VoiceOver runtime. This was tested only in isolation, on a PC that has iTunes, and not on a clean PC |

## Audio files

These are the limits the program checks when it imports a file. They describe what it accepts; they are not a list of formats tested one by one on the shuffle.

| Property | Accepted |
|---|---|
| Format | MP3 in `.mp3` files, AAC in `.m4a` and `.mp4` files |
| Channels | Mono or stereo |
| Sample rate | 8,000 to 48,000 Hz |
| Bit rate | Up to 41,000 bytes per second, about 328 kbps |
| Refused | DRM-protected songs, video files, and other codecs inside `.m4a` or `.mp4` |
| Skipped by a folder import and listed in the report | `.m4p`, `.aac`, `.flac`, `.wav`, `.wma`, `.ogg`, `.aiff` |

With conversion switched on, songs above the chosen bit rate reach the shuffle as AAC at 44.1 kHz in `.m4a` files. Mono stays mono.

| Setting | New copies | Copies already on the shuffle |
|---|---|---|
| 128 kbps AAC | 128 kbps | Kept if they were made from the same song at this setting |
| 192 kbps AAC | 192 kbps | Kept if they were made from the same song at this setting |
| 256 kbps AAC | 192 kbps, the most that Windows' encoder makes | 256 kbps copies, for example from iTunes, are kept |

## VoiceOver languages

The program uses Apple's VoiceOver Kit 1.43.128.3 and refuses other versions. In a test, the engine produced speech in all 29 languages it offers:

- English (US, UK, Australia), French (France, Canada), German, Italian, Dutch
- Spanish (Spain, Mexico), Portuguese (Portugal, Brazil), Greek, Romanian
- Danish, Finnish, Norwegian, Swedish
- Czech, Hungarian, Polish, Russian, Slovak, Turkish
- Mandarin, Cantonese, Japanese, Korean, Thai

Which of these were heard on the shuffle itself is not recorded.

## Using iTunes with the same shuffle

The program can take over a shuffle that iTunes has filled. It keeps iTunes' records for everything that does not change. Going back and forth is a different matter: iTunes reading playlists written by this program has not been tested on hardware.

> [!warning] Automatic sync in iTunes
> If iTunes is set to sync the shuffle, it makes the shuffle match its own selection as soon as you open it. During development it removed a playlist and 26 songs written by this program. Keep iTunes closed while the shuffle is connected.

## Known limitations

The README lists the following as known limitations and non-blocking follow-ups:

1. **iTunes compatibility.** Two-way compatibility with iTunes is not verified on hardware: iTunes reading this program's playlists, and alternating management between iTunes and this program.
2. **VoiceOver details.**
   - iTunes speaks `" title . artist "` for about 7 % of songs by a rule not yet known. This program always uses the comma form, `" title , artist "`.
   - Language codes other than English, Chinese, Japanese and Korean take the default of the `VoiceOverDB` file.
   - The records in `VoiceOverDB` carry no conditioned text, a prepared form of the phrase that iTunes stores for some items.
3. **Track timing.** Without gapless metadata, iTunes splits the tail of a track between `samples` and `postgap` in a way that is not reproduced. The sum and the stop time are the same. [Architecture](project:ipod-shuffle-manager/architecture) explains these fields.

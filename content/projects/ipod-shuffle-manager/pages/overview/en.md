iPod Shuffle Manager is a portable, native Windows program that manages the songs, playlists and spoken announcements of a fourth-generation iPod shuffle (2010) without iTunes. It keeps a music library in its own folder on the PC, copies the playlists you tick to the shuffle, and writes the device databases the way iTunes writes them.

iPod Shuffle Manager is the name of the project and its repository. The window, the menus and the executable say **iPod Manager** (`iPodManager.exe`). The current version is 1.1.0.

![The main window of iPod Manager: a sidebar with the library, five playlists and the iPod shuffle, and a table of songs with title, artist, album, track and disc number](assets/songs.png "The Songs page. The interface is real; the library shown is a synthetic test library | Source: project repository")

## The problem

A shuffle plays from a binary database on its drive, `iTunesSD`, so copying music files to the drive is not enough. iTunes also keeps a second database with the same songs and playlists, a spoken announcement for every song and playlist, and an index of those announcements. Software that takes over from iTunes has to write all of this in a form the firmware accepts, and it has to cope with a cable that is pulled halfway through.

The project does this job for one device. It is not a general music player, and other iPod models are out of scope.

## Features

| Area | Version 1.1.0 |
|---|---|
| Library | Imports MP3 and AAC files, folders, M3U playlists and iTunes libraries (`.itl` or XML) with their playlists. Songs are copied in. The originals are never moved or changed, and identical files are stored once. |
| Playlists | Create, rename, reorder and nest playlists in folders, drag songs in, and handle several playlists at once. They are stored as plain `.m3u8` files. |
| Playing and editing | Search, sort by column, play a song on the PC, and edit title, artist, album, track and disc number. |
| Sync | Makes the shuffle hold exactly the ticked playlists. Only songs, announcements and databases that changed are written. |
| Storage forecast | Shows the space used after the sync while you tick playlists, and how much is missing if they do not fit. |
| AAC conversion | Optional, set per shuffle. Songs above a chosen bit rate go to the shuffle as AAC; the library keeps the original files. |
| VoiceOver | Announces songs and playlists in Apple's original voice, in 29 languages. |
| Direct transfer | Adds single songs without changing the playlists on the shuffle, and imports songs and playlists from the shuffle. |
| Recovery | Rolls back or completes a sync that was interrupted. |
| Portability | One folder, no setup, an executable of about 2.5 MB. The interface is in English and Simplified Chinese. |

## What is technically interesting

- **Rules measured from the outside.** The device files follow six rules, R1 to R6, measured while iTunes 12.13.1 synced the same shuffle. iTunes was observed only through its files and through playback. No Apple binary was disassembled or modified.
- **A playback fault of about 10 milliseconds.** Earlier versions declared converted songs 442 to 494 samples longer than their audio. The firmware skipped these songs and refused a playlist made only of them. [Architecture](project:ipod-shuffle-manager/architecture) describes the experiments that found it.
- **Planning from metadata.** An earlier engine hashed whole files and read 10.26 GB in 3 minutes 15 seconds before one sync could start. The current engine compares the databases, file attributes and its own records. A sync without changes writes nothing.
- **Writes that can be recovered.** Each sync is prepared on the PC, written in a fixed order and logged before every step, so an interrupted one can be rolled back or completed.
- **Plain Win32.** The program is written in C++17 with Common Controls and GDI+, and uses Windows' own codecs and cryptography. Three small open-source components are built in: miniz, nlohmann/json and a port of pytuneslib's metadata parser.

## Status

| Subject | State |
|---|---|
| Playback in order and shuffled, playback within a playlist, playlist switching, VoiceOver | Accepted by the project's author on a real fourth-generation shuffle on 18 December 2026 |
| Sync planner, capacity, low-space order, recovery, conversion, database rules | Covered by automated tests with generated audio and a simulated shuffle |
| Recovery after the program is killed during a sync | Tested on simulated shuffles. No such test on the real device is recorded |
| A PC without any Apple software | Not tested. The bundled voice engine was only checked in isolation on a PC that has iTunes |
| Windows 11 | Stated as supported. The development record names only Windows 10 22H2 |
| Switching back and forth between iTunes and this program | Not verified on hardware |
| Other iPod models, macOS, Linux | Not supported |

The full list of known limitations is on [Device compatibility](project:ipod-shuffle-manager/device-compatibility).

## Where to go next

- [Installation](project:ipod-shuffle-manager/installation): download, checksum, first start, building from source.
- [User guide](project:ipod-shuffle-manager/user-guide): from connecting the shuffle to ejecting it. Read its warnings before the first sync, because a sync removes everything that is not ticked.
- [Architecture](project:ipod-shuffle-manager/architecture): modules, device files, the sync engine, and the playback fault.
- [Device compatibility](project:ipod-shuffle-manager/device-compatibility): devices, Windows versions, audio formats, languages, limitations.
- [Troubleshooting](project:ipod-shuffle-manager/troubleshooting): messages and what to do about them.
- [FAQ](project:ipod-shuffle-manager/faq): iTunes, your files, the licence and Apple's software.

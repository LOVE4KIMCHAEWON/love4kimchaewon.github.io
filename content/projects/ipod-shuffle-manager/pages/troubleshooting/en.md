This page lists the messages you are most likely to meet, what they mean, and what to do. The program shows most error details in English, whichever interface language you use.

The messages in the first two sections appear before anything is written to the shuffle.

## The shuffle cannot be used

| What you see | Cause | What to do |
|---|---|---|
| **Not connected**, although the shuffle is plugged in | The program finds only a fourth-generation shuffle with a drive letter, and it does not look for one while a task is running | Check that Windows Explorer shows the drive, then choose **Device → Check for shuffle** |
| `Disconnect additional shuffles before managing a device` | More than one shuffle is connected | Leave one connected and check again |
| `Close iTunes and Apple Devices before accessing the shuffle` | One of the two is running | Close it, then choose **Device → Check for shuffle** |
| `The shuffle needs both supported Apple databases` | `iTunesSD` or `iTunesDB` is missing, as on an empty or restored shuffle | Let iTunes set up the shuffle first. This program cannot do that |
| `Physical sync requires a Windows FAT32 shuffle volume` | The drive has another file system | See [Device compatibility](project:ipod-shuffle-manager/device-compatibility) |
| **Apply & Sync** is greyed out | A task is running, the shuffle could not be read, or the library has no playlist | Read the line below the storage bar; it names the problem |

## The sync stops before writing

| Message | Cause | What to do |
|---|---|---|
| `…: source missing or unsupported` | A song in a ticked playlist is no longer in `Library\Music` | Put the file back, or remove the entry as described below |
| `Estimated device space short by … bytes` or `Device space short by … bytes` | The songs do not fit | Untick a playlist or choose a lower bit rate |
| `An interrupted transaction needs recovery before the next sync` | An earlier sync did not finish | Choose **Device → Recover interrupted sync…** |
| `The shuffle databases changed. Refresh the device and sync again.` | Another program wrote to the shuffle in the meantime | Choose **Device → Check for shuffle**, then sync again |
| `Could not convert … to AAC: …` | Windows could not decode or encode this song | Check that the song plays on the PC. Untick its playlist, or switch the conversion off |

### Remove a missing song from a playlist

A playlist page hides entries whose file is missing, so they cannot be deleted there, but one such entry is enough to stop the sync. To remove it:

1. Note the path in the message and close the program.
2. Open the playlist in `Library\Playlists` with a text editor. It is a UTF-8 file with one path per line.
3. Delete the line with that path, save the file as UTF-8 and start the program again.

Until then you can untick the playlist and sync the others. Note that unticking removes its songs from the shuffle.

## A sync was interrupted

Connect the shuffle to the same PC and choose **Device → Recover interrupted sync…**, then **Recover**. These messages can appear during or after a failed sync:

| Message | Meaning |
|---|---|
| `The affected device files were restored.` | The program has already put the old files back. The text above this line names the cause. Fix it and sync again |
| `Recovery pending on this PC: …` | The files could not be put back yet, for example because the shuffle was unplugged. Connect it and start the recovery |
| `Recovery stopped at an externally changed file: …` | Another program changed this file after the interruption, and it is not overwritten. The repository describes no way to continue from here |
| `Missing transaction original: …` | A saved file is gone, for example because `Cache` was deleted |
| **No interrupted sync for this shuffle** | This copy of the program has nothing to recover for the connected shuffle. The recovery files are in the `Cache` folder of the copy that ran the sync, so start that copy |

## Songs do not play

| Symptom | Cause | What to do |
|---|---|---|
| Converted songs are skipped, or a playlist made of them cannot be entered | A version before 1.1.0 wrote wrong track lengths, see [Architecture](project:ipod-shuffle-manager/architecture) | Tick the same playlists and click **Apply & Sync** once with version 1.1.0. It corrects the records without copying the songs again. Copies made before 17 December 2026 are converted and replaced |
| A playlist from this program has disappeared from the shuffle | iTunes was opened and synced its own selection | Close iTunes and sync again. Keep iTunes closed while the shuffle is connected |

## VoiceOver is not available

When a sync needs a new announcement and finds no usable speech engine, it stops and shows **Apple VoiceOver Kit is not installed or is incomplete**. Nothing has been written to the shuffle. You have four options:

1. Copy the `VoiceOver` folder from the release ZIP next to `iPodManager.exe` and sync again. This is the documented way for a PC without iTunes.
2. On a PC with iTunes, click **Install now** if the window offers it. Windows asks for administrator permission.
3. If the kit is in another folder, select its `iPodVoiceOver.dll` with **Device → Apple VoiceOver Kit location…**. It is used only when no portable or installed kit works.
4. Untick **Enable VoiceOver** to sync without announcements.

## Import skips songs

The window at the end of an import shows the first eight problems. The full list is in `Cache\last-import.txt`.

| Entry | Meaning |
|---|---|
| `DRM-protected track` | Protected songs cannot be imported |
| `No local source (cloud-only or missing location)` | The song is only in the cloud, or iTunes does not know where its file is |
| `Source file is missing` | iTunes names a file that no longer exists |
| `Unsupported format. Choose MP3 or AAC in an MP4 container.` | Convert the file to MP3 or AAC first |
| `Audio settings exceed the tested shuffle format limits` | Channels, sample rate or bit rate are out of range, see [Device compatibility](project:ipod-shuffle-manager/device-compatibility) |
| `Windows could not open this audio. It may be damaged, unsupported or protected.` | Check whether the file plays on the PC |
| `…: imported as a static snapshot` | Not an error: a smart playlist became a fixed list |

## Eject fails

`Windows could not eject the shuffle (status …, veto …)` means that Windows refused the request, which happens while another program is using the drive. Close Explorer windows and programs that have the drive open, then click **Eject** again.

## Files that help with a diagnosis

| File | Content |
|---|---|
| `Cache\last-import.txt` | Result of the last import with every skipped item |
| `Cache\last-delete.txt` | Items that a deletion could not remove |
| `Cache\voiceover.txt` | Every place where the program looked for the speech engine |

> [!note] Before you share these files
> They can contain song names and folder paths from your PC. Remove what you do not want to publish.

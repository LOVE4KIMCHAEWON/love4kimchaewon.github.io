The program keeps your music in a library on the PC. A sync makes the shuffle match the playlists you tick in that library and removes everything else from the shuffle. For the first round, follow this page from top to bottom. Later, connecting, **Apply & Sync** and **Eject** are enough.

> [!warning] Before the first sync
> - **Apply & Sync** starts at once. There is no confirmation window, and a finished sync cannot be undone.
> - Afterwards the shuffle holds exactly the ticked playlists. All other songs are deleted from it, including those that iTunes put there. Version 1.1 makes no full backup of the shuffle.
> - If the shuffle holds songs that are not on this PC, copy them first with **Device → Import from shuffle…** (step 2).

> [!editor] Where this page differs from the README
> The repository's README says that you review the plan and confirm it. The code of version 1.1.0 has no such step: the review window in the README's screenshot exists only in a development build. The storage forecast in step 4 is the only preview.

## 1. Connect the shuffle

1. Close iTunes and Apple Devices. The program does not access the shuffle while one of them is running.
2. Connect the shuffle with its USB cable. Connect only one shuffle at a time.
3. Select **iPod shuffle** under **Devices** in the sidebar. The page shows **Connected** and the storage in use. If it does not, choose **Device → Check for shuffle**.

## 2. Import music and playlists

| Source | How | What happens |
|---|---|---|
| Files and folders | **Import songs**, **Import folder**, or drag them onto the window | Accepts `.mp3`, `.m4a` and `.mp4` files |
| iTunes | **Import from iTunes**, tick playlists, then **Import selected**. Or choose **Import entire library** | Reads the `.itl` or XML file without changing it. A smart playlist becomes a fixed list |
| M3U playlist | **File → Import M3U playlist…** | Creates a playlist named after the file |
| The shuffle | **Device → Import from shuffle…** | Copies its songs and playlists into the library |

Songs are copied, and the original files stay as they are. A song that is already in the library is reused. Import does not convert audio, so convert FLAC, WAV and other formats to MP3 or AAC first. DRM-protected, cloud-only, missing and unsupported songs are skipped and listed in `Cache\last-import.txt`.

## 3. Create and edit playlists

![The page of a playlist named K-pop with 64 songs in playlist order and the buttons Add music, Add from library and Manage playlist](assets/playlist.png "A playlist page. The interface is real; the library shown is a synthetic test library | Source: project repository")

1. Click **+** beside **Playlists** and choose **New playlist…** or **New playlist folder…**.
2. Open the playlist. **Add music** adds files from the PC, and **Add from library** adds songs you already imported. You can also drag songs onto a playlist in the sidebar.
3. Drag rows to change the order, or press Alt+Up and Alt+Down. This works in the stored order only: if a search or a sorted column is active, clear the search and open the playlist again.
4. **Manage playlist** offers renaming, moving to a folder and deleting.

**Deleting** keeps your music unless you say otherwise. The preselected choices, **Remove only from this playlist** and **Delete playlists only**, leave the files in the library. The other choices send files to the Recycle Bin. If other playlists use them, a second window asks what to do.

**Edit → Track info…** changes title, artist, album, track and disc number of one song. The program saves this next to its copy of the song; the tags inside the audio file do not change.

## 4. Choose what to sync and check the forecast

On the page of the shuffle:

1. Tick playlists under **Sync selected playlists**. A song in several playlists is stored once.
2. Tick **Enable VoiceOver** if you want announcements, and pick a language. With **Automatic language**, Apple's engine picks one for each announcement.
3. Optionally tick **Convert higher bit rate songs to** and pick 128, 192 or 256 kbps AAC. Songs above that rate are converted for the shuffle only. New copies have 192 kbps at most, because Windows' encoder goes no higher.
4. Check **Storage after sync**. It follows every tick. If **Short by** appears below the bar, the songs do not fit: untick a playlist or choose a lower rate. Otherwise the sync stops before it writes anything.

> [!warning] Nothing ticked empties the shuffle
> If the library has playlists but none is ticked, **Apply & Sync** stays available and removes every song from the shuffle. The repository's documents do not mention this; it follows from the source code. Look at the ticks before you click.

## 5. Apply & Sync

Click **Apply & Sync** and leave the shuffle connected. The status bar shows each stage. Stages with nothing to do are skipped.

| Status bar | What happens |
|---|---|
| **Converting songs to AAC** | Copies are made on the PC. During this stage only, the button reads **Cancel**. Cancelling writes nothing to the shuffle, and finished copies are kept for the next sync |
| **Generating VoiceOver** | Missing announcements are made on the PC |
| **Saving transaction originals** | Files that will be replaced are kept on the PC for recovery |
| **Transferring files**, **Updating device databases**, **Removing files** | The shuffle is written. If it is nearly full, old files are removed first |
| **Sync complete** | The shuffle can be ejected |

After the conversion there is no way to cancel. Do not unplug the shuffle; let the sync finish. The program window stays open until then.

## 6. Eject

Click **Eject** and unplug the shuffle when the status bar says **Shuffle ejected**.

> [!warning] iTunes can undo your sync
> If iTunes is set to sync this shuffle, opening iTunes with the shuffle connected replaces what this program wrote. This happened during development. Keep iTunes closed while the shuffle is connected.

## Add songs without a full sync

Select songs and choose **Device → Add selected songs to shuffle…**, or drag them onto the shuffle in the sidebar. This starts at once, too. The songs appear in All Songs on the shuffle, and its playlists stay as they are. The next **Apply & Sync** removes them again unless they are in a ticked playlist.

## Recover an interrupted sync

If the cable was pulled or the PC lost power during a sync, connect the shuffle again, choose **Device → Recover interrupted sync…** and click **Recover**. The program puts the old files back, or finishes the deletions if the new databases were already complete. It refuses a new sync until then. Keep the `Cache` folder, because the recovery files are in it. For messages, see [Troubleshooting](project:ipod-shuffle-manager/troubleshooting).

## Keyboard shortcuts

| Keys | Action |
|---|---|
| Ctrl+O | Import songs; on a playlist page, add music to that playlist |
| Ctrl+Shift+N | New playlist |
| Ctrl+F | Search |
| Ctrl+I | Track info of the selected song |
| Alt+Up, Alt+Down | Move the selected songs in a playlist |
| Enter or double-click | Play the song on the PC |
| F2 | Rename the playlist selected in the sidebar |
| Del | Delete the selected songs, or the playlist selected in the sidebar |

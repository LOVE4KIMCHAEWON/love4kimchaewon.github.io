The release is a ZIP file with the program, its user guide and Apple's VoiceOver runtime. There is no setup program: extract the folder, start `iPodManager.exe`, and everything the program creates stays in that folder. You need a compiler only if you want to change the program.

## Requirements

| Item | Requirement |
|---|---|
| Windows | Windows 10 or 11, 64-bit (x64), with Media Foundation |
| Device | Fourth-generation iPod shuffle (2010) and its USB cable |
| Music | MP3 or AAC files, or an existing iTunes library |
| iTunes | Not required. The release includes the VoiceOver runtime |
| Administrator rights | Not required. Only Apple's optional VoiceOver installer asks for them |

## Download and verify

1. Open the [release page of v1.1.0](https://github.com/LOVE4KIMCHAEWON/ipod-shuffle-manager/releases/tag/v1.1.0) and download `iPodManager-v1.1.zip` (74,066,924 bytes).
2. Open PowerShell in the download folder and calculate the checksum:

   ```powershell
   Get-FileHash .\iPodManager-v1.1.zip -Algorithm SHA256
   ```

3. Compare the value under `Hash` with the published one. Capital and small letters do not matter:

   ```text title="SHA-256 of iPodManager-v1.1.zip"
   5751fd34603f6f3422abfb71aac7af370b2ab1771aed4b9eec6a71caf6f8d92a
   ```

If the values differ, delete the file and download it again. Do not start a copy that does not match.

> [!editor] Check added on this site
> The repository's guides do not describe this check. It is worth doing: the packaging script does not sign `iPodManager.exe`, so Windows cannot tell you who published the file and may warn about an unknown publisher.

## Extract and start

1. Extract the whole ZIP into a folder you can write to, on the PC or on a USB drive. Do not use the shuffle itself: the program refuses to work with a library on it.
2. Open the extracted `iPodManager` folder and start `iPodManager.exe`.
3. The interface is Chinese on a Chinese Windows and English otherwise. The **View** menu switches between English and Simplified Chinese.
4. As long as the library is empty, a start page is shown:
   - If the program finds an iTunes library in your Music folder, **Choose playlists to import** lists its playlists. iTunes and its files are not changed.
   - Otherwise, **Choose iTunes library…** opens an `.itl` or XML file.
   - **Import songs…** imports MP3 and AAC files directly.

The [User guide](project:ipod-shuffle-manager/user-guide) continues from here.

## What the folder contains

| Path | Contents |
|---|---|
| `iPodManager.exe` | The program |
| `README.md`, `THIRD_PARTY_NOTICES.txt` | The user guide of the package (English) and the notices of the components used |
| `VoiceOver` | Apple's speech engine, about 79 MB. `VoiceOver\Installer` holds Apple's official installer |
| `Library\Music` | Your songs as `Artist\Album\Track` |
| `Library\Playlists` | Your playlists as UTF-8 `.m3u8` files with relative paths |
| `Library\VoiceOver` | Generated announcements, reused until the text or the voice changes |
| `Cache` | Converted songs, song details, import reports, the record of what each shuffle holds, and the files an interrupted sync needs for recovery |
| `Backups` | Device backups made by earlier versions. This version writes none |
| `settings.json` | Language, window and sync settings, created on the first start |

> [!warning] Keep `Cache` while a sync waits for recovery
> `Cache` holds the recovery files. Delete it only while the program is closed and no interrupted sync is pending. The next sync then reads the song details again and converts songs again.

## Move to another PC

Close the program and copy the entire folder. Music, playlists, song details, announcements, converted songs, device records and settings come along. The paths inside the folder are relative, so the drive letter and the user name may change.

- A library that you moved elsewhere with **File → Library location…** has to be copied separately.
- The first sync after the move can send some songs again. The program recognises a song without a recorded checksum by its file times and IDs, and copying changes those.

## Build from source

The documented toolchain is CMake 3.20 or newer, Ninja, and LLVM-MinGW (x86_64, msvcrt). In PowerShell, set `$llvm` to the LLVM-MinGW `bin` directory, `$ninja` to the Ninja program, and `$cmake` to the CMake `bin` directory. Use forward slashes in the compiler paths. Then run in the repository folder:

```powershell
& "$cmake/cmake.exe" -S . -B build -G Ninja "-DCMAKE_MAKE_PROGRAM=$ninja" `
  "-DCMAKE_C_COMPILER=$llvm/clang.exe" "-DCMAKE_CXX_COMPILER=$llvm/clang++.exe" `
  "-DCMAKE_RC_COMPILER=$llvm/windres.exe" -DCMAKE_BUILD_TYPE=Release
& "$cmake/cmake.exe" --build build
& "$cmake/ctest.exe" --test-dir build --output-on-failure
```

The last command runs the tests. They use generated audio and an isolated simulated shuffle; the integration test also uses the Apple voice engine installed on the PC. To generate announcements, a program you built yourself needs the `VoiceOver` folder of the release next to it, or the kit that iTunes installs.

> [!editor] Compiler named in older documents
> The specification in the repository names MSVC, and `CMakeLists.txt` still has branches for it. The README and the recorded builds use LLVM-MinGW, so this page does too.

### Try it without a shuffle

Two options start the program with a separate library and a folder in place of the device:

```text
iPodManager.exe --root <library-directory> --simulate <existing-simulation-directory>
```

`--root` also moves `settings.json` and `Cache` to that directory. The simulation directory must already exist, on a fixed local disk and not at the root of a drive.

### Build the release package

```powershell
powershell -NoProfile -File tools/package.ps1
```

The script builds `dist/iPodManager` and `dist/iPodManager-v1.1.zip`, and checks the Apple and Microsoft signatures and the hash of Apple's installer on the way.

> [!editor] It does not run in a fresh clone
> The script expects LLVM-MinGW, CMake and Ninja in fixed folders that Git ignores. It also needs the VoiceOver runtime from a PC where the kit is installed. Provide both, or change the paths at the top of the script, before you run it.

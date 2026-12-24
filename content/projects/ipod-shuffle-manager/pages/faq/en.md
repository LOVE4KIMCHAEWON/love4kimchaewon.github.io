These questions cover requirements for using a fourth-generation iPod shuffle, synchronization behaviour and library migration. The troubleshooting guide provides additional help with connection and sync errors.

## Does it need iTunes?

The Windows application manages an existing, supported fourth-generation shuffle independently of iTunes. It can read an iTunes library, but it does not need iTunes to import ordinary MP3 or AAC files or to perform sync. A newly restored or empty shuffle must first have the required Apple databases. Refer to [Device compatibility](project:ipod-shuffle-manager/device-compatibility).

## Will synchronization preserve everything already on the shuffle?

The selected playlists on the PC are the desired device contents. Sync removes device tracks outside that selection. Import any music that you want to keep before applying sync. Version 1.1.0 does not create a complete device backup. Its journal addresses interrupted transactions; it does not undo a successful synchronization. The [User guide](project:ipod-shuffle-manager/user-guide) gives the order of operations.

## Why do some older synchronized AAC tracks fail to play?

The shipped repair concerns the sample-count fields stored in the shuffle database. Earlier output could declare a duration that extended past the final AAC frame, resulting in skipped tracks. [Architecture](project:ipod-shuffle-manager/architecture) discusses the measured device behaviour and the correction in 1.1.0.

## Can I copy the program and library to another PC?

Close the program and copy its complete portable folder. If the library lives elsewhere, copy that folder too and choose it in the application's library location setting. Preserve cache files if sync recovery is pending.

## Can I manage a different iPod model?

The repository targets USB ID `05AC:1303` (fourth-generation shuffle), and its acceptance record concerns that model. Other iPods require separate device and database support.

## Where are the source and release files?

Use the [repository](https://github.com/LOVE4KIMCHAEWON/ipod-shuffle-manager) and [Installation](project:ipod-shuffle-manager/installation). The installation page records the release ZIP, its SHA-256 and the actual source-build toolchain.

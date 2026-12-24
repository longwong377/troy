# Putting Kleos on Steam

What is ready, and what only the owner of the Steamworks account can do.

## Ready

- `npm run package` makes `release/win-unpacked` (start `KLEOS.exe`) and `release/linux-unpacked` (start `kleos`), about 300 MB each. Nothing needs installing.
- The game runs offline. It blocks every web request, opens no accounts, and collects nothing.
- Saves are plain files, written beside and swapped in, with the last good one kept.
- Full screen from the start; `--windowed` starts it in a window, and `F11` or `Alt+Enter` changes over.
- Keyboard and mouse, or a gamepad throughout. Every key and pad button can be changed.
- Licences are in the `licences` folder beside the game, with Electron's and Chromium's own.

## Steamworks settings

| Where | What to enter |
|---|---|
| Launch options, Windows 64-bit | `KLEOS.exe` |
| Launch options, Linux 64-bit | `kleos` |
| Steam Cloud, Windows root | `WinAppDataRoaming`, folder `Kleos/saves`, pattern `*.json` |
| Steam Cloud, Linux override | `LinuxXdgConfigHome`, same folder |
| Steam Cloud quota | 64 MB and 10 files |
| Controller support | Full |

`settings.json` travels with the save. To keep each computer's graphics settings to itself, use the pattern `save.json` instead.

One depot for each system, with the content root set to its folder:

```
"DepotBuild" { "DepotID" "<depot>" "FileMapping" { "LocalPath" "*" "DepotPath" "." "Recursive" "1" } }
```

## Only the owner can do these

1. Open a Steamworks account and pay the app fee.
2. Fill in the store page: capsule pictures, at least five screenshots, a trailer.
3. Answer the content survey. The game has frequent strong violence, blood, dismemberment and executions, which can be reduced or turned off; there is no sexual content. Under AI-generated content, say that code, text and art were made with AI tools.
4. Buy a code-signing certificate, or accept that Windows may warn people who start the game outside Steam.
5. Play it on real computers. Everything so far was tested by software rendering, without a graphics card: frame rate, controllers, monitors, sound by ear and the Steam Deck have not been tried.
6. Send the build and the page for Valve's review.

## Not there

- No achievements and no Steam overlay hooks: the game does not use the Steam SDK.
- No macOS build. It needs a Mac to sign.
- English only.

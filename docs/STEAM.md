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

## Achievements

The game keeps 33 honours of its own in the save and shows them on the title page. To pass them on to Steam:

1. In Steamworks, make one achievement for each row below, with the first column as its API name.
2. In an empty folder run `npm install steamworks.js`, and copy `node_modules/steamworks.js` into each build, beside `KLEOS.exe` or `kleos`.
3. Put a file `steam_appid.txt` beside it with the app's number in it.

Without these the game still runs, and keeps the honours to itself. This has been written but not tried against Steam, which needs an app number.

| API name | Name | Description |
|---|---|---|
| `lesson` | Ten things | Learn what Arneus has to teach. |
| `first_blood` | Somebody’s son | Kill a man. |
| `hundred` | The names run together | Kill a hundred. |
| `thousand` | The river complains | Kill a thousand. |
| `fallen` | Who comes next | Die, and be somebody else. |
| `answer` | That one | Turn a blow and kill with the answer. |
| `answers` | A conversation | Do it five times in one life’s telling. |
| `leap` | From above | Kill a man out of a leap. |
| `throw` | It flew, and was glad | Kill a man with something thrown. |
| `shot` | A long way off | Kill a man with an arrow. |
| `hands` | Nothing in them | Kill a man with your bare hands. |
| `rim` | What a shield is for | Kill a man with your shield. |
| `mercy` | He was somebody’s guest once | Let a man live who had given up. |
| `mercies` | Enough | Let three men live in one day. |
| `duel` | Between the lines | Win a fight that both hosts stopped to watch. |
| `glory` | Aristeia | Have your hour. |
| `body` | Not to the dogs | Bring a friend’s body back. |
| `host` | They ran | Break a host in the open field. |
| `whole` | One man, one morning | Win a battle without dying in it. |
| `ten` | Whoever comes next | Win five single combats, one after another. |
| `hard` | Without a god | Win a battle at one of the three hardest settings. |
| `wine` | Everyone has a story | Speak with twelve different people. |
| `look` | Things left lying | Look closely at twenty things. |
| `contest` | For the dead man’s sake | Win a race or a contest. |
| `shelf` | A shelf of them | Keep ten jars. |
| `sand` | Over the side | Sing of the landing. |
| `armour` | It fitted him | Sing of the borrowed armour. |
| `gate` | Three times round | Sing of the gate. |
| `king` | The old man’s hands | Sing of the king who came at night. |
| `horse` | It was hollow | Sing of the horse. |
| `all` | The whole song | Sing every part of it. |
| `both` | From both sides of the wall | See the city fall from inside, and from outside. |
| `war` | Ten days of it | Live through ten days of the long war. |

## Only the owner can do these

1. Open a Steamworks account and pay the app fee.
2. Fill in the store page: capsule pictures, at least five screenshots, a trailer.
3. Answer the content survey. The game has frequent strong violence, blood, dismemberment and executions, which can be reduced or turned off; there is no sexual content. Under AI-generated content, say that code, text and art were made with AI tools.
4. Buy a code-signing certificate, or accept that Windows may warn people who start the game outside Steam.
5. Play it on real computers. Everything so far was tested by software rendering, without a graphics card: frame rate, controllers, monitors, sound by ear and the Steam Deck have not been tried.
6. Send the build and the page for Valve's review.

## Not there

- Nothing else of the Steam SDK: no overlay hooks, no leaderboards, no Workshop.
- No macOS build. It needs a Mac to sign.
- English only.

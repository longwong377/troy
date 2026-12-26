# Where the work stands

Branch `claude/laughing-newton-qqalte`. Everything is committed there. Read `README.md`, `docs/DESIGN.md` and `docs/STEAM.md` first.

## House rules for the code
- TypeScript, three.js, Vite. Dense long lines; comments tell you why, in plain sentences. `//` in the middle of a long line swallows the rest of it: use `/* */`. No backticks inside GLSL strings.
- World: ships to city is +x. Side 0 is Achaean, 1 is Trojan. Yaw `PI/2` faces the city.
- Everything is made by hand, by our own code. No outside models and no photos. The two exceptions are the recorded human motion (`motion.bin`) and the lettering (GFS Neohellenic).
- The game is called Kleos.

## Test tools (`tools/check`)
Set up once: `mkdir -p /tmp/kleos/av && cp -r tools/check/* /tmp/kleos/ && bash /tmp/kleos/r5/freeze.sh`
`freeze.sh` copies the tree to `/tmp/kleos/live` and serves it on port 5182; run it again after each change. There is no graphics card, so pictures take 20 to 50 seconds each. Run two or three browsers at a time at most, and wrap them in `timeout 117`.
- `great.mjs '[["pen",0,"argive","night"]]' 62 g` : a bot plays one of the great days
- `pp.mjs OUT low|medium|high JOBS.json` : own pictures (`av/x` style prefix; jobs have n, hour, cam, fov, steps, pic, pre). Walk doors are `ships` and `gate`
- `keepopen.mjs medium` once in the background, then `shoot.mjs OUT x JOBS.json` : the same pictures without the minute of loading each time. Restart it after `freeze.sh`
- `r5/eps2.mjs "episode beat"` (env `REAL=60000`) : a bot plays the Song; `peek.mjs episode beatIndex secs` says where it is stuck; `tell.mjs` photographs a beat
- `wage.mjs`, `train.mjs`, `exits.mjs`, `pg.mjs` : the Long War, the Masters, leaving each mode, menu pages
- `m/stack.py OUT.png COLS files…` : contact sheet. `ed.py` : safe text replacement for the long lines
- `bench.mjs arms n=16` and `bench.mjs hands n=10` : no browser, two processes, a minute: every arm against every other, and hands of several qualities at each difficulty (`natures=good,fox,parrot`: `fox` lies now and then, `parrot` has one trick)
- `trials.mjs all n=2` : no browser: the Masters' trials, taken by hands that have read what is asked
- Tests: `node --test` on `tests/*.test.ts` in halves, and `war.sh` for the war tests

## Half done: six great days in the Long War (`src/game/greatdays.ts`)
Days that come once in a war. Words are in `GREAT_DAYS` in `lore/war.ts`; `greatOf` in `longwar.ts` decides which day; they also run through `field({job})`.
- `thirty`: played to a win by the bot, about 70 s.
- `truce`: played to a win both ways of holding it, and the broken-truce path was reached.
- `tower`: win reached from both sides before the last retune (start 180, faster push, slower fire for the Trojan player). Replay it. It looks good.
- `pen`: works, but the bot lost it; since then the freed people are tougher, the gap is wider and the reach longer. Replay both sides.
- `dark`: plays through, and the eclipse looks good.
- `grass`: plays through, but after the fire line was thickened a picture showed no flames where the line should be. Find out why (`g.fx.fires.list`, kind `house`, `r === 9`). Check that the scorched ground shows and is large enough.
- Not done: a test for `greatOf` and the texts, `AGAIN` lines are not needed, README does not mention them, the days are not offered in the Field of Ares yet.

## Not checked since the last full test run
Only the type check and the lore and saga tests (21 pass) have been run on this work. Still to do: war tests, the other tests, shader and cost check, build, smoke test, the "It's still going on" page, resuming the last night, the lesson's leash, the duel camera, smoke plumes, the camp picture, Hector unhelmed with his own hair, the daily morning in a browser.

## Next, in order
1. Finish the great days as above, run every test, build.
2. The published playable build is old and stops when a mode is left. That is fixed here, so it needs replacing.
3. Content: a middle act for `last_sack`; three choices that truly split the Song; `Get another shield` in Until Dark; the Landing's last beat by hand.
4. Release faults: hide `window.game` in production; the pause text in `lore/ui.ts` that explains killing beaten men while walking; plain subtitles under poetic menu lines; repackage the desktop build.
5. Art, worst first: cropped hair still looks carved, lock tips and hero hair cuts, townspeople's clothes breaking up (`gear/armour.ts` chiton offset, carry pose only with a load), army height and pose variety, raised spears behind, camp ground and puddles, palace fresco resolution, idle spears through shields, scale armour squeezed at the spine, pyramid pebbles, the man on the palace hearth, burial mounds like cement, storm highlights, blood, thin flames.
6. Combat: no shield-side camera in finishers, crowd fade near the lens in ring duels. Look at two new things in a browser, since they were made without one: a man leaning after a blow that never came (`Brain.leans`), and the bronze catching fire at five on the beat (`m.full` in `effects.ts`). How lies work: a blow called off, or sent the other way, once a skilled man has gone to meet it (`Brain.shown`); he remembers (`wise`), it fades, honest blows help it fade. Of the Masters, the third trials of Achilles, Hector, Sarpedon and Penthesilea are meant to be hard.
7. Then a new panel of four adversarial reviewers: combat, content, art, whole experience. The bar is 9/10 on every aspect.

Last scores: combat 6.5, content 4 (before the later additions), art 6.8 (faces and hair 5.5), experience 5, about 7.5 once the stops were fixed.

Only the owner can do: the Steamworks account and fee, store page, ratings survey, code signing, tests on real hardware, recorded voices and music.

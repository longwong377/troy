# Where the work stands

**All text follows `docs/WRITING.md`** (serious war film, clear on the first reading, no jokes). It replaces any older note on voice.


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

- `turn.mjs '[["wood",0,"argive","runner"]]' secs good` : a bot plays the second half of a day
- `night.mjs`, `games.mjs`, `ground.mjs`, `bandpages.mjs` : the night before, the games for the dead, ground that remembers, the pages of the eight. Each says at its top what it takes. A dev page doesn't redraw by itself once `g.frame` has been replaced: step it before a picture, or the picture is an old one

## What the Long War is made of now
- `greatdays.ts`: six days that come once in a war. They can be played from the Field of Ares too, and on the Same Morning now and then.
- `turns.ts`: ten second halves. A small job that is done may turn into something else; losing that half doesn't lose the day.
- `band.ts`: the eight at your fire, twelve habits, trust, four come along; a fallen one can be raised or carried; any of them can be who you are next.
- `before.ts`: the night before, six works on two of the battlefields' needs, with an alarm. `outing()` is the way to put any small walk or contest between two pages of the war.
- `evenings.ts`: what is said to the singer (three of one kind and it becomes what you are called), prisoners, and games for whoever of yours has died.
- `land.ts`: posts, graves, stakes and burnt patches stay on the ground they were left on, by ground id.
- `knacks.ts`: twenty-four techniques, three deep, in `save.hands`; they hang on the fight's hooks and are switched off by `mode.level` (Masters, lesson, the Same Morning).

- `chariot.ts`, `cars.ts`: a car with two horses (`Gait` is how it goes, without a picture, and is what the tests try; `Car` draws it, carries its two people and rides others down). `Raider` is somebody else's car, `Aboard` the player's in a battle, `carRace` the race round two posts, which is the mode The Turning Post and one of the games for the dead. The Day of the Cars is a great day.
- `other.ts`, `lore/other.ts`: five parts of the Song told by whoever stood opposite, open once the part itself has been sung.
- `cars.mjs race|day [side]`, `others.mjs id[:from[:choice]]` in `tools/check` play them.

## The thirteen
- `ai/heroes.ts` is all of it in one table: three ways of fighting each, what he does with his hands between them, and the named phrases with what undoes them. `lore/tells.ts` says the same to the player, once each, after it has hurt him. `Brain.breathe` is the break; `War.undo` is what a right answer gets.
- There is no cap on a blow any more, except that none goes past the next notch in his bar. A hero with his feet under him rides a blow (`ride`), and what he rides comes off his balance, which can be seen. Alone with somebody (`Fighter.ring`) he and the player are both good for longer: `GRIT` and `MARROW`. Among many men he only shouts and changes his phrases, once. In the Masters' trials he keeps all his arms.
- `bench.mjs hands` with `foes=` is what they were set by: about 45 s on Hero for a good hand.

## The days that can go either way
- `docs/SANDBOX.md` says which and why. `momentkit.ts` is what they're made of, `moments.ts`, `momentsb.ts`, `momentsc.ts` and `momentsd.ts` are the days, `lore/moments.ts` the council's words (`MOMENT_DAYS`) and what's said afterwards by both sides (`OUTCOMES`). A new one needs both, an entry with `ends`, `alone` and `does`, and an id that no other day has. `tests/moments.test.ts` holds it to that.
- `tools/check/great.mjs '[["id",0,"argive","noon"]]' 110 g` has a bot play one; `tools/check/click.mjs OUT '{"war":{},"steps":["button"]}'` opens the Long War in any state and presses its buttons.
- `tools/check/matter.mjs OUT mares|offer_|storm id side [port] [secs]` plays one of the small evening scenes and takes pictures.

## Not checked
Shader and cost at every quality, the "It's still going on" page, resuming the last night, the lesson's leash, the duel camera, smoke plumes, the camp picture, Hector unhelmed with his own hair, the daily morning in a browser, Until Dark with errands in a browser, and how fast the techniques come in real play.

## Next, in order
1. Content still wanted: more for prisoners to do, more parts told by the other one.
2. Art, worst first: shields hide faces; army pose and height variety; the carrier's hand not on the jar; raised spears behind; camp ground and puddles; palace fresco resolution; idle spears through shields; scale armour squeezed at the spine; pyramid pebbles; the man on the palace hearth; burial mounds like cement; storm highlights; blood; thin flames.
3. Combat: no shield-side camera in finishers, crowd fade near the lens in ring duels. Look at two new things in a browser, since they were made without one: a man leaning after a blow that never came (`Brain.leans`), and the bronze catching fire at five on the beat (`m.full` in `effects.ts`). How lies work: a blow called off, or sent the other way, once a skilled man has gone to meet it (`Brain.shown`); he remembers (`wise`), it fades, honest blows help it fade. Of the Masters, the third trials of Achilles, Hector, Sarpedon and Penthesilea are meant to be hard.
4. Then a new panel of four adversarial reviewers: combat, content, art, whole experience. The bar is 9/10 on every aspect.
5. Repackage the desktop build.

Last scores: combat 6.5, content about 5 (before the additions above), art 6.8, experience 5, about 7.5 once the stops were fixed.

Only the owner can do: the Steamworks account and fee, store page, ratings survey, code signing, tests on real hardware, recorded voices and music.

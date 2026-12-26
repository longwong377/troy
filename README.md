# Kleos

A third-person action game about the tenth year of the war. You are a common soldier, or one of the great names, on either side of the wall. When you die you become the next man in the line, and what you did is painted on a jar and put into a song.

It runs in a browser (WebGL 2), or in a window of its own. There are no image or sound files: textures are baked by shaders while it loads, the armour, ships and city are modelled in code, and every sound is synthesised.

## Play

```bash
npm install
npm run dev        # then open the address it prints
```

| | |
|---|---|
| `npm run build` | production files in `dist/`, which any static web server can serve |
| `npm run desktop` | the same in its own window (Electron); `F11` leaves full screen |
| `npm run package` | unpacked Windows and Linux builds in `release/`, for Steam depots (see `docs/STEAM.md`) |
| `npm run check` | types |
| `npm test` | the lore, and the fight without a screen |

It needs Node 22.18 or later, and a graphics card from the last eight years or so.

## The fight in ten lines

- **Strike** with the left button; the cut goes the way your hand is moving. Hold it back for weight, and flick while holding to change its line.
- **Wheel up** thrusts, **wheel down** comes over the top. So do **2** and **3**, and the two side buttons.
- **Guard** with the right button, and lean it with the mouse. Raise it at the last moment and his arm is thrown wide; answer at once.
- Strikes let go **on the beat** of the last one come faster and cost less.
- Bronze stops what it covers. Look for the throat, the armpit and the thigh.
- **Kick** a shield, a knee, or a man on some stairs.
- **E** over a beaten man ends him. Walk away, and it doesn't, and he may remember.
- **Hold H** to bind a wound. **Tab** gathers the men near you; again, and they go in. **T** is a shout.
- What dead men wore, you can wear.
- **M** opens the map; in a battle it shows both hosts.
- **W A S D** walk, and the **arrow keys** look, for a hand without a mouse. A pad works everywhere.
- All keys can be changed. Pads and touch screens work.

## What there is

- **The Song**: eighteen parts, from the landing to the night of the horse, from both sides. What you choose in one part is heard of again in a later one. Five of them can also be heard from whoever was standing opposite.
- **The Long War**: a campaign of days, with councils, bread, walls, ships, omens and wounds that last, and seven ways to end. Eight people share your fire, and four of them come along. The night before a battle you can go out and do something about it; a small job can turn into another in the middle; six days come only once in a war. In the evening there is the singer to be told, a prisoner to be seen about, and games for whoever has died. What was left on a battlefield is still there the next time.
- **What your hands know**: twenty-four techniques that are learned by doing them, and kept from one life to the next.
- **The Turning Post**: a chariot race, twice round. In the Long War there’s a day when all the cars come out, and you fight from one.
- **The Masters**: thirty-nine trials. **The Same Morning**: one field a day, the same for everybody.
- **Single Combat**, **One Battle** on six grounds at seven hours, or **until dark**: one day in four stages, from the ships to the wall, wherever the line goes, **The Lesson**, and **An Hour of Peace** in the camp or the city.

## Where things are

`src/combat` blades, armour, wounds, executions · `src/physics` bodies and ropes · `src/ai` men, bands, armies, ways through streets · `src/character` skinning, motion, gear · `src/render` sky, light, post · `src/world` land, sea, camp, Troy · `src/audio` the synthesiser and the score · `src/game` modes, stories, campaign, words · `src/ui` pages, screen furniture, jars · `docs/DESIGN.md` why it is as it is.

## Credits

- Bodies and faces: sculpted for this game by its own code in `tools/human`, run in Blender's Python.
- Motion: the data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. Motion description from dm_control (Apache-2.0).
- Letters: GFS Neohellenic, Greek Font Society (SIL Open Font License).
- [three.js](https://threejs.org) (MIT).

The story is Homer's and everybody's. No words, music, pictures or names were taken from any film.

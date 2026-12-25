# KLEOS — The Siege of Troy

*Kleos: the glory of being remembered in song.*

A browser-native third-person melee game about the ten-year siege: common soldiers and heroes, both sides of the wall.
Three.js / WebGL2, custom shaders, custom physics, no other runtime dependencies. All sound is synthesised, all
textures are baked by shaders at load, every piece of armour is modelled in code over scanned-quality bodies.

## Pillars

1. **The blade goes where you send it.** Continuous swing angles, real arcs, real contact. Armour stops what it covers.
2. **Everyone has a name.** The man you kill had a father and a town. When you die you become the next man in the line.
3. **If Homer has an epithet for it, the renderer has a feature for it.** Rosy-fingered dawn, wine-dark sea,
   well-greaved Achaeans, windy Ilion, bronze that flashes to heaven, darkness that covers the eyes.
4. **At the moment of glory, life becomes art.** Aristeia turns the screen into black-figure vase painting. Every run
   ends as an amphora with your deeds on it, and a generated epic poem.
5. **Peace is part of war.** Fire circles, funeral games, a city to walk, things to pick up and look at.

## Aesthetic

Bone limestone, ochre dust, sun-gold bronze, wine-blue sea, crimson cloaks, Myrmidon black, Trojan lapis, Achaean
madder red. Low sun, long shadows, dust in the light. Interface in black glaze and terracotta with meander borders;
serif capitals; never neon, never sci-fi. Grounded and tactile: worn edges, dents, stains, patched cloth.
Tone of all writing: spare, concrete, Homeric in image but plain in word. No jokes about modern things, no
pseudo-archaic "thee/thou". Nothing quoted from modern translations or from any film.

## World (metres; +X east to Troy and dawn, −X west to the sea and sunset, −Z north, +Z south, +Y up)

| place | where |
|---|---|
| sea | x < −430, level y = 0 |
| beach | x −430 … −380 |
| Achaean camp | x −380 … −240, ships drawn up on the sand along the shoreline, z −330 … 330 |
| camp palisade and ditch | x ≈ −235, gate at z = 0 |
| plain, Scamander with two fords | x −230 … 280, river near x ≈ −90 |
| Troy | walls: see `src/world/layout.ts`; Scaean Gate faces west at the end of the plain road |
| citadel | palace of Priam, temple of Athena, on the hilltop |

One seamless world is shared by all modes.

## Modules

| folder | what |
|---|---|
| `src/core` | maths, BVH, asset loading |
| `src/render` | sky, shadows, post, view, shared GLSL (`globals.ts`) |
| `src/character` | bodies, armour, weapons, character shader, animation |
| `src/physics` | rigid bodies, ragdolls, ropes |
| `src/combat` | weapons' data, hits, armour model |
| `src/ai` | duel brains, armies, crowds |
| `src/world` | layout, solids, builder, textures, terrain, sea, city, camp |
| `src/audio` | synthesised sound and music |
| `src/game` | modes, lore, poem, vase, progression |
| `src/ui` | menus, HUD |
| `src/dev`, `lab.html`, `tools/shot.mjs` | test bench and headless screenshots |

Code style: TypeScript with `erasableSyntaxOnly` (no enums, no parameter properties, no namespaces), explicit `.ts`
import extensions, `import type` for types, dense but readable; comments only where they say something the code does not.

Bodies and faces are sculpted by our own code, in `tools/human`.

## Credits

Motion: "The data used in this project was obtained from mocap.cs.cmu.edu. The database
was created with funding from NSF EIA-0196217."; dm_control (Apache-2.0) for the motion description.

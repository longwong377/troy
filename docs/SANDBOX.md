# The war that can go another way

What the owner asked for (December): every great moment of the siege playable from both sides, in the full combat, able to go either way, and remembered afterwards; a city and a camp where violence is real; raids, captives, executions, trophies; many ways to play.

## Rules
- A moment is not a scene with an ending. It is a place, two sides, and several ways for it to come out. Every way leaves a **fact** in the war (`WarState.facts`), and facts change later days: who is alive, who comes, what is offered, what people say.
- If it can be killed in the poem it can be saved here, and the other way about.
- Children can't be harmed, and there is no sexual violence, in play or in the words. Everything else that war does is shown for what it is, and people remember who did it.
- Co-op and versus wait until after release.

## Order
1. `moments.ts`: the engine, and the moments, in the Long War and from the Field of Ares.
2. Violence in the walks: witnesses, guards, crimes, mercy.
3. Raids, captives, executions, trophies.
4. The moments that have no stage yet.
5. More ways to begin, and to end.

## The forty, and where each stands
S = in the Song, with the poem's ending. O = also from the other side. M = a day of the Long War that can go either way (`moments*.ts`). – = nothing yet.
1 landing S O · 2 Cycnus M · 3 embassy M · 4 town raids M · 5 Troilus M · 6 plague M · 7 rush for the ships M · 8 Paris and Menelaus S M · 9 broken truce M (`sworn`) · 10 Diomedes M · 11 Glaucus M · 12 farewell M (`gateside`; the child stays at home) · 13 Hector and Ajax S M (`dusk`) · 14 Teucer and Ajax M · 15 watchfires M (`fires`) · 16 night raid S O M · 17 Odysseus surrounded M · 18 storming the wall M (`breach`) · 19 fire at the ships S O M · 20 false Achilles S M · 21 over the body M (`tug`) · 22 the scream M (`shout`) · 23 Asteropaeus M · 24 river S M (`flood`) · 25 Agenor M · 26 Achilles and Hector S O M · 27 Priam S M · 28 games S, and prisoners at a grave (`justice.ts`) · 29 Penthesilea S M · 30 Memnon S M · 31 Achilles' death S M · 32 the armour S M · 33 Philoctetes S M · 34 Palladium S M · 35 horse S O, and the gift M (`gift`) · 36 gates S O M (`lasthours.ts`) · 37 stolen armour M · 38 palace S O M (the doors, the altar) · 39 Aeneas S O M (the street) · 40 voyage: `voyage.ts` told and chosen, `storm.ts` by hand

## The rest of it
- Violence in the walks, and what it does to the war: `verdict.ts`. Prisoners, the rope, heads: `justice.ts`. Who he was before the first day, and who takes it up when he's dead (`takeUp`): `origins.ts`. The way home: `voyage.ts`, by what he did.
- The last night can go either way, from both sides: gate, doors, altar, street (`lasthours.ts`).
- Heroes act on what they want and what they hold against each other (`motives.ts`); some of those evenings are played (`matters.ts`, `tools/check/matter.mjs`).
- The men you kill have brothers and fathers, and the ones you spare have memories (`owed.ts`): they turn up on the field days later, by name.
- Custom battles with rules (`field.ts`: one blow, no quarter, last man, waves, a grudge, odds, who's there by name).
- Fire goes from house to house by itself, downwind first, and roofs come down (`wildfire.ts`: the town raid, and the street on the last night). A roof that's smoking can be wetted.
- Not there yet: Hector and Paris' evening as play, the beacon and the hall on the voyage as play, an engineer's siege, co-op and versus (after release).

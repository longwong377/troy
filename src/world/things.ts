// Agreed names for things the builders place, the writers describe and the game reacts to.
// Builders: b.mark('inspect', x, y, z, yaw, { id }) at eye-catching height; b.mark('npc', x, y, z, yaw, { role }) at the feet.

/** Objects the player can stop and look at. place: 'camp' | 'troy' | 'plain'. */
export const THINGS = {
  // the Achaean camp
  ship_prow: ['camp', 'painted eye on the prow of a black ship'], oar_bench: ['camp', 'rowing bench with names cut into it'], song_fire: ['camp', 'the fire circle where the singer sits'], forge: ['camp', 'field forge, tongs, a half-made spearhead'],
  whetstone: ['camp', 'grindstone worn into a saddle'], altar_shore: ['camp', 'driftwood and stone altar facing the sea'], pyre: ['camp', 'stacked pine for the dead, coins laid ready'], knucklebones: ['camp', 'a game left in the sand'],
  council_table: ['camp', 'sand table: pebbles for ships, a clay ring for the wall'], shield_rack: ['camp', 'shields of men who no longer need them'], captive_loom: ['camp', 'an upright loom in a tent, foreign pattern half woven'], healer_bench: ['camp', 'bronze probes, fig sap, linen, an arrowhead in a dish'],
  grain_jars: ['camp', 'nearly empty grain jars with tally marks'], horse_lines: ['camp', 'horses tethered on trampled ground'], chariot: ['camp', 'light chariot, wicker floor, one wheel off'], dead_helmet: ['camp', 'a split helmet on a spear above a mound'], krater: ['camp', 'great wine bowl, cracked and riveted'],
  lyre: ['camp', 'a prize lyre with a silver crossbar'], tripod_prize: ['camp', 'bronze tripod, spoils of a sacked town'], plague_arrows: ['camp', 'a bundle of arrows nobody will touch, tied with wool'], tally_post: ['camp', 'nine winters notched into a mast stump'], horse_frame: ['camp', 'huge timbers under sailcloth at the far end of the ships'],
  // the plain
  tomb_ilos: ['plain', 'old barrow with a leaning column'], fig_tree: ['plain', 'wild fig on the windy rise below the wall'], ford_stone: ['plain', 'boundary stone at the Scamander ford'], thymbra_shrine: ['plain', 'small shrine of Apollo, doors broken, statue without a head'], wreck_chariot: ['plain', 'wrecked chariot, last week or last year'], lone_olive: ['plain', 'an olive hacked for firewood, shooting green again'],
  // Troy
  scaean_gate: ['troy', 'the Scaean Gate from inside, bar as thick as a man'], great_tower: ['troy', 'parapet where the old men sit and watch'], alarm_bell: ['troy', 'bronze alarm bell on the seaward tower'], siege_stones: ['troy', 'throwing stones piled on the wall walk'], palladion: ['troy', 'old olive-wood image of Athena in her temple'], throne: ['troy', 'the throne of Priam'],
  helen_loom: ['troy', 'a great web on a loom: the war itself, in purple'], hector_arms: ['troy', 'an armour stand by a cradle'], toy_horse: ['troy', 'a wheeled clay horse on a doorstep'], fountain: ['troy', 'spring house with a worn lip'], wash_troughs: ['troy', 'stone washing troughs outside the wall, dry leaves in them'], market_scales: ['troy', 'merchant’s scales and weights shaped like ducks'],
  potters_kiln: ['troy', 'potter’s yard, wheel, unfired jars'], ship_fresco: ['troy', 'wall painting of ships and dolphins'], omen_basin: ['troy', 'bowl of dark water in Cassandra’s room'], pithoi: ['troy', 'storage jars sunk to their necks in house floors'], tunnel_mouth: ['troy', 'low door behind the cistern'], apollo_tripod: ['troy', 'Apollo’s tripod and laurel'], ilion_oak: ['troy', 'the oak of Zeus by the gate'], names_wall: ['troy', 'names of the dead scratched on plaster'], treasury: ['troy', 'emptying treasury: gaps on the shelves'],
} as const satisfies Record<string, readonly ['camp' | 'troy' | 'plain', string]>;
export type Thing = keyof typeof THINGS;

/** People with something to say. */
export const ROLES = {
  singer: 'camp', smith: 'camp', healer: 'camp', seer: 'camp', cook: 'camp', shipwright: 'camp', groom: 'camp', captive: 'camp', veteran: 'camp', recruit: 'camp', dicer: 'camp', wrestler: 'camp', sentry: 'camp', high_king: 'camp', old_king: 'camp', quartermaster: 'camp', digger: 'camp',
  gate_guard: 'troy', wall_guard: 'troy', old_man_wall: 'troy', cloth_seller: 'troy', fishwife: 'troy', potter: 'troy', baker: 'troy', washerwoman: 'troy', weaver: 'troy', priestess: 'troy', beggar: 'troy', horse_tamer: 'troy', ally_lycian: 'troy', ally_thracian: 'troy', piper: 'troy', widow: 'troy', king_priam: 'troy', helen: 'troy', andromache: 'troy', cassandra: 'troy', armourer: 'troy',
} as const;
export type Role = keyof typeof ROLES;
/** Nameless people filling the place: b.mark('idle', x, y, z, yaw, { pose }) */
export const IDLE_POSES = ['stand', 'talk', 'sit', 'ground', 'lean', 'squat', 'work', 'carry', 'sleep', 'warm'] as const;
/** Other marks: 'fire' cooking or watch fires; 'spar' centre of a practice ring; 'range' archery butt (yaw = shooting direction, stand at the mark; data.dist);
 *  'race' start line; 'cloth_line'; 'ladder' foot of a siege ladder place on the outer wall; 'rampart' wall-walk standing places for defenders facing out;
 *  'spawn' {side, name}; 'horse' a tethered horse; 'dog'. */
export const MARKS = ['inspect', 'npc', 'idle', 'fire', 'spar', 'range', 'race', 'ladder', 'rampart', 'spawn', 'horse', 'dog'] as const;

// Who everyone is: names, fathers, towns, and the thirteen whose names were already known.
// Contingents and towns follow the Catalogue of Ships and the roll of Troy’s allies; most names are attested in the epics, on vases or on stones.
import type { Deed, DeedKind, Person, Side } from '../deeds.ts';
import type { Rng } from '../../core/math.ts';
import { pro, YOU, type Pro } from './grammar.ts';

const W = (s: string): readonly string[] => s.trim().split(/\s+/);
const POOLS = {
  achaean: W(`Acastus Admetus Aegialeus Aegimius Aesymnus Agasthenes Agelaus Aglaus Alcandrus Alcimenes Alcmaon Alector Alexanor Amarynceus Amphidamas Amphilytus Amphion Amphius Ancaeus Anthas Antimenes Aphareus Areilycus Areithous Arestor Argeus Aristaeus Aristomachus Asaeus Astylus Athamas Automenes Autonous Axion Bias Boethous Broteas Caeneus Capaneus Ceyx Cleobulus Cleodaeus Cleomenes Copreus Coronus Creon Crethon Cteatus Deileon Deiochus Deion Deipylus Deipyrus Demoptolemus Dexamenus Dexius Diocles Diores Dolops Doryclus Dryas Echemus Echion Echius Eioneus Epochus Erginus Euaemon Euchenor Eumolpus Euneus Euphemus Euphetes Eupolemus Euryalus Eurydamas Eurymachus Eurymedon Eurypylus Eurytus Evenus Exadius Gorgasus Halesus Harpalycus Hippalcimus Hippasus Hippomenes Hipponous Hippotes Hopleus Hylas Hyllus Hypeirochus Hyperes Idas Idmon Iolaus Iphiclus Iphinous Iphitus Itymoneus Laodocus Learchus Leucippus Lycomedes Lycophontes Lynceus Mantius Mecisteus Medon Melampus Melanion Menesthes Menoetes Mentes Molossus Mulius Myles Nauplius Nisus Oecles Oenops Opites Opheltius Oresbius Ormenus Orsilochus Orthaeus Orus Otus Palaemon Pedias Perialces Periphetes Phalerus Pheidippus Phemonous Pheres Philammon Phorbas Phrontis Phylacus Phyleus Pittheus Polyaemon Polycaon Polydectes Polyidus Polyneus Polyxenus Prolochus Promachus Prothous Ptolemaeus Rhexenor Rhoecus Salmoneus Schedius Selagus Sthenelaus Strophius Talaus Teleon Thalpius Thaumas Thersander Thestor Thootes Thrasius Tiphys Tisamenus Triopas Trophonius Xanthippus Xenodamus Zetes Zethus Alcyoneus Anaxis Aristodamas Arnaeus Callias Carystius Chersis Damasias Damocles Euagon Eubulus Glaucippus Hagnon Hermon Hipponax Lysimedes Mnesarchus Nicodamas Onomastus Philemon Phocion Polemon Pratinas Simon Sosias Telesarchus Timandrus Timon`),
  myrmidon: W(`Actor Alcimedon Alcimus Bathycles Borus Chalcon Ctimenus Dolopus Dorus Echecles Epeigeus Eudorus Eurytion Irus Laerces Maemalus Magnes Menesthius Myrmex Perieres Phthius Phylas Polydorus Thrasymelus Trachinus Cerdon Othrys Spercheus Hellanus Euphranor Lycaretus Isander`),
  pylian: W(`Alastor Alectryon Chromius Clymenus Deimachus Echelaus Epilaus Eurybius Eurymenes Evagoras Haemon Orestas Pelagon Periclymenus Philergus Phrasius Plutheus Pylaon Stratius Xuthus Neleides Thryoessus Amythaon Taurus`),
  athenian: W(`Academus Araphen Bucolus Butes Celeus Cephalus Colaenus Cranaus Demophon Epacrius Erysichthon Eupalamus Iasus Leos Marathus Metion Munychus Pandion Peteos Pheidas Phytalus Porphyrion Rarus Sphelus Stichius Triptolemus Zarex`),
  laconian: W(`Alcinus Alcon Amyclas Cynortas Dorycleus Enarophorus Eteoneus Eutiches Hippocoon Hippocorystes Icarius Las Lycaethus Oebalus Scaeus Tebrus Therapnus Eurotas Lelex`),
  boeotian: W(`Alegenor Amphidicus Astacus Copeus Hyperbius Hyrieus Ismarus Itonus Lasthenes Leades Lycus Megareus Nycteus Ogygus Onchestius Opheltes Polyphontes Ptous Thespius Euonymus Cithaerus Melas Clonius Haliartus`),
  arcadian: W(`Aeropus Aepytus Aleus Aphidas Azan Cepheus Cyllen Cypselus Ereuthalion Evander Helisson Ischys Lycurgus Mantineus Nyctimus Pallas Parrhasius Pereus Stymphalus Trapezeus Elatus Pheneus`),
  aetolian: W(`Agrius Andraemon Calydon Celeutor Lycopeus Ochesius Oxylus Periphas Pleuron Porthaon Thyreus Toxeus Trechus Euenus Dascylion Tydippus`),
  islander: W(`Actis Aegeon Cameirus Canethus Candalus Carystus Cercaphus Chalcodon Cothus Arclus Ellops Eretrieus Ialysus Lindus Macar Nisyrus Ochimus Tenages Thessalus Damagetus Dorieus Phidamus Halirrhothius`),
  cretan: W(`Aethon Althaemenes Androgeus Apterus Asterius Axus Carmanor Catreus Chersiphron Cleolaus Coeranus Cydon Dictys Euxanthius Glaucon Gortys Hylax Itanus Lyctius Molus Naxus Nephalion Oaxes Phaestus Philolaus Polyrrhenus Pterelas Rhaucus Rhytius Sybritus Talus Tectamus Ampelus Myrinus Idaeon Aptaraeus`),
  ithacan: W(`Aegyptius Amphimedon Amphinomus Anticlus Antiphus Arcesius Ctesippus Ctesius Damastor Dolius Elpenor Eupeithes Euryades Eurylochus Eurynomus Halitherses Ithacus Leiocritus Leiodes Leucus Macareus Melaneus Mesaulius Neritus Noemon Ortilochus Peiraeus Perimedes Phemius Philoetius Phronius Polites Polybus Polyctor Polyphides Terpius Theoclymenus`),
  salaminian: W(`Acroneus Amphialus Anabesineus Anchialus Cychreus Elatreus Eretmeus Haliphron Lycophron Mastor Nauseirus Nausithous Nauteus Ocyalus Phaeax Philaeus Phocus Ponteus Proreus Prymneus Scirus Tecton Telon Trambelus Tychius Halimedes Leagrus Perilas`),
  trojan: W(`Ablerus Acamas Adamas Aesepus Aesyetes Agastrophus Agathon Alcathous Amopaon Amphoterus Anthemion Antheus Antimachus Antiphates Antiphonus Apisaon Archelochus Archeptolemus Aretaon Aretus Astyalus Astynous Axylus Bienor Bucolion Calesius Caletor Charops Chersidamas Cleitus Coon Croesmus Daetor Damasus Deicoon Deiopites Democoon Demoleon Demuchus Dolopion Dresus Dryops Echeclus Echemmon Echepolus Elasus Eniopeus Epaltes Epistor Erylaus Erymas Eumedes Evenor Galenus Gorgythion Helicaon Hellus Hippodamas Hippodamus Hippomachus Hippomedon Hypeiron Hyperenor Hyperochus Hypsenor Hyrtacus Iamenus Ilioneus Imbrius Iphidamas Isus Itymon Lamus Laodamas Laogonus Lycaon Lyncus Lysander Melanippus Melanthius Menalces Menon Mermerus Mestor Molion Morys Mydon Onetor Ophelestes Othryoneus Pandocus Pedaeus Pedasus Peisander Perimus Phaenops Phalces Phegeus Phereclus Phylodamas Pidytes Podes Polyphetes Pronous Prothoon Pylartes Pylon Pyrasus Satnius Scamandrius Simoisius Socus Thersilochus Thoon Thymbraeus Zechis Amides Aeolion Alexinus Assaon Batieus Callicoon Cleodorus Dares Dardas Hyperphas Laomachus Merops Percosius Philomedes Rhesaeus Sigeus Teucrius Xanthius`),
  dardanian: W(`Abas Acmon Aegestus Alcanor Aletes Assaracus Caicus Capys Cloanthus Cloreus Corynaeus Elymus Epytus Erichthon Gyas Iapyx Ilus Misenus Mnestheus Nautes Ornytus Palinurus Serestus Sergestus Thymbris Thapsus Idmonides Gargasus Scepsius Themillas Dymantus Achates`),
  lycian: W(`Alcander Amisodarus Araxas Arbinas Arsalus Atymnius Cragus Cybernis Epicles Ermandas Euippus Halius Harpagus Hippolochus Iobates Ipheus Maris Milyas Osubas Patarus Pinarus Polymelus Prytanis Pyris Scylaceus Sicas Sidarus Telmissus Tlos Tremilus Trosobius Xanthenus Zemuris Ochemus Solymus Kuprilas`),
  thracian: W(`Abrupolis Amadocus Aulutralis Berisades Bisaltes Bithys Botiras Buris Cersobleptes Cisseus Cothelas Cotys Dizas Doedalsus Dromichaetes Getas Goaxis Haemus Hebryzelmis Imbrasus Maron Medocus Mostis Mucapor Mucatralis Olorus Peirous Pittacus Polymestor Rhascuporis Rhigmus Rhoemetalces Sadocus Scaris Seuthes Sitalces Spartocus Tarsas Tarulas Teres Tereus Zeuthes Ziaelas Zipoetes`),
  paeonian: W(`Aenius Agis Astypylus Audoleon Bastareus Didas Dropion Lycceius Mnesus Patraus Pelegon Symnon Teutaus Axiopus Strymonius Doberas`),
  carian: W(`Arlissis Arrissis Artimmes Bryassis Cares Cheramyes Cindyas Damasithymus Hecatomnus Hyssaldomus Ibanollis Idrieus Imbarsis Lygdamis Mausolus Nomion Oliatus Pactyes Panamyes Panyassis Paraussoldus Pigres Pixodarus Plutas Samassis Saryssolus Scylax Thyssus Tymnes Uliades Latmian Ouliades`),
  paphlagonian: W(`Aeniates Bagas Biasas Billaeus Carambas Corylas Cytorus Dascylus Gasys Gyes Harpalion Manes Morzeus Oligasys Otys Parthenius Priolas Rhatotes Sesamus Thyus Tibius Titias Zardoces Eneteus`),
  phrygian: W(`Acheles Aciamus Adrastus Agron Alyattes Ardys Arganthus Ascanius Ates Atys Cadys Caystrius Chromis Coroebus Dymas Ennomus Gordius Gyges Gyrtius Hyagnis Hyrtius Iphition Lityerses Lydus Magas Marsyas Meles Mesthles Midas Moxus Mygdon Myrsus Nannacus Olympus Otreus Otrynteus Phorcys Sadyattes Talaemenes Tmolus Torrhebus Tylon Tyrsenus`),
  ethiopian: W(`Aethops Akhraten Akinidad Alara Alexippus Amanislo Analma Arka Arnekhamani Arqamani Asiades Aspelta Atlanersa Awawa Baskakeren Clydon Emathion Ergamenes Harsiyotef Irike Kaa Karkamani Kashta Khaliut Lemersekny Malonaqen Meneclus Nastasen Natakamani Nedjeh Nychius Pekartror Piye Purem Sabrakamani Senkamanis Siaspiqa Tabirqa Taharqa Talakhamani Teriahi Teriteqas Utatrerses`),
  amazon: W(`Aella Ainippe Alcibie Alcippe Amastris Andro Androdameia Antandre Antibrote Antiope Areximacha Asteria Bremusa Celaeno Charope Clete Cleoptoleme Clonie Cyme Deinomache Derimacheia Derinoe Eurybia Eurylophe Evandre Gryne Harmothoe Hipponice Hippothoe Ioxeia Iphito Lampedo Laomache Lyce Lysippe Marpe Marpesia Megalossa Melanippe Menippe Molpadia Myrina Myrleia Ocyale Orithyia Otrera Peisianassa Philippis Pisto Pitane Polemusa Polydora Prothoe Pyrgomache Scyleia Sinope Sisyrbe Teisipyle Telepyleia Thermodosa Thraso Toxaris Toxophile Xanthippe`),
  /** women of the city and of the sacked towns */
  women: W(`Actoris Agamede Alcimede Aristomache Astynome Astyoche Autonoe Callidice Castianeira Chione Cilla Cleite Clymene Creusa Cymo Demonassa Diomede Eidothea Eriboea Eurydice Euryclea Eurynome Hecamede Hesione Hicetaea Hiera Iphianassa Iphis Laodice Laothoe Lysianassa Medesicaste Melite Melitta Mnasylla Myrto Nesaea Nomia Oenone Panthea Periboea Pero Phaedime Philinna Philomeda Phylo Polymede Procleia Rhodope Strymo Theano Themiste Theonoe Thoosa Zeuxippe`),
} as const;
export type PoolId = keyof typeof POOLS;
export const NAMES: Record<PoolId, readonly string[]> = POOLS;

/** Contingent: side | name pool | weapons (weighted by repetition) | ships or thousands | towns with something true about each. */
const ROLL: Record<string, [Side, PoolId, string, number, string]> = {
  Boeotian: ['achaean', 'boeotian', 'spear,spear,spear,short sword,axe', 50, 'Hyria:below the white stone quarries|Schoenus:deep in its reeds|Scolus:on its barren hillside|Eteonus:all ridges|Thespiae:under Helicon|Mycalessus:where the old road dips|Eleon:in its olives|Copae:on the shore of the great lake|Thisbe:near the sea|Coronea:on its hill|Haliartus:down in the water-meadows|Plataea:by the cold springs|Arne:under its vines|Anthedon:last before the sea|Onchestus:with its grove and its god|Eutresis:small behind its wall'],
  Minyan: ['achaean', 'boeotian', 'spear,spear,long sword', 30, 'Orchomenus:where the old kings lie in their tombs of stone|Aspledon:short of rain'],
  Phocian: ['achaean', 'achaean', 'spear,spear,javelin,short sword', 40, 'Cyparissus:dark with its trees|Crisa:high over the gulf|Daulis:full of swallows|Panopeus:where the dancing-floor is|Hyampolis:in the pass|Lilaea:at the head of the river'],
  Locrian: ['achaean', 'achaean', 'bow,bow,javelin,short sword', 40, 'Cynus:on its spit|Opus:over the strait|Bessa:down in the glen|Scarphe:near the hot springs|Thronium:with a river at its door|Tarphe:in the thickets'],
  Euboean: ['achaean', 'islander', 'spear,spear,spear,short sword', 40, 'Chalcis:on the narrow strait|Eretria:rich in rowers|Histiaea:heavy with grapes|Cerinthus:at the edge of the sea|Dium:high on its steep hill|Carystus:where the green stone is cut|Styra:in the thyme'],
  Athenian: ['achaean', 'athenian', 'spear,spear,short sword,javelin', 50, 'Athens:on its rock|Marathon:where the fennel grows|Eleusis:rich in its cornfields|Sunium:at the end of the land|Brauron:by the shrine of Artemis|Aphidna:up in the hills|Thoricus:by the silver|Acharnae:black with its charcoal'],
  Salaminian: ['achaean', 'salaminian', 'great spear,spear,ship-pike,short sword', 12, 'Salamis:with its back to the mainland|Cychreia:as the old people still call it|Budorus:where the beacon is|Sciras:by Athena’s old shrine|Cynosura:out on the long point'],
  Argive: ['achaean', 'achaean', 'spear,spear,long sword,short sword', 80, 'Argos:thirsty, and rich in horses|Tiryns:behind the walls that giants built|Hermione:deep in its gulf|Asine:on the rock|Troezen:under its plane trees|Epidaurus:heavy with vines|Aegina:thick with pines|Mases:where the purple-fishers live'],
  Mycenaean: ['achaean', 'achaean', 'spear,spear,long sword,narrow sword,axe', 100, 'Mycenae:rich in gold, with its lion gate|Corinth:between two seas|Cleonae:on the road to the north|Orneae:on the windy side|Sicyon:among its olive groves|Pellene:where they weave the good cloaks|Aegium:on the shore|Helice:where the Earth-shaker has his trees'],
  Laconian: ['achaean', 'laconian', 'spear,spear,short sword', 60, 'Sparta:in the hollow land|Pharis:in the barley|Messe:on the rocky shore|Amyclae:by the river Eurotas|Helos:in the salt marsh|Laas:on its crag|Oetylus:facing the sunset|Bryseae:under Taygetus'],
  Pylian: ['achaean', 'pylian', 'spear,spear,javelin,short sword', 90, 'Pylos:in its sands|Arene:by the cold river|Thryum:at the ford of Alpheus|Aepy:stuck on its height|Cyparisseis:along the long beach|Pteleos:in the elms|Dorium:in the hills of the west|Amphigeneia:back in the hills'],
  Arcadian: ['achaean', 'arcadian', 'javelin,spear,club,mace', 60, 'Pheneus:by the lake in the mountains|Enispe:on the windy heights|Tegea:high up, and cold until the summer|Mantinea:in the flat of the mountains|Stymphalus:by the dark marshes|Parrhasia:in the oak-woods|Rhipe:deep in the forest'],
  Epeian: ['achaean', 'achaean', 'spear,javelin,long sword', 40, 'Elis:broad, and good for mares|Buprasium:deep in its wheat|Hyrmine:out on the point|Myrsinus:at the edge of the sand|Alesium:on the hill'],
  Dulichian: ['achaean', 'ithacan', 'spear,short sword,javelin', 40, 'Dulichium:all grain and grass|the Echinades:at the river’s mouth'],
  Ithacan: ['achaean', 'ithacan', 'spear,bow,short sword,javelin', 12, 'Ithaca:rocky, and good for goats|Crocyleia:on the rough side|Aegilips:on the steepest cliffs|Zacynthus:dark with its woods|Same:over the strait'],
  Aetolian: ['achaean', 'aetolian', 'javelin,spear,short sword', 40, 'Pleuron:under the mountain|Olenus:in its high pastures|Pylene:behind its lagoon|Calydon:on its rock, where the boar was'],
  Cretan: ['achaean', 'cretan', 'bow,spear,spear,double axe,long sword', 80, 'Cnossus:where the great house is|Gortyn:inside its walls|Lyctus:white in the hills|Lycastus:in the chalk|Phaestus:high over the plain|Cydonia:where the quinces come from|Amnisus:with the cave by the sea|Itanus:under its palms'],
  Rhodian: ['achaean', 'islander', 'spear,javelin,club', 9, 'Lindus:on the headland|Ialysus:under the mountain|Cameirus:white above the water'],
  Symian: ['achaean', 'islander', 'spear,short sword', 3, 'Syme:which sent only three ships'],
  Coan: ['achaean', 'islander', 'spear,javelin,short sword', 30, 'Cos:famous for its healers|Nisyrus:where the ground is hot|Casus:the small one|Carpathus:in the wind|the Calydnae:where the sponge-divers are'],
  Myrmidon: ['achaean', 'myrmidon', 'great spear,spear,spear,short sword', 50, 'Phthia:deep in good soil|Alus:by the salt|Alope:by the northern coast|Trachis:under the black rocks|Hellas:where they dance well'],
  Phylacian: ['achaean', 'achaean', 'spear,short sword', 40, 'Phylace:where Protesilaus was king|Pyrasus:bright with Demeter’s flowers|Iton:among its sheep|Antron:with caves by the water|Pteleum:bedded in grass'],
  Pheraean: ['achaean', 'achaean', 'spear,javelin,long sword', 11, 'Pherae:where Admetus was king|Boebe:on the lake|Glaphyrae:in its hollow|Iolcus:where they built the first ship'],
  Meliboean: ['achaean', 'achaean', 'bow,bow,short sword', 7, 'Methone:with its boats pulled up|Thaumacia:high above the plain|Meliboea:where they dye the purple|Olizon:rough on the feet'],
  Triccan: ['achaean', 'achaean', 'spear,short sword,knife', 30, 'Tricca:where the healers come from|Ithome:on its steep rock|Oechalia:with its archers'],
  Ormenian: ['achaean', 'achaean', 'spear,javelin', 40, 'Ormenium:back from the bay|Hypereia:by the good spring|Asterium:white upon its hill|Titanus:under white cliffs'],
  Lapith: ['achaean', 'achaean', 'spear,axe,club', 40, 'Argissa:on the river bank|Gyrtone:in the horse-pastures|Orthe:high on its hill|Elone:in the fen|Oloosson:white on its clay'],
  Perrhaebian: ['achaean', 'achaean', 'spear,javelin,axe', 22, 'Cyphus:in the upper valleys|Dodona:where the sacred oak of Zeus stands|Casthanaea:under the chestnuts'],

  Trojan: ['trojan', 'trojan', 'spear,spear,spear,long sword,curved sword,javelin,axe', 100, 'Troy:up in the wind|Troy:where the wells are deep|Troy:on the street of the bakers|Troy:just inside the gate|Thymbra:by Apollo’s wood|Rhoeteum:over the strait|Sigeum:where the ships are now|Ophrynium:on the brow of the land|Tenedos:in sight of the whole of the war|Lyrnessus:which was burned|Thebe:under Placus, which was burned|Pedasus:on its rock, which was burned|Chrysa:where the old priest lives|Cilla:by the shrine|Cabesus:over the hills'],
  Dardanian: ['trojan', 'dardanian', 'spear,spear,javelin,axe,long sword', 40, 'Dardania:on the knees of the mountain|Gargarus:close under the peak|Scepsis:high in the pines|Cebren:where the walls are red|Gergis:back in the hills|Neandria:on the bare top|Antandrus:where the timber comes down'],
  Zeleian: ['trojan', 'trojan', 'bow,bow,spear', 20, 'Zeleia:where the river runs dark|Adresteia:in the sheep country|Pityeia:in the pines|Apaesus:on the strait|Tereia:steep to the north'],
  Hellespontine: ['trojan', 'trojan', 'spear,javelin,long sword', 25, 'Percote:where it snows late|Arisbe:on the road along the strait|Sestus:on the far side of the narrows|Abydus:at the narrows|Practius:on its stream'],
  Pelasgian: ['trojan', 'trojan', 'spear,spear,club', 20, 'Larisa:in heavy plough-land|Cyme:close beside the sea'],
  Thracian: ['trojan', 'thracian', 'scythe-sword,scythe-sword,long sword,javelin,spear', 40, 'Aenus:at the mouth of the river|Ismarus:where the strong wine is|Salmydessus:where the wreckers live|Doriscus:on the white beach|Byzia:in the northern hills|Zone:in the oak forests|Cypsela:in the corn|the Hebrus:where the ice melts late'],
  Paeonian: ['trojan', 'paeonian', 'bow,bow,javelin,long sword', 20, 'Amydon:on the wide Axius|Bylazora:in the gap of the hills|Stobi:where two rivers meet|Doberus:where the houses stand on piles in the lake'],
  Paphlagonian: ['trojan', 'paphlagonian', 'javelin,axe,mace,spear', 25, 'Cytorus:in the box-wood|Sesamus:on the dark sea|Cromna:on its cliff|Aegialus:along the long beach|Erythini:under the red rocks|Enete:where the mules run wild'],
  Halizonian: ['trojan', 'paphlagonian', 'spear,maul,axe', 12, 'Alybe:where the silver mines are'],
  Mysian: ['trojan', 'phrygian', 'javelin,spear,club', 20, 'Teuthrania:on the Caicus|Dascylium:by the lake of birds|Cyzicus:on its neck of sand|Miletopolis:in the marsh'],
  Phrygian: ['trojan', 'phrygian', 'spear,axe,curved sword,javelin', 30, 'Ascania:by the lake|Gordium:where the wagons are|Celaenae:where a river comes out of a cave|Dorylaeum:over the hot springs|Pessinus:under the Mother’s mountain|Otroea:on the Sangarius'],
  Maeonian: ['trojan', 'phrygian', 'spear,curved sword,long sword', 20, 'Tarne:in rich soil|Hyde:under snow and Tmolus|Gygaea:among the reeds of its lake|Thyatira:in the poppies'],
  Carian: ['trojan', 'carian', 'curved sword,spear,sickle-sword,javelin', 25, 'Miletus:on its gulf|Mycale:out on the steep of the cape|Latmus:under the mountain|Mylasa:all in white stone|Iasus:in its harbour|Halicarnassus:round its harbour|Pedasa:in the hills behind|Labraunda:where the axe-god lives'],
  Lycian: ['trojan', 'lycian', 'spear,spear,curved sword,bow', 40, 'Xanthus:on the yellow river|Patara:behind its dunes|Tlos:on a crag full of tombs|Pinara:under the cliff of the tombs|Myra:where the river turns|Limyra:in the river valley|Telmessus:where they read dreams|Phellus:in the cork-oaks|Arycanda:high on the hillside'],
  Amazon: ['trojan', 'amazon', 'battle-axe,battle-axe,bow,javelin,spear', 12, 'Themiscyra:on the Thermodon|Lycastia:in the long grass|Chadesia:where the smiths are women|Sinope:on its neck of land'],
  Ethiopian: ['trojan', 'ethiopian', 'sickle-sword,javelin,bow,great spear', 60, 'Meroe:between two rivers|Napata:under the holy mountain|Kerma:behind walls of mud as thick as a house|Syene:in the burning south|Elephantine:where the boats must be carried|Sai:on its island'],
};
export interface PeopleInfo { people: string; side: Side; pool: PoolId; weapons: readonly string[]; ships: number; towns: readonly string[]; women: boolean; plural: string }
/** What is true of a town, in words that follow its name and a comma. */
export const TOWN_NOTES: Record<string, string> = {};
const NOTES = new Map<string, string[]>();
export const PEOPLES: Record<string, PeopleInfo> = Object.fromEntries(Object.entries(ROLL).map(([people, [side, pool, weapons, ships, land]]) => {
  const towns = land.split('|').map((x) => { const [t, n] = [x.slice(0, x.indexOf(':')), x.slice(x.indexOf(':') + 1)]; TOWN_NOTES[t] ??= n; NOTES.set(t, [...(NOTES.get(t) ?? []), n]); return t; });
  return [people, { people, side, pool, weapons: weapons.split(','), ships, towns, women: people === 'Amazon', plural: people === 'Lapith' ? 'Lapiths' : `${people}s` }];
}));
/** A note for the town; Troy has several, so the person decides which street. */
export function townNote(town: string, key = 0): string { const n = NOTES.get(town); return n ? n[Math.abs(key) % n.length] : ''; }

/** Hands out names, each once in a run; when a pool runs dry it borrows from its side, then begins again. */
export class NamePool {
  readonly used = new Set<string>(); private readonly elders = new Set<string>();
  add(...names: string[]) { for (const n of names) this.used.add(n); return this; }
  /** Nobody is called what somebody else is called, nor what his father is, for as long as there are names. */
  take(rng: Rng, pool: PoolId, elder = false): string {
    const woman = pool === 'amazon' || pool === 'women', side = SIDE_OF_POOL[pool] ?? 'achaean', own = elder ? this.elders : this.used, rest = elder ? this.used : this.elders, give = (n: string) => { own.add(n); return n; };
    for (const strict of [true, false]) for (const p of woman ? [pool, 'women' as const] : [pool, side, ...KIN[side]]) { const left = NAMES[p].filter((n) => !own.has(n) && !(strict && rest.has(n))); if (left.length) return give(rng.pick(left)); }
    for (const n of NAMES[pool]) own.delete(n); return give(rng.pick(NAMES[pool]));
  }
}
const SIDE_OF_POOL: Partial<Record<PoolId, Side>> = Object.fromEntries(Object.values(ROLL).map(([s, p]) => [p, s]));
const KIN: Record<Side, PoolId[]> = { achaean: ['islander', 'ithacan', 'myrmidon', 'boeotian', 'athenian', 'pylian', 'arcadian', 'laconian', 'cretan', 'aetolian'], trojan: ['dardanian', 'phrygian', 'thracian', 'lycian', 'carian', 'paphlagonian'] };

export interface PersonOptions { pool?: NamePool; weapon?: string; town?: string; daughter?: boolean; name?: string; parent?: string }
/** One more soldier. `people` is a contingent from PEOPLES; an unknown one is kept as given and named like the rest of the side. */
export function makePerson(rng: Rng, side: Side, people: string, o: PersonOptions = {}): Person {
  const info = PEOPLES[people] ?? PEOPLES[side === 'achaean' ? 'Argive' : 'Trojan'], pool = o.pool ?? new NamePool(), woman = o.daughter ?? info.women;
  const home: PoolId = woman && !info.women ? 'women' : info.pool, elders: PoolId = info.women ? 'amazon' : info.pool;
  // small contingents would run out of names soon; mix in the general pool of the side
  const draw = (id: PoolId): PoolId => (id !== 'women' && id !== 'amazon' && NAMES[id].length < 30 && rng.chance(0.3) ? (side === 'achaean' ? 'achaean' : 'trojan') : id);
  const name = o.name ?? pool.take(rng, draw(home)), parent = o.parent ?? pool.take(rng, draw(elders), true);
  const p: Person = { name, parent, town: o.town ?? rng.pick(info.towns), side, people, weapon: o.weapon ?? rng.pick(info.weapons) };
  if (woman) p.daughter = true; return p;
}
/** A contingent at random, weighted by the ships or men it sent. Late allies come only when asked for. */
export function pickPeople(rng: Rng, side: Side, late = false): string {
  return rng.weighted(Object.values(PEOPLES).filter((p) => p.side === side && (late || (p.people !== 'Amazon' && p.people !== 'Ethiopian'))).map((p) => [p.people, p.ships] as const));
}
/** Medon son of Eumelus */
export const fullName = (p: Person): string => (p.parent ? `${p.name} ${p.daughter ? 'daughter' : 'son'} of ${p.parent}` : p.name);

// ---------------------------------------------------------------- epithets
const EPI: Partial<Record<DeedKind | 'many' | 'few' | 'mended', string>> = {
  many: 'breaker of ranks|feared by the enemy|who left the grass red|destroyer of men', few: 'who died too soon|a quiet {man}|new to the line|of whom little is known|who came when {he} was called',
  behead: 'the reaper|who cut off heads', sever: 'the cutter of men|terrible with the sword', gut: 'close and terrible with the blade', impale: 'whose thrust went through', execute: 'who finished what was begun|who ended their suffering', leap: 'the leaper|who leapt on the enemy', throw: 'the far-thrower|who threw farther than any other',
  shot: 'the patient archer|whose arrows did not miss', riposte: 'quick to strike back|who turned the blow and struck', disarm: 'who disarmed {his} enemy', shieldkill: 'who fought with the rim', barehands: 'of the terrible hands', duel_won: 'who went out alone and walked back|who fought with both armies looking', spared: 'slow to finish a man|who let one go|who showed mercy',
  champion: 'the champion|who fought for {his} whole army', aristeia: 'whom a god looked at|the best of the day', streak: 'who did not stop for breath', last_stand: 'last of the rank|who stood when the rest had gone', saved: 'shield of {his} friends|who saved a friend', body_won: 'who brought home the dead', body_lost: 'who went back too late', stripped: 'who took the armour of the dead',
  gate: 'who held the gate', ship_burned: 'who carried the fire', ship_saved: 'who put out the fire', wall: 'first on the wall', rout: 'who put them to flight', mended: 'hard to kill|many times wounded', omen: 'who was given a sign', funeral: 'who buried the dead', race_won: 'the quick-footed', contest_won: 'who won the bronze at the games',
};
const RARE: DeedKind[] = ['last_stand', 'aristeia', 'ship_burned', 'ship_saved', 'champion', 'duel_won', 'body_won', 'wall', 'gate', 'spared', 'saved', 'barehands', 'behead', 'funeral', 'race_won', 'contest_won', 'leap', 'impale', 'rout', 'body_lost', 'riposte', 'shieldkill', 'execute', 'sever', 'gut', 'throw', 'shot', 'disarm', 'streak', 'stripped', 'omen'];
/** Words that may follow the name after a comma: “Medon, shield of his friends”. Heroes keep the ones they have. */
export function epithetFor(person: Person, deeds: readonly Deed[], rng: Rng): string {
  const h = heroOf(person); if (h) return rng.pick(h.epithets);
  const n = new Map<DeedKind, number>(); for (const d of deeds) n.set(d.kind, (n.get(d.kind) ?? 0) + 1);
  const kills = deeds.filter((d) => d.who && d.who.side !== person.side && !['wounded', 'fell', 'spared', 'disarm'].includes(d.kind)).length;
  const c: [string, number][] = []; RARE.forEach((k, i) => { const m = n.get(k); if (m) c.push([EPI[k]!, (RARE.length + 6 - i) * (1 + 0.5 * Math.min(4, m - 1))]); });
  if (kills >= 6) c.push([EPI.many!, 22]); if ((n.get('wounded') ?? 0) >= 2) c.push([EPI.mended!, 24]);
  const from = c.length ? rng.weighted(c) : EPI.few!, p = pro(person);
  return rng.pick(from.split('|')).replace(/\{(\w+)\}/g, (_, k: string) => p[k as keyof Pro] ?? YOU.he);
}

// ---------------------------------------------------------------- heroes
export type HeroId = 'achilles' | 'patroclus' | 'ajax' | 'odysseus' | 'diomedes' | 'menelaus' | 'agamemnon' | 'hector' | 'paris' | 'aeneas' | 'sarpedon' | 'penthesilea' | 'memnon';
export interface HeroLore {
  id: HeroId; person: Person;
  /** goes before the name: “swift-footed Achilles” */ adj: string;
  /** go after the name and a comma */ epithets: readonly string[];
  /** one line for the select screen */ motto: string;
  /** 60–90 words */ portrait: string;
  challenge: readonly string[]; victory: readonly string[]; last: readonly string[];
  rivals: Partial<Record<HeroId, string>>;
  /** sung of the hero at home and when the hero falls; {he} {him} {his} are filled by the poem */ home: string; lament: string;
}
const hero = (id: HeroId, name: string, parent: string, town: string, people: string, side: Side, weapon: string, x: Omit<HeroLore, 'id' | 'person'>, daughter = false): HeroLore =>
  ({ id, person: { name, parent, town, side, people, weapon, hero: true, ...(daughter ? { daughter: true } : {}) }, ...x });

export const HEROES: Record<HeroId, HeroLore> = {
  achilles: hero('achilles', 'Achilles', 'Peleus', 'Phthia', 'Myrmidon', 'achaean', 'great spear', {
    adj: 'swift-footed', epithets: ['sacker of cities', 'the sea-goddess’s son', 'best of the Greeks', 'quick to anger and quick on his feet', 'the short-lived'],
    motto: 'A short life, and a name that lasts for ever. I chose.',
    portrait: 'The best fighter alive, and he knows it. His mother, a sea goddess, told him that he could have a long life and be forgotten, or die young at Troy and be remembered for ever. He came to Troy. He leads the Myrmidons, the finest soldiers in the army, and he hates King Agamemnon, who insulted him in front of everyone. The only man he truly loves is his friend Patroclus. Without Achilles, the Greeks lose.',
    challenge: ['You should have stayed behind the others.', 'Tell me your name. I like to know who I kill.', 'You know who I am. Run, or fight.', 'I don’t hate you. It makes no difference.'],
    victory: ['Is there anyone here who can fight?', 'He was brave. Give him back to his people.', 'Strip his armour. Who’s next?', 'I expected more from Troy.'],
    last: ['It’s what I chose.', 'Bury me beside Patroclus. Promise me.', 'Mother told me it would be here.'],
    rivals: { hector: 'He’s the only one of them worth fighting. When he falls, Troy falls.', agamemnon: 'He took my prize, and he calls himself my king.', memnon: 'His mother is a goddess too. One of them will lose a son today.' },
    home: '{He} had left an old father at home in Phthia, who asked every ship from Troy for news of {him}.', lament: 'His mother rose up out of the sea, and the whole army heard her weeping.' }),
  patroclus: hero('patroclus', 'Patroclus', 'Menoetius', 'Opus', 'Myrmidon', 'achaean', 'spear', {
    adj: 'gentle', epithets: ['Achilles’ friend', 'the horseman', 'kind to everyone', 'in another man’s bronze'],
    motto: 'If he won’t fight for them, I will.',
    portrait: 'Achilles’ closest friend since they were boys. He killed someone in a rage when he was young, was sent away from home, and has kept his temper ever since. He looks after the wounded, and the ordinary soldiers love him for it. While Achilles sits in his tent and refuses to fight, Patroclus has to watch the army die. He’s a far better soldier than most people think. He can’t watch for much longer.',
    challenge: ['I don’t want to do this. Put down your spear.', 'Leave now, and I won’t follow you.', 'You’re fighting Achilles’ men today.', 'I’ve buried enough friends. Come on.'],
    victory: ['Somebody close his eyes.', 'He fought well. Let them have the body.', 'That’s for the men they brought me this morning.', 'I’m not hurt. Look after the others.'],
    last: ['Tell Achilles I’m sorry.', 'I went too far. He told me to turn back.', 'Don’t let him do anything stupid.'],
    rivals: { hector: 'He’s defending his home. I’d do the same. I still have to stop him.', sarpedon: 'Their bravest man, and he didn’t run from me.', agamemnon: 'His pride has cost us thousands. So has my friend’s.' },
    home: '{He} had carried water to the wounded every night, and {he} knew all of them by name.', lament: 'In his tent by the ships Achilles was waiting for him, and nobody dared to go in and tell him.' }),
  ajax: hero('ajax', 'Ajax', 'Telamon', 'Salamis', 'Salaminian', 'achaean', 'great spear', {
    adj: 'huge', epithets: ['the wall of the Greeks', 'bearer of the tower shield', 'who asks no god for help', 'who never gave ground'],
    motto: 'Get behind me.',
    portrait: 'The biggest man in either army, and the strongest after Achilles. He carries a shield as tall as himself, made of seven layers of hide and one of bronze. When the line breaks, he’s the one who stays, and the others form up behind him. He never asks the gods for help. He isn’t clever, and he can’t make speeches, and it hurts him that men who can are given more honour.',
    challenge: ['I’m not moving. You’ll have to go through me.', 'Take the first throw. You’ll need it.', 'I’ve held this line for ten years.', 'Go home. I don’t want to kill you.'],
    victory: ['He hit hard. I’ve been hit harder.', 'Nobody gets past me.', 'Who’s hurt? Get them behind the shield.', 'Close up. They’ll come again.'],
    last: ['Hold the line. Don’t let them through.', 'Look after my son.', 'Tell my father I didn’t run.'],
    rivals: { hector: 'We fought until dark, and neither of us could win. I respect him.', odysseus: 'He talks. I hold the ships. They give him the prizes.', paris: 'He stands at the back and shoots. I’ve got no respect for that.' },
    home: '{He} had a small son in the camp, and {he} had promised {his} father that {he} would come home with honour.', lament: 'There was a gap in the line where he had stood, and nobody there was big enough to fill it.' }),
  odysseus: hero('odysseus', 'Odysseus', 'Laertes', 'Ithaca', 'Ithacan', 'achaean', 'spear', {
    adj: 'many-minded', epithets: ['man of many plans', 'the cunning', 'who means to go home', 'sacker of cities, by night'],
    motto: 'I’ll do whatever it takes to get home.',
    portrait: 'King of Ithaca, a small and rocky island. He never wanted this war. He pretended to be mad so that he could stay at home, until they put his baby son in front of his plough and he had to stop. Now he wants to win it quickly, by any means. He lies, he spies, and he kills men in their sleep. The other kings don’t quite trust him, and they all ask for his advice.',
    challenge: ['You’re tired, and I’m not. Give up.', 'I don’t have to fight fairly.', 'I’ve got a wife and son waiting. You’re in my way.', 'Look behind you. No? Your mistake.'],
    victory: ['One step nearer to home.', 'That was too close.', 'Take his armour. We may need it.', 'He was good. I was careful.'],
    last: ['Tell Penelope that I tried.', 'I was going home.', 'My son won’t even remember me.'],
    rivals: { ajax: 'The bravest man we have. I wish that he could see what bravery costs.', achilles: 'I brought him to this war. If he dies here, then it’s my doing.', paris: 'He was a guest, and he stole his host’s wife. Ten years of dead men, for that.' },
    home: '{He} had a wife on Ithaca, and a son who had been a baby on the day that {he} sailed.', lament: 'On Ithaca his wife went on waiting for a ship, and there was no one to tell her.' }),
  diomedes: hero('diomedes', 'Diomedes', 'Tydeus', 'Argos', 'Argive', 'achaean', 'spear', {
    adj: 'loud-shouting', epithets: ['breaker of horses', 'who has wounded two gods', 'Tydeus’ son', 'first over the ditch'],
    motto: 'I’ve wounded gods. You’re only a man.',
    portrait: 'King of Argos, and the youngest of the great captains. His father was killed attacking Thebes, and Diomedes went back as a very young man and took the city. In a single day at Troy he wounded two gods, Aphrodite and Ares, and lived. He’s always first into the attack. He doesn’t boast and he doesn’t argue, and when the other kings talk about going home, he tells them that he’ll stay and fight alone.',
    challenge: ['Are you a god? No? Then you’re dead.', 'Fight or run. Decide.', 'My father died in front of a wall. I won’t.', 'Send me someone better.'],
    victory: ['Bring his horses. They’re mine now.', 'Next!', 'He was brave. He wasn’t ready.', 'Keep moving! Don’t let them form up!'],
    last: ['Is that all it was?', 'Tell them in Argos that I was in front.', 'Don’t stop. Keep attacking.'],
    rivals: { hector: 'Kill him, and this war’s over. I’ve told them so for years.', aeneas: 'I had him on his knees, and a goddess pulled him away. It won’t happen twice.', agamemnon: 'He called me a coward in front of my men. He’s seen since that he was wrong.' },
    home: '{He} had been a small child when {his} father was killed, and {he} had grown up to avenge him.', lament: 'His horses came back to the ships without him, and the men of Argos stood round them and wept.' }),
  menelaus: hero('menelaus', 'Menelaus', 'Atreus', 'Sparta', 'Laconian', 'achaean', 'spear', {
    adj: 'red-haired', epithets: ['good at the war-cry', 'Helen’s first husband', 'who never leaves a fallen man', 'Atreus’ younger son'],
    motto: 'He was my guest. He took my wife.',
    portrait: 'King of Sparta, and Helen’s husband. Paris came to stay with him, ate at his table, and left with his wife while Menelaus was away at a funeral. The whole war is being fought to bring her back. He isn’t the best fighter here, and he knows that thousands of men have died because of him. When a soldier falls, he goes out himself to bring back the body. He doesn’t know what he’ll do when he sees Helen.',
    challenge: ['You’re protecting the man who robbed me.', 'Bring me Paris, and you can live.', 'Ten years I’ve waited. Get out of my way.', 'I’ve been wounded by better men than you.'],
    victory: ['That’s one less between me and him.', 'Tell Paris that he’s next.', 'Get our wounded back. All of them.', 'I’m all right. It’s an old wound.'],
    last: ['I never got to ask her why.', 'All of this was for nothing.', 'Tell my brother to take them home.'],
    rivals: { paris: 'I gave him food and a bed. He took my wife and my gold. I want him in front of me.', hector: 'A better man than his brother. I’m sorry that he has to die for him.', agamemnon: 'He came here for my sake, and it cost him his daughter. I can never repay that.' },
    home: '{He} had a daughter in Sparta, whose mother had left her there, and now {he} had left her too.', lament: 'The war had been fought for his sake; now he was dead, and nobody told them to stop.' }),
  agamemnon: hero('agamemnon', 'Agamemnon', 'Atreus', 'Mycenae', 'Mycenaean', 'achaean', 'spear', {
    adj: 'wide-ruling', epithets: ['lord of men', 'commander of the army', 'Atreus’ elder son', 'who gave his daughter for a wind'],
    motto: 'I’ve paid too much for this war to lose it.',
    portrait: 'King of Mycenae, and commander of the whole Greek army. When there was no wind to carry the fleet to Troy, a priest told him that the gods wanted his daughter Iphigenia, and he gave her up. After that he can’t go home without a victory. He’s brave in battle and proud everywhere else. He takes the largest share of everything, and his quarrel with Achilles has nearly destroyed his own army.',
    challenge: ['Kneel, and you may live.', 'You’re fighting the king of Mycenae. Remember it.', 'I brought a thousand ships here for this.', 'You’re nothing to me. Get out of my way.'],
    victory: ['Let the men see who did that.', 'Sound the advance!', 'That’s how a king fights. Tell Achilles.', 'The gods owe me that, and more.'],
    last: ['Iphigenia. Forgive me.', 'Don’t let them quarrel. Finish it.', 'I gave everything for this.'],
    rivals: { achilles: 'The best soldier I have, and he won’t obey me. I need him. I hate that I need him.', hector: 'He’s defending his father’s city. Kill him, and it’s ours.', odysseus: 'He’s the only one who tells me when I’m wrong.' },
    home: '{He} had not slept well since the day at Aulis when {he} gave up {his} daughter for a wind.', lament: 'The army had no commander now, and by nightfall the kings were quarrelling over who it would be.' }),
  hector: hero('hector', 'Hector', 'Priam', 'Troy', 'Trojan', 'trojan', 'spear', {
    adj: 'bright-helmed', epithets: ['breaker of horses', 'the defender of the gate', 'Priam’s eldest son', 'who kept Troy safe', 'Andromache’s husband'],
    motto: 'If I fall, the city falls.',
    portrait: 'Prince of Troy, and the commander of its army. He didn’t start this war, and he thinks that his brother Paris was wrong to bring Helen here. But it’s his city, and his wife and small son live in it, so he goes out through the gate every morning. His men would follow him anywhere. He knows that Achilles is stronger than he is. He knows as well that they’ll have to meet one day.',
    challenge: ['That’s my home behind me. You won’t reach it.', 'Whoever wins, let’s give back the body.', 'My son’s on that wall. I can’t lose.', 'Go back to your ships. You don’t have to die here.'],
    victory: ['Troy’s still standing!', 'Give his body back to his friends.', 'Is the gate shut? Good. Form up again.', 'They’ll be back tomorrow. Get some rest.'],
    last: ['Don’t let my son see this.', 'Shut the gate. Shut the gate!', 'Andromache. I’m sorry.'],
    rivals: { achilles: 'He’s better than I am. If he comes for the gate, I’ll have to face him anyway.', paris: 'He brought this on us. He’s still my brother.', ajax: 'The hardest man to move that I ever fought. An honourable one, too.' },
    home: '{He} had a wife in the city, and a baby son, and {he} had kissed them both that morning.', lament: 'Up in the palace his wife was heating water for his bath, and she heard the screaming from the wall.' }),
  paris: hero('paris', 'Paris', 'Priam', 'Troy', 'Trojan', 'trojan', 'bow', {
    adj: 'beautiful', epithets: ['Helen’s husband', 'the bowman', 'the prince who began the war', 'the breaker of the peace'],
    motto: 'They all came here because of me.',
    portrait: 'Prince of Troy. A prophecy said that he’d destroy the city, so his parents left him on a mountain as a baby, and shepherds brought him up. Years later he went to Sparta as a guest and ran away with the king’s wife, Helen. That started the war. He’s handsome and vain, and he’s the best archer in Troy. His own people despise him for letting others die for him. He says he doesn’t care. He does.',
    challenge: ['You came all this way for me. Here I am.', 'You won’t get close enough to touch me.', 'She chose me. Tell Menelaus that.', 'Everyone thinks I’m a coward. Try me.'],
    victory: ['Did they see that? Did my brother see that?', 'Next time, bring a bigger shield.', 'I told you that you wouldn’t reach me.', 'Remember it, the next time you call me a coward.'],
    last: ['Is Helen watching?', 'They said that it would end like this.', 'Hector was right about me.'],
    rivals: { menelaus: 'He was good to me, and I took his wife. I can’t look him in the face.', hector: 'He’s fighting my war for me. He’s never let me forget it.', achilles: 'Nobody can stand up to him. But an arrow doesn’t have to.' },
    home: '{He} had been left on a mountain as a baby, and shepherds had found {him} there and brought {him} up.', lament: 'Helen heard the news at her loom; she went on weaving, and nobody could tell what she felt.' }),
  aeneas: hero('aeneas', 'Aeneas', 'Anchises', 'Dardania', 'Dardanian', 'trojan', 'spear', {
    adj: 'steady', epithets: ['Anchises’ son', 'the Dardanian', 'protected by the gods', 'captain of the hill towns'],
    motto: 'I’ll get my people out of this alive.',
    portrait: 'Leader of the Dardanians, the hill people who fight for Troy, and the city’s best soldier after Hector. His mother is the goddess Aphrodite, and his father is an old man who can no longer walk. He has never been properly thanked by King Priam, and he resents it, but he comes whenever he’s called. The gods have twice saved him from death in battle. They want him alive for something, and nobody has told him what it is.',
    challenge: ['I’ve got people to protect. Stand aside.', 'The gods have saved me twice. Try your luck.', 'I don’t want to kill you. I will.', 'You’ve come far enough.'],
    victory: ['How many have we lost? Count them.', 'Close up! Protect the wounded!', 'Nobody helped me that time.', 'Get some water. They’ll come again.'],
    last: ['Get my father out of the city.', 'Take my son’s hand. Don’t let go of it.', 'I thought the gods had some purpose for me.'],
    rivals: { diomedes: 'He broke my hip with a rock and took my horses. I want them back.', hector: 'He’s the only one of Priam’s sons who treats me as an equal.', achilles: 'I ran from him once, on Mount Ida. I won’t run again.' },
    home: '{He} had a small son, and an old father who couldn’t walk, and {he} was all that they had.', lament: 'His old father waited in the city that night, and there was nobody to carry him.' }),
  sarpedon: hero('sarpedon', 'Sarpedon', 'Zeus', 'Xanthus', 'Lycian', 'trojan', 'spear', {
    adj: 'godlike', epithets: ['king of the Lycians', 'Zeus’ own son', 'who came from far away', 'first over the wall'],
    motto: 'They call us kings. Today we earn it.',
    portrait: 'King of Lycia, a month’s march to the south, and a son of Zeus. He has no quarrel with the Greeks. They never stole from him or burned his land. He came because Troy asked for help, and because he thinks that a king who takes the best of everything in peace has to be in the front rank in war. He has a wife and a baby son at home. He tells Hector to his face when the Trojans don’t do their share.',
    challenge: ['I’ve come a long way to stand here. I won’t give ground.', 'We’ve no quarrel, you and I. It doesn’t matter now.', 'My men are watching. So are yours.', 'We’ll all die one day. Let’s see who it is today.'],
    victory: ['Lycia! Forward!', 'He was a brave man. Treat his body with respect.', 'Over the wall! Follow me!', 'Tell Hector that the Lycians did that.'],
    last: ['Glaucus, don’t let them take my body.', 'Take me home to Lycia.', 'Father, you could have stopped this.'],
    rivals: { patroclus: 'He’s wearing Achilles’ armour, but he doesn’t move like him. I want to know who he is.', hector: 'He puts us where it’s worst. Then he comes and stands there with us.', ajax: 'I had my hands on their wall, and he threw me off it. I’ll try again.' },
    home: '{He} had left a wife in Lycia, and a baby son who would not know {his} face.', lament: 'Drops of blood fell out of a clear sky, and men said that Zeus was mourning for his son.' }),
  penthesilea: hero('penthesilea', 'Penthesilea', 'Ares', 'Themiscyra', 'Amazon', 'trojan', 'battle-axe', {
    adj: 'war-loving', epithets: ['queen of the Amazons', 'daughter of Ares', 'who feared no man', 'sister of Hippolyta'],
    motto: 'I came here to kill Achilles.',
    portrait: 'Queen of the Amazons, a nation of women warriors, and a daughter of the war god. She killed her own sister by accident while they were hunting, and she can’t forgive herself. She came to Troy after Hector’s death, with twelve companions, when the city had lost all hope. She promised King Priam that she’d kill Achilles. She fights as if she doesn’t care whether she lives, and for a few hours she drives the Greeks back to their ships.',
    challenge: ['You’ve never fought an Amazon. You won’t again.', 'Where’s Achilles? Send him out.', 'My father is the god of war.', 'Don’t hold back because I’m a woman. The last one did.'],
    victory: ['Is that the best they have?', 'Tell Achilles that I’m coming for him.', 'To the ships! Ride them down!', 'That was for Hector.'],
    last: ['Hippolyta. I’ve paid for it now.', 'Look after my horse.', 'I nearly reached the ships.'],
    rivals: { achilles: 'I promised Priam his head. I don’t care what it costs me.', hector: 'I came too late to fight beside him. I can still avenge him.', ajax: 'He’s strong, and he’s slow. I’ll leave him for later.' },
    home: '{He} had killed {his} own sister in the hunt, by accident, and {he} had never forgiven {self}.', lament: 'When they took off her helmet and saw her face, the Greeks stopped cheering.' }, true),
  memnon: hero('memnon', 'Memnon', 'Tithonus', 'Napata', 'Ethiopian', 'trojan', 'sickle-sword', {
    adj: 'dark-shining', epithets: ['son of the Dawn', 'king of the Ethiopians', 'Troy’s last great ally', 'Hector’s cousin'],
    motto: 'I said that I’d come. Now I’ll finish it.',
    portrait: 'King of the Ethiopians, and Hector’s cousin. His mother is the goddess of the dawn. He has marched for more than a year with ten thousand men to help Troy, and he arrived after Hector was already dead. He’s calm, courteous and very strong, and he wears armour made by a god, just as Achilles does. Priam believes that he’s the city’s last hope. Memnon doesn’t make promises. He says that they’ll see in the morning.',
    challenge: ['I’ve marched for a year to find you.', 'You killed my cousin. Defend yourself.', 'Is there anyone here who can stop me?', 'Stand aside. I want Achilles.'],
    victory: ['Troy isn’t finished yet.', 'Cover his face. He fought well.', 'Send me Achilles.', 'That was for Hector.'],
    last: ['Don’t let my mother see this.', 'Take my men home.', 'I came too late to save them.'],
    rivals: { achilles: 'He killed Hector. His mother’s a goddess, and so is mine. We’re evenly matched.', hector: 'I marched for a year, and I missed him by a month.', diomedes: 'He has wounded gods, they say. He hasn’t fought me.' },
    home: '{He} had come from Ethiopia, more than a year on the march, because {his} uncle Priam had asked for help.', lament: 'In the morning the dew was heavy on the grass, and men said that the Dawn was weeping for her son.' }),
};
const BY_NAME = new Map(Object.values(HEROES).map((h) => [h.person.name, h]));
/** The lore of a hero, if this person is one. */
export const heroOf = (p: Person | undefined): HeroLore | undefined => (p && (p.hero || p.name === 'Penthesilea') ? BY_NAME.get(p.name) : undefined);
/** A clean Person for the record. */
export const heroPerson = (id: HeroId): Person => ({ ...HEROES[id].person });
export const HERO_IDS = Object.keys(HEROES) as HeroId[];

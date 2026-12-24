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
  Boeotian: ['achaean', 'boeotian', 'spear,spear,spear,short sword,axe', 50, 'Hyria:where the quarry whitens the washing|Schoenus:deep in its reeds|Scolus:where nobody goes on purpose|Eteonus:all ridges|Thespiae:under Helicon|Mycalessus:where the old road dips|Eleon:in its olives|Copae:where the eels come fat from the lake|Thisbe:loud with doves|Coronea:on its hill|Haliartus:down in the water-meadows|Plataea:by the cold springs|Arne:under its vines|Anthedon:last before the sea|Onchestus:with its grove and its god|Eutresis:small behind its wall'],
  Minyan: ['achaean', 'boeotian', 'spear,spear,long sword', 30, 'Orchomenus:where the old kings lie under beehives of stone|Aspledon:short of rain'],
  Phocian: ['achaean', 'achaean', 'spear,spear,javelin,short sword', 40, 'Cyparissus:dark with its trees|Crisa:high over the gulf|Daulis:full of swallows|Panopeus:where the dancing-floor is|Hyampolis:in the pass|Lilaea:where a river gets up out of the ground'],
  Locrian: ['achaean', 'achaean', 'bow,bow,javelin,short sword', 40, 'Cynus:on its spit|Opus:over the strait|Bessa:down in the glen|Scarphe:near the hot springs|Thronium:with a river at its door|Tarphe:in the thickets'],
  Euboean: ['achaean', 'islander', 'spear,spear,spear,short sword', 40, 'Chalcis:where the tide cannot make up its mind|Eretria:rich in rowers|Histiaea:heavy with grapes|Cerinthus:where the waves come up to the doors|Dium:steep as a roof|Carystus:where the green stone is cut|Styra:in the thyme'],
  Athenian: ['achaean', 'athenian', 'spear,spear,short sword,javelin', 50, 'Athens:on its rock|Marathon:where the fennel grows|Eleusis:where they know about corn|Sunium:at the end of the land|Brauron:where small girls dance as bears|Aphidna:up in the hills|Thoricus:by the silver|Acharnae:black with its charcoal'],
  Salaminian: ['achaean', 'salaminian', 'great spear,spear,ship-pike,short sword', 12, 'Salamis:with its back to the mainland|Cychreia:as the old people still call it|Budorus:where the beacon is|Sciras:by Athena’s old shrine|Cynosura:out on the dog’s-tail point'],
  Argive: ['achaean', 'achaean', 'spear,spear,long sword,short sword', 80, 'Argos:thirsty, and rich in horses|Tiryns:behind the walls that giants built|Hermione:deep in its gulf|Asine:on the rock|Troezen:under its plane trees|Epidaurus:heavy with vines|Aegina:thick with pines|Mases:where the purple-fishers live'],
  Mycenaean: ['achaean', 'achaean', 'spear,spear,long sword,narrow sword,axe', 100, 'Mycenae:rich in gold, and not in laughter|Corinth:between two seas|Cleonae:on the road to everywhere|Orneae:on the windy side|Sicyon:in its cucumbers|Pellene:where they weave the good cloaks|Aegium:on the shore|Helice:where the Earth-shaker has his trees'],
  Laconian: ['achaean', 'laconian', 'spear,spear,short sword', 60, 'Sparta:in the hollow land|Pharis:in the barley|Messe:full of pigeons|Amyclae:where they do not say much|Helos:in the salt marsh|Laas:on its crag|Oetylus:facing the sunset|Bryseae:under Taygetus'],
  Pylian: ['achaean', 'pylian', 'spear,spear,javelin,short sword', 90, 'Pylos:in its sands|Arene:by the cold river|Thryum:at the ford of Alpheus|Aepy:stuck on its height|Cyparisseis:along the long beach|Pteleos:in the elms|Dorium:where the Muses stopped a man’s singing|Amphigeneia:back in the hills'],
  Arcadian: ['achaean', 'arcadian', 'javelin,spear,club,mace', 60, 'Pheneus:by a lake that comes and goes|Enispe:where the wind lives|Tegea:high up, and cold until the cuckoo|Mantinea:in the flat of the mountains|Stymphalus:where the birds are|Parrhasia:in the oak-woods|Rhipe:which is hard to find'],
  Epeian: ['achaean', 'achaean', 'spear,javelin,long sword', 40, 'Elis:broad, and good for mares|Buprasium:deep in its wheat|Hyrmine:out on the point|Myrsinus:at the edge of the sand|Alesium:on the hill'],
  Dulichian: ['achaean', 'ithacan', 'spear,short sword,javelin', 40, 'Dulichium:all grain and grass|the Echinades:where the river keeps making new islands'],
  Ithacan: ['achaean', 'ithacan', 'spear,bow,short sword,javelin', 12, 'Ithaca:which is mostly uphill|Crocyleia:on the rough side|Aegilips:where even the goats think twice|Zacynthus:dark with its woods|Same:over the strait'],
  Aetolian: ['achaean', 'aetolian', 'javelin,spear,short sword', 40, 'Pleuron:under the mountain|Olenus:where the goats are good|Pylene:behind its lagoon|Calydon:on its rock, where the boar was'],
  Cretan: ['achaean', 'cretan', 'bow,spear,spear,double axe,long sword', 80, 'Cnossus:where the great house is|Gortyn:inside its walls|Lyctus:white in the hills|Lycastus:in the chalk|Phaestus:high over the plain|Cydonia:where the quinces come from|Amnisus:with the cave by the sea|Itanus:under its palms'],
  Rhodian: ['achaean', 'islander', 'spear,javelin,club', 9, 'Lindus:on the headland|Ialysus:where the cloud sits|Cameirus:white above the water'],
  Symian: ['achaean', 'islander', 'spear,short sword', 3, 'Syme:which could spare three ships'],
  Coan: ['achaean', 'islander', 'spear,javelin,short sword', 30, 'Cos:good for lettuces and doctors|Nisyrus:where the ground is hot|Casus:the small one|Carpathus:in the wind|the Calydnae:where the sponge-divers are'],
  Myrmidon: ['achaean', 'myrmidon', 'great spear,spear,spear,short sword', 50, 'Phthia:deep in good soil|Alus:by the salt|Alope:on the way to nowhere|Trachis:under the black rocks|Hellas:where they dance well'],
  Phylacian: ['achaean', 'achaean', 'spear,short sword', 40, 'Phylace:where the great house was never finished|Pyrasus:bright with Demeter’s flowers|Iton:among its sheep|Antron:with caves by the water|Pteleum:bedded in grass'],
  Pheraean: ['achaean', 'achaean', 'spear,javelin,long sword', 11, 'Pherae:where Apollo once minded the cows|Boebe:on the lake|Glaphyrae:in its hollow|Iolcus:where they built the first ship'],
  Meliboean: ['achaean', 'achaean', 'bow,bow,short sword', 7, 'Methone:with its boats pulled up|Thaumacia:over the plain like a balcony|Meliboea:where they dye the purple|Olizon:rough on the feet'],
  Triccan: ['achaean', 'achaean', 'spear,short sword,knife', 30, 'Tricca:where the healers come from|Ithome:all steps|Oechalia:with its archers'],
  Ormenian: ['achaean', 'achaean', 'spear,javelin', 40, 'Ormenium:back from the bay|Hypereia:by the good spring|Asterium:like a star on its hill|Titanus:white as a tooth'],
  Lapith: ['achaean', 'achaean', 'spear,axe,club', 40, 'Argissa:on the river bank|Gyrtone:in the horse-pastures|Orthe:upright on its hill|Elone:in the fen|Oloosson:white on its clay'],
  Perrhaebian: ['achaean', 'achaean', 'spear,javelin,axe', 22, 'Cyphus:in the upper valleys|Dodona:where the winters are, and the oak that speaks|Casthanaea:under the chestnuts'],

  Trojan: ['trojan', 'trojan', 'spear,spear,spear,long sword,curved sword,javelin,axe', 100, 'Troy:up in the wind|Troy:where the wells are deep|Troy:on the street of the bakers|Troy:just inside the gate|Thymbra:by Apollo’s wood|Rhoeteum:over the strait|Sigeum:where the ships are now|Ophrynium:on the brow of the land|Tenedos:in sight of the whole of the war|Lyrnessus:which was burned|Thebe:under Placus, which was burned|Pedasus:on its rock, which was burned|Chrysa:where the old priest lives|Cilla:by the shrine|Cabesus:over the hills'],
  Dardanian: ['trojan', 'dardanian', 'spear,spear,javelin,axe,long sword', 40, 'Dardania:on the knees of the mountain|Gargarus:close under the peak|Scepsis:high in the pines|Cebren:where the walls are red|Gergis:back in the hills|Neandria:on the bare top|Antandrus:where the timber comes down'],
  Zeleian: ['trojan', 'trojan', 'bow,bow,spear', 20, 'Zeleia:where the river runs dark|Adresteia:in the sheep country|Pityeia:in the pines|Apaesus:on the strait|Tereia:steep to the north'],
  Hellespontine: ['trojan', 'trojan', 'spear,javelin,long sword', 25, 'Percote:where it snows late|Arisbe:where one house by the road kept its door open|Sestus:on the far side of the narrows|Abydus:at the narrows|Practius:on its stream'],
  Pelasgian: ['trojan', 'trojan', 'spear,spear,club', 20, 'Larisa:in heavy plough-land|Cyme:where the women argue well'],
  Thracian: ['trojan', 'thracian', 'scythe-sword,scythe-sword,long sword,javelin,spear', 40, 'Aenus:at the mouth of the river|Ismarus:where the strong wine is|Salmydessus:where they live on wrecks|Doriscus:on the white beach|Byzia:where no swallow will nest|Zone:where the oaks came down once to hear music|Cypsela:in the corn|the Hebrus:where the ice goes out late'],
  Paeonian: ['trojan', 'paeonian', 'bow,bow,javelin,long sword', 20, 'Amydon:on the wide Axius|Bylazora:in the gap of the hills|Stobi:where two rivers meet|Doberus:where the houses stand on legs in the lake'],
  Paphlagonian: ['trojan', 'paphlagonian', 'javelin,axe,mace,spear', 25, 'Cytorus:in the box-wood|Sesamus:on the dark sea|Cromna:on its cliff|Aegialus:along the long beach|Erythini:under the red rocks|Enete:where the mules run wild'],
  Halizonian: ['trojan', 'paphlagonian', 'spear,maul,axe', 12, 'Alybe:where silver is born'],
  Mysian: ['trojan', 'phrygian', 'javelin,spear,club', 20, 'Teuthrania:on the Caicus|Dascylium:by the lake of birds|Cyzicus:on its neck of sand|Miletopolis:in the marsh'],
  Phrygian: ['trojan', 'phrygian', 'spear,axe,curved sword,javelin', 30, 'Ascania:by the lake|Gordium:where the wagons are|Celaenae:where a river comes out of a cave|Dorylaeum:over the hot springs|Pessinus:under the Mother’s mountain|Otroea:on the Sangarius'],
  Maeonian: ['trojan', 'phrygian', 'spear,curved sword,long sword', 20, 'Tarne:in rich soil|Hyde:under snow and Tmolus|Gygaea:among the reeds of its lake|Thyatira:in the poppies'],
  Carian: ['trojan', 'carian', 'curved sword,spear,sickle-sword,javelin', 25, 'Miletus:on its gulf|Mycale:out on the steep of the cape|Latmus:where the moon came down to a man|Mylasa:all in white stone|Iasus:where everyone fishes|Halicarnassus:round its harbour|Pedasa:in the hills behind|Labraunda:where the axe-god lives'],
  Lycian: ['trojan', 'lycian', 'spear,spear,curved sword,bow', 40, 'Xanthus:on the yellow river|Patara:behind its dunes|Tlos:on a crag full of tombs|Pinara:under the cliff with doors in it|Myra:where the river turns|Limyra:with fish that tell fortunes|Telmessus:where they read dreams|Phellus:in the cork-oaks|Arycanda:on the stairs of the hill'],
  Amazon: ['trojan', 'amazon', 'battle-axe,battle-axe,bow,javelin,spear', 12, 'Themiscyra:on the Thermodon|Lycastia:in the long grass|Chadesia:where the smiths are women|Sinope:on its neck of land'],
  Ethiopian: ['trojan', 'ethiopian', 'sickle-sword,javelin,bow,great spear', 60, 'Meroe:between two rivers|Napata:under the holy mountain|Kerma:behind walls of mud as thick as a house|Syene:where the noon goes straight down the well|Elephantine:where the boats must be carried|Sai:on its island'],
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
  many: 'breaker of ranks|a bad {man} to meet|who left the grass red|the thinner of columns', few: 'who did not get long|a quiet {man}|new to the line|of whom little is known|who came when {he} was called',
  behead: 'the reaper|who took heads like barley', sever: 'the pruner of men|who left them less than they were', gut: 'close and terrible with the blade', impale: 'whose thrust went through', execute: 'who finished what was begun|who did not leave them lying', leap: 'the leaper|who came down out of the sky', throw: 'the far-thrower|whose throw went over all the heads',
  shot: 'the patient archer|whose arrows arrived', riposte: 'quick with the answer|who gave back what {he} was given', disarm: 'who emptied hands', shieldkill: 'who fought with the rim', barehands: 'of the terrible hands', duel_won: 'who went out alone and walked back|who fought with both armies looking', spared: 'slow to finish a man|who let one go|whom somebody’s mother should thank',
  champion: 'the called-for|who went out for the rest', aristeia: 'whom a god looked at|bright for an hour', streak: 'who did not stop for breath', last_stand: 'last of the rank|who stood when the rest had gone', saved: 'shield of {his} friends|who looked round in time', body_won: 'who brought home the dead', body_lost: 'who went back too late', stripped: 'the well-armed, at others’ cost',
  gate: 'the shoulder at the gate', ship_burned: 'who carried the fire', ship_saved: 'who put out the fire', wall: 'first on the wall', rout: 'at whose shout they turned', mended: 'hard to kill|much mended', omen: 'whom the birds knew', funeral: 'who saw to the dead', race_won: 'the quick-footed', contest_won: 'who won the bronze at the games',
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
    adj: 'swift-footed', epithets: ['sacker of cities', 'the sea-goddess’s son', 'best of the Achaeans', 'quick to anger and quick on his feet', 'the short-lived'],
    motto: 'Long or bright. I was asked, and I answered.',
    portrait: 'He is the fastest thing on two feet, and has never once outrun himself. His mother came up out of the sea to tell him the terms: a long life that nobody sings, or this one. He was young and thought it was a choice. He plays the lyre well, to an audience of one friend. He can sit in his tent longer than an army can bear. When he walks into the line, men feel it the way cattle feel weather.',
    challenge: ['You should have stayed behind the others. It was working.', 'Tell me your father’s name. I send word when I can.', 'I am not angry with you. I want you to know that.', 'Look at the sea, if you like. I will wait.'],
    victory: ['That was not the one I was looking for.', 'Carry him gently. He came further forward than the rest.', 'Do not cheer. Count the ships, and do not cheer.', 'He was good. It took me until he was dead to see it.'],
    last: ['Well. It was bright.', 'Put me in the same jar with Patroclus. Promise it.', 'Mother. The water is cold today.'],
    rivals: { hector: 'The one man here I would have liked to know. I think of it afterwards, never before.', agamemnon: 'He took what had been given to me and called it order.', memnon: 'A goddess’s son, like me. By evening one of our mothers will be wearing black.' },
    home: '{He} had a lyre with a silver bar, and one listener, and horses that {he} talked to when there was nobody near.', lament: 'They say that a wave stood up, far out, on a flat sea, and came in alone to the beach.' }),
  patroclus: hero('patroclus', 'Patroclus', 'Menoetius', 'Opus', 'Myrmidon', 'achaean', 'spear', {
    adj: 'gentle', epithets: ['Achilles’ friend', 'the horseman', 'kind to everyone', 'in another man’s bronze'],
    motto: 'I know where the bandages are.',
    portrait: 'As a child he killed another child over a game of knucklebones. It was one flash of temper. He has been gentle ever since, on purpose, every day, as other men drill. He carves the meat at Achilles’ table and sees that the bread goes round. He knows the captives by name, and which of them has stopped eating. Nobody has seen him afraid except on another’s account. People forget that he can fight, and for a moment so does he.',
    challenge: ['I would rather be doing something else. So would you.', 'If you fall, I will see that you are given back.', 'They think I am him. Shall we not tell them?', 'Is there someone who should hear of this? Say the name.'],
    victory: ['Water. No, not for me.', 'He had a good arm. Put that in, if you tell it.', 'I never get used to it. I would worry about a man who did.', 'Shut his eyes, somebody. No. I will do it.'],
    last: ['He will be so angry.', 'Tell him to do nothing. Tell him I said so.', 'It was always too big for me, this bronze.'],
    rivals: { hector: 'He fights as I would, if it were my street. It makes it no easier.', sarpedon: 'He came by the longest road of any of them, and looked at me as if I were worth it.', agamemnon: 'I carry messages between two men who are both in the right. There is no heavier shield.' },
    home: '{He} knew which of the captives slept badly, and which of the horses, and saw to them both before supper.', lament: 'In a tent by the ships there was somebody tuning a lyre, who looked up, and then went on tuning.' }),
  ajax: hero('ajax', 'Ajax', 'Telamon', 'Salamis', 'Salaminian', 'achaean', 'great spear', {
    adj: 'huge', epithets: ['the wall of the Achaeans', 'bearer of the tower shield', 'who asks no god for anything', 'slow to speak and slow to fall'],
    motto: 'Get behind me.',
    portrait: 'Ask where the line held, and they point at him. He is the largest man in either army and takes no pleasure in it; doorways were a trouble to him as a boy. His shield is seven hides under a skin of bronze, and the smallest men in the army know exactly how much shade it gives. No god has ever been seen beside him, and he has not complained. He says little. He would like it noticed, though not mentioned.',
    challenge: ['I shall stand here. You come.', 'Have the first throw. It is only fair.', 'They sent me because I am slow to get tired.', 'Mind the shield. It has killed better men by falling over.'],
    victory: ['He hit hard. My arm is telling me about it.', 'I did not move. That is all I ever do.', 'Is there any bread?', 'Next to him, now. Who was standing next to him?'],
    last: ['Who has the left? Somebody take the left.', 'Let it be in daylight.', 'Tell my father that I was standing.'],
    rivals: { hector: 'We fought until dark, and then gave each other presents. I have never understood it.', odysseus: 'He talks the way I hold a shield. I do not say which is more use.', paris: 'I do not mind arrows. I mind where he stands to shoot them.' },
    home: '{He} had been a big baby, and an eagle had gone by on the right, and {he} had not had a light thing to carry since.', lament: 'It was very quiet there, and there was a great deal of daylight where {he} had been standing.' }),
  odysseus: hero('odysseus', 'Odysseus', 'Laertes', 'Ithaca', 'Ithacan', 'achaean', 'spear', {
    adj: 'many-minded', epithets: ['man of many turns', 'the long-headed', 'who means to go home', 'sacker of cities, by the back door'],
    motto: 'Whatever this is, I said it was a bad idea.',
    portrait: 'He did not want to come. He yoked an ox beside an ass and sowed salt, to show them he was mad, until somebody laid his baby son in front of the plough, and he turned it. That has been his whole war: ploughing round things. He is short in the leg and broad in the back. When he begins to speak you think him stupid, and by the end you have lent him your ship. He will get home. He has decided it.',
    challenge: ['There is a stone just behind your left heel. No? As you like.', 'We could both say that we looked, and missed each other.', 'I have a wife who will want to hear about this. Speak clearly.', 'I should have sent for you, if I had thought of it.'],
    victory: ['I do not count men. I count days.', 'That was closer than I shall tell it.', 'He would have made a good neighbour. I say it of very few.', 'Take the armour and leave the man. Somebody will come for him.'],
    last: ['Do not tell her how. Say it was sudden.', 'What a stupid place to stop.', 'I had just seen the way to do it.'],
    rivals: { ajax: 'There is no better man to be behind. He knows I think so, and wishes I thought something else.', achilles: 'I found him hidden among girls and fetched him here. He has forgiven me. I do not turn round to check.', paris: 'He broke the one law I live by, which is that a guest washes, eats, and goes.' },
    home: '{He} had built one bed with {his} own hands, round a tree, and could tell you each joint of it, and would.', lament: 'On a small hard island a woman bit off a thread, and looked up, and it was only the wind at the door.' }),
  diomedes: hero('diomedes', 'Diomedes', 'Tydeus', 'Argos', 'Argive', 'achaean', 'spear', {
    adj: 'loud-shouting', epithets: ['breaker of horses', 'who has marked two gods', 'Tydeus’ son', 'first awake and first over the ditch'],
    motto: 'If it bleeds, it can be argued with.',
    portrait: 'He is the youngest of the captains, and the one they wake first. His father was offered endless life on his last afternoon and threw it away for a mouthful of revenge. The son has thought about that, and keeps his temper as he keeps his horses, fed and tied. In one day he wounded two gods, and he speaks of it as of a mistake made in the dark. In council he says the short thing that everyone will agree to by evening.',
    challenge: ['Are you a god? I have to ask. It has come up before.', 'Your grandfather and mine may have been friends. No? Then come on.', 'You are holding it too tight.', 'Quickly. There are more of you.'],
    victory: ['Whose horses are those? They are mine now.', 'He was brave. It is not the same as being ready.', 'Good. Water, and then the next.', 'I have had harder mornings than that from my own father’s friends.'],
    last: ['Is it only this?', 'Tell Argos that I was well in front.', 'Hold the horses. They will be frightened.'],
    rivals: { hector: 'He is the reason that they are still there. Take him off the wall and it is only a wall.', aeneas: 'I had him, once, with a stone, and his mother came and got him. I have kept the horses.', agamemnon: 'He insulted me before the army, and I let him. I wanted to see which of us would remember it.' },
    home: '{He} had gone against Thebes when {his} beard was still thinking about it, and had not been home for a harvest since.', lament: 'His horses stood where he had left them, shaking their heads, with the reins on the ground.' }),
  menelaus: hero('menelaus', 'Menelaus', 'Atreus', 'Sparta', 'Laconian', 'achaean', 'spear', {
    adj: 'red-haired', epithets: ['good at the war-cry', 'the host', 'who always goes back', 'Atreus’ younger son'],
    motto: 'I only want what was at my table.',
    portrait: 'All of this is for him, and he knows what they are thinking when they look at him. He is red-haired and broad, easily wounded, and always goes back. He was away burying his grandfather when the guest packed; he had poured that guest’s wine himself. He speaks fast and to the point. When a common soldier goes down he walks out to stand over him, and is surprised to be thanked. He has rehearsed what he will say to her. It keeps changing.',
    challenge: ['You did not take her. But you are standing in front of the man who did.', 'I have been hit by better men than you, and here I am.', 'I kept a good table once. Come on.', 'All right. Let us get this one done.'],
    victory: ['That is one less between us.', 'Leave him his ring. I know what they are for.', 'My brother will say I should have waited.', 'I am all right. It is an old one that has opened.'],
    last: ['I had thought what to say to her.', 'Is that all of it? All of that, for this?', 'Tell my brother to go home.'],
    rivals: { paris: 'I taught him where the good path was, the first morning, to see the river. I think of that more than the rest.', hector: 'If he had been the guest and the other one the brother, we should all be at home.', agamemnon: 'He came for me. He paid more than I would have asked. I cannot ever say so.' },
    home: '{He} kept, in a box by the bed, one sandal; it had been left in the hall, and it was not {hs}.', lament: 'So the man whom it all was about was out of it; and nobody, after a moment, went home.' }),
  agamemnon: hero('agamemnon', 'Agamemnon', 'Atreus', 'Mycenae', 'Mycenaean', 'achaean', 'spear', {
    adj: 'wide-ruling', epithets: ['lord of men', 'shepherd of the host', 'Atreus’ elder son', 'who gave a daughter for a wind'],
    motto: 'Someone has to be the one they blame.',
    portrait: 'He gave his daughter for a wind. Everything he has done since has been done by the man who did that. He owns the most ships, the worst dreams, and a staff that a god is said to have carved. He is brave in front of an army and small in front of a man who does not need him. He counts: ships, jars, days, insults. He would give the whole of it back for one thing, and it is not a thing that is given back.',
    challenge: ['Kneel, and I will think about it. No? Good.', 'A thousand ships, and I have to do this myself.', 'You are a very small part of what I came for.', 'I have paid more for this ground than you could count.'],
    victory: ['Write him down. How many is that?', 'I have not sat by a fire and watched the whole of this war. Remember it.', 'Leave me here a moment. Then sound the advance.', 'The gods owe me that one, and several others.'],
    last: ['I would have given it back.', 'See that they do not quarrel over the ships.', 'She had her hair in ribbons. I remember it.'],
    rivals: { achilles: 'He is worth a host, and he costs one.', hector: 'A king’s son, defending his father’s door. I have not been able to make him hateful. I have tried.', odysseus: 'He tells me what I have decided. It saves time.' },
    home: '{He} did not sleep in the hour before dawn, and had not since Aulis, whichever way the wind was.', lament: 'And a hundred ships had no master; and each of the kings, very quietly, looked at the staff.' }),
  hector: hero('hector', 'Hector', 'Priam', 'Troy', 'Trojan', 'trojan', 'spear', {
    adj: 'bright-helmed', epithets: ['breaker of horses', 'the bar of the gate', 'Priam’s son', 'who alone kept Troy', 'Andromache’s husband'],
    motto: 'Open the gate. I will go.',
    portrait: 'He would rather be breaking horses. He knows the gate-men by name, and which of the bakers has lost a son; someone told him once that it was good policy, and he had to have that explained. He did not want this war. For nine years he has thought a little less of his brother each morning, and has gone out each morning. He is afraid of one thing, which is to be seen to be. When he takes off the helmet his son stops crying.',
    challenge: ['That is my house, behind me. You understand.', 'Let us agree about the bodies first.', 'I have no quarrel with you but the beach.', 'If you want to go back to your ships, I will look at the hills for a while.'],
    victory: ['Give him to his friends. I said that I would.', 'One. How many did they bring?', 'Is the gate shut? Is the boy indoors? Then it is well.', 'They will come again tomorrow. Get something to eat.'],
    last: ['Get them down off the wall. Do not let them watch.', 'The bar. See to the bar.', 'I was so nearly at the gate.'],
    rivals: { achilles: 'I have seen him close to three times, and each time I thought: so that is what it looks like.', paris: 'He is my brother. I have run out of other things to say about him.', ajax: 'An honest wall. I would sooner knock there than anywhere.' },
    home: '{He} had taken {his} helmet off that same week, in the street, for a child who was frightened by horsehair.', lament: 'Up in the house there was water already hot for him, and nobody liked to put out the fire.' }),
  paris: hero('paris', 'Paris', 'Priam', 'Troy', 'Trojan', 'trojan', 'bow', {
    adj: 'beautiful', epithets: ['Helen’s husband', 'the bowman', 'whom the mountain gave back', 'the guest'],
    motto: 'I am not sorry. I have tried to be.',
    portrait: 'They put him out on the mountain to die because of a dream, and a bear fed him. So he grew up with herdsmen, handsome, lucky and nobody’s son, and has never quite believed that a door could be shut. He is the best bowman in Troy. He is not a coward; he only cannot imagine, until it is happening, that anyone wishes him harm. He sings well, and they have stopped asking him to. Rooms go quiet when he comes in, and he thinks it is the singing.',
    challenge: ['You are standing with the sun in your face. Did nobody tell you?', 'I would rather have met you at a dance.', 'Is this about her? It generally is.', 'My brother says I should aim lower. We shall see.'],
    victory: ['You see? I do come out.', 'Did anyone see that? No. Of course not.', 'He ought to have ducked. I would have.', 'Do not tell Hector I was humming.'],
    last: ['Is she watching?', 'It never looked so far, from the hill.', 'Tell Hector … no. Tell him nothing.'],
    rivals: { menelaus: 'I liked him. No one ever believes that. He showed me the river.', hector: 'He carries me about like a stone in his shoe, and will not let anyone else take it out.', achilles: 'Everybody watches his spear. I have been looking at how he puts down his feet.' },
    home: '{He} still knew the goats’ names, on Ida, and the one tune that fetched them, and sometimes at night {he} would whistle it.', lament: 'High on the mountain a woman who had been his wife once put down what she was holding, and picked it up.' }),
  aeneas: hero('aeneas', 'Aeneas', 'Anchises', 'Dardania', 'Dardanian', 'trojan', 'spear', {
    adj: 'steady', epithets: ['Anchises’ son', 'the Dardanian', 'whom the gods keep putting back', 'captain of the hill towns'],
    motto: 'Someone will have to carry this.',
    portrait: 'His mother is a goddess, and has never stayed long enough to be asked about it. He was brought up on Ida among nymphs and cowherds, and leads the men of the hill towns, who do not love Priam’s house and are never seated well at its feasts. He notices, and comes anyway. He is the man who counts the children at a river crossing. Twice a god has lifted him out of a fight he was losing, and he has found no polite way to say how that feels.',
    challenge: ['I should tell you that I am sometimes taken away in the middle.', 'We could stand here giving our pedigrees until dark. Shall we not?', 'I have people to get home. Forgive me.', 'You have a brave face. Keep the shield in front of it.'],
    victory: ['How many of ours are up? Count again.', 'Leave him where his friends can find him.', 'That was mine, I think. No cloud, no hand. Mine.', 'Drink, and close up. We are not done.'],
    last: ['Is my father off the hill?', 'Take the boy’s hand. Do not let go of it at the corners.', 'So it was only meant to go this far.'],
    rivals: { diomedes: 'He broke my hip with a stone and stole two horses. I dream about the horses.', hector: 'He asks me what I think, in front of his father. There is no one else in that house who does.', achilles: 'He once told me to go home, quite kindly, before he tried to kill me.' },
    home: '{He} had carried {his} father up to bed since the old man’s legs went; it was nothing, {he} said; it was practice.', lament: 'An old man in the hill country put out his hand to be helped to his feet, and held it there.' }),
  sarpedon: hero('sarpedon', 'Sarpedon', 'Zeus', 'Xanthus', 'Lycian', 'trojan', 'spear', {
    adj: 'godlike', epithets: ['captain of the Lycians', 'Zeus’ son, though he seldom mentions it', 'the far-comer', 'who first got a hand on the wall'],
    motto: 'They gave me the good land. This is the rent.',
    portrait: 'He has come further than anyone, for less reason. In Lycia he has a wife, a son who was at the breast when he left, and a river valley full of vines. No Achaean ever stole even a goat from him. He has thought about why they hand him the first cup at home, and concluded that it has to be paid for, and that this is the price. They say Zeus is his father. He speaks of it as of a rich uncle who has never sent anything.',
    challenge: ['I have come a long way for this. Do it properly.', 'There is no reason for you and me. That makes it cleaner.', 'My men are watching, and so are yours. Stand up straight.', 'If we lived for ever I should not be here, and nor would you.'],
    victory: ['That was well done on both sides.', 'Pour something on the ground for him. Not the bad wine.', 'It is a strange thing to have crossed a country for.', 'Close up, Lycians. They like us less than ever.'],
    last: ['Glaucus. Do not let them have the armour.', 'The vines will want cutting back by now.', 'Father, if that was you, you took your time.'],
    rivals: { patroclus: 'In that armour he comes on like a storm with someone frightened inside it.', hector: 'He sends us where it is worst, and then he comes there. I can forgive him the first for the second.', ajax: 'I got my hand to their wall, and he was on the other side of it. He generally is.' },
    home: '{He} had a boy who had not been weaned when the messenger came, and would be herding by now.', lament: 'It rained for a moment out of a clear sky, a few warm drops, and men looked at the red on their hands.' }),
  penthesilea: hero('penthesilea', 'Penthesilea', 'Ares', 'Themiscyra', 'Amazon', 'trojan', 'battle-axe', {
    adj: 'war-loving', epithets: ['queen of the Amazons', 'daughter of Ares', 'who laughed coming in', 'sister of Hippolyta'],
    motto: 'I came here to lose something. Stand in front of it.',
    portrait: 'She threw at a deer in the half light and killed her sister. There is no washing that off at home, so she rode to the biggest war there was, to be made clean or be finished, whichever was quicker. She came in with twelve friends after Hector’s burning, when the city had stopped hoping, and they danced in the streets, and Andromache went indoors. She laughs easily. She sleeps on the ground beside her horse. She has promised them Achilles, and she keeps her promises.',
    challenge: ['They told me the Achaeans were tall.', 'You were hoping for somebody else? So was I.', 'My father invented this. Shall I show you?', 'Do not be gallant. I have seen men die of it.'],
    victory: ['Not him either. Where does he sit, this Achilles?', 'Tell them a woman did it, if anyone feels like singing.', 'He was quick. My sister was quicker.', 'Somebody hold my horse. I want to look at this one’s face.'],
    last: ['There, Hippolyta. Even.', 'See that my horse is walked.', 'Is it off me now? Look and tell me.'],
    rivals: { achilles: 'Every man in this place lowers his voice for him. I should like to hear him raise his.', hector: 'I came a month late. I would have liked to ride on his left hand.', ajax: 'He laughed when he saw us, and looked again, and stopped. I count that as manners.' },
    home: '{He} had had a sister, and a grey dawn, and a deer that moved; {he} never spoke of the deer.', lament: 'When they took off the helmet the shouting went out of the whole of that field, like a tide.' }, true),
  memnon: hero('memnon', 'Memnon', 'Tithonus', 'Napata', 'Ethiopian', 'trojan', 'sickle-sword', {
    adj: 'dark-shining', epithets: ['son of the Dawn', 'king of the Ethiopians', 'whom Troy waited for', 'handsomest man in either army'],
    motto: 'My mother gets up early for me.',
    portrait: 'He marched from the edge of the world because an uncle asked him. His mother is the Dawn, who comes round each morning and has to leave. His father was given endless life and not endless youth, and is now a voice in a shut room, like a cricket. So he has seen both ends of forever, and wants neither. He is courteous, very tall, and in no hurry. Asked at the feast what he would do, he said that they would see it tomorrow, or not.',
    challenge: ['We have walked since the last harvest but one. I hope that you are he.', 'You have the sea at your back. We have only the way we came.', 'Forgive me. I do not know your name, and it seems wrong.', 'It is early. Good. She will be able to see.'],
    victory: ['Cover his face. The sun is strong here for you people.', 'That was the first of what I came for.', 'Tell the king that his gate may stay open a little.', 'He was somebody. Find out who.'],
    last: ['Let it be before it is light. Do not let her see.', 'My father will have to be told, and he will have to go on hearing it.', 'So far to come. Well. It was good to walk.'],
    rivals: { achilles: 'We have the same smith and the same sort of mother. I should like to have talked first.', hector: 'I came for a cousin’s sake, and walked in behind his ashes.', diomedes: 'They say he has wounded gods. I should like to ask him whether it helped.' },
    home: '{He} came from where the noon has no shadow, and a river that rises without any rain, and could not make them believe it.', lament: 'The dew was heavy next morning on everything, stones, bronze, the open hands; and men said, it is only the dew.' }),
};
const BY_NAME = new Map(Object.values(HEROES).map((h) => [h.person.name, h]));
/** The lore of a hero, if this person is one. */
export const heroOf = (p: Person | undefined): HeroLore | undefined => (p && (p.hero || p.name === 'Penthesilea') ? BY_NAME.get(p.name) : undefined);
/** A clean Person for the record. */
export const heroPerson = (id: HeroId): Person => ({ ...HEROES[id].person });
export const HERO_IDS = Object.keys(HEROES) as HeroId[];

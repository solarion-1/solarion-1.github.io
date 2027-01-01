import fs from "node:fs/promises";
import path from "node:path";

const sourceUrl = "https://raw.githubusercontent.com/bubbls/ugs-singlefile/main/games.js";
const gameBase = "https://raw.githack.com/bubbls/ugs-singlefile/main/UGS-Files/";
const response = await fetch(sourceUrl);
if (!response.ok) throw new Error("Could not download the game catalog: " + response.status);
const source = await response.text();

const match = source.match(/let\s+files\s*=\s*\[([\s\S]*?)\];/);
if (!match) throw new Error("The upstream game catalog format changed.");

const sourceNames = [...match[1].matchAll(/"((?:\\.|[^"\\])*)"/g)]
  .map(item => item[1].replace(/\\(["\\])/g, "$1"));

const titleOverrides = {
  "1": "1",
  "10minutestildawn": "10 Minutes Till Dawn",
  "1v1lol": "1v1.LOL",
  "2048": "2048",
  "2048cupcakes": "2048 Cupcakes",
  "adofai": "A Dance of Fire and Ice",
  "adarkroom": "A Dark Room",
  "angrybirdsspace": "Angry Birds Space",
  "balatrogba": "Balatro",
  "bloonstd1": "Bloons TD 1",
  "bloonstd2": "Bloons TD 2",
  "bloonstd3": "Bloons TD 3",
  "bloonstd4": "Bloons TD 4",
  "bloonstd5": "Bloons TD 5",
  "btd1": "Bloons TD 1",
  "btd5": "Bloons TD 5",
  "cookieclicker": "Cookie Clicker",
  "clashofvikings": "Clash of Vikings",
  "dokidokiliteratureclub": "Doki Doki Literature Club",
  "eaglercraftbeta13offline": "Eaglercraft Beta 1.3 (Offline)",
  "eaglercraftindevoffline": "Eaglercraft Indev (Offline)",
  "eaglercraftl19v070offlinesigned": "Eaglercraft L 1.9 v0.7.0 (Offline, Signed)",
  "fifa2000": "FIFA 2000",
  "fnfshucksv2": "Friday Night Funkin': Shucks V2",
  "geometrydash": "Geometry Dash",
  "mariokart64": "Mario Kart 64",
  "minecraft": "Minecraft",
  "mspacman": "Ms. Pac-Man",
  "pokemonperfectemerald55": "Pokémon Perfect Emerald 5.5",
  "run2": "Run 2",
  "smashremix201": "Smash Remix 2.0.1",
  "supermario64": "Super Mario 64",
  "tetris": "Tetris",
  "theimpossiblequiz": "The Impossible Quiz",
  "theimpossiblequiz2": "The Impossible Quiz 2",
  "undertale": "Undertale"
};

const words = new Set((
  "a an and of the to in on at for from with without by vs versus x is it my your our " +
  "game games adventure adventures arcade action alien aliens all alone among angry animal " +
  "animals another apocalypse apple army art assassin asteroids attack auto back bad ball " +
  "balls bandicoot bank baseball basketball battle battles bay bear beat beauty behind big " +
  "bike bikes bit black blast blaster blitz block blocks blood blue board bob bomber bomb " +
  "boss bowling box brain break breakout brothers bubble bubbles build builder building " +
  "bullet bullets burger burn bus call captain car cars card cards castle cat catch cave " +
  "caveman center chaos chase chef chess chicken chief child chill city classic clicker " +
  "climb club code coin color combat commander conquest control cooking cool cop craft " +
  "crash crazy creature creep crime crossing crossy crystal cube cup cut cyber dance dark " +
  "dash day dead death defense defender demon demons destroy detective devil diamond dig " +
  "dino dinosaur dirt disk dive doctor dog dogs doom dragon dragons draw dream drift driver " +
  "driving drop duck ducks dungeon dungeons earth east easy eat edge eight elder electric " +
  "element empire end endless enemy escape escape from evil evolution extreme face factory " +
  "fall family fantasy farm fast fighter fighting final fire fish fishing fit five flash " +
  "flight flip floor flying football forest four fox free friends frog frogs frontier fruit " +
  "fun funny galaxy game garden gears gem general ghost ghosts giant girl girls go goal golf " +
  "gold golf good grand granny gravity great green grid ground grow gun guns hack hacker " +
  "half halloween hammer hand hands hard harvest haunted head heads heart heaven hero heroes " +
  "high hill hit hockey home horror horse horses hot house hover human hunt hunter ice idle " +
  "impossible inca incredible indie infinite island islands jack jam japan jet jim job jump " +
  "jungle kart king kingdom knight knights lab land last legend legends lego lemon level life " +
  "light lightning little live lizard lol london loop lord lost love machine madness magic " +
  "mansion mario mars martial master match maze mech medal mega megaman memory metal metro " +
  "mickey micro midnight mighty military mine miner minigolf mini missile mission mod mode " +
  "monkey monster monsters moon mortal moto motorcycle mountain mouse move movie mr ms music " +
  "mystery myth ninja nitro noob normal north nova number obstacle odd office offline old one " +
  "online operation operator orange orb out over owl pac pack paint panda panic paper park " +
  "parking party pass path patrol penguin people perfect pet phantom phoenix piano pilot pin " +
  "pinball pink pirate pirates pixel planet platform play player playing plinko plus poker " +
  "police pool pop portal power princess prison pro project puzzle quest race racer racing " +
  "radical raid rail rally ramp random ranger rapid rat rats ray red remake rescue retro " +
  "revenge revenge road robot robots rock rocket rogue roller room rooms run runner rush " +
  "saga sailor sam samurai santa school score scape scary scramble sea search secret sector " +
  "series shadow shark ship shooter shooting shoot shop showdown side simulator single skate " +
  "ski sky slam slayer slice slime slither slot small smash snake snow soccer sonic soul " +
  "space spark special speed spider spin spirit splat sport sports square star stars state " +
  "stick stickman sticks stone storm story street strike striker stunt submarine subway " +
  "summer sun super survival survivor sword swords symphony system tank tanks tap taxi team " +
  "tech tennis terminator test texas the thief thieves thing third three throw thunder time " +
  "tiny titan toad tower towers town track tractor train transformer transport trap treasure " +
  "trial trick triple trouble truck trucks turbo turn twin two ultimate ultra underground " +
  "unfair universe unlock unlocked up urban use vampire versus video village virus war wars " +
  "water way weapon weapons west wheel wheels white wild wilderness wind wings winter wizard " +
  "wizardry world worlds worm worms wrestling xeno year yellow you zombie zombies zone " +
  "pokemon pokémon mario luigi yoshi zelda kirby sonic tails knuckles crash spyro donkey kong " +
  "angry birds bloons pacman pac man galaga frogger digdug dig dug contra castlevania metroid " +
  "final fantasy dragon quest street fighter mortal kombat mega man megaman fire emblem " +
  "advance wars earthbound mother chrono trigger harvest moon animal crossing pokemon stadium " +
  "super smash bros smash bros mario kart mario party mario world mario land mario maker " +
  "new super mario bros super mario bros super mario odyssey super mario sunshine super mario " +
  "super mario galaxy super mario wonder super mario 64 super mario rpg mario bros mario dx " +
  "sonic the hedgehog sonic adventure sonic mania sonic classic sonic 3 sonic 2 sonic cd " +
  "geometry dash bloons td friday night funkin five nights freddy baldi basics bad ice cream " +
  "learn to fly impossible quiz papa louie papa's papa johns duck life fireboy watergirl " +
  "run three run 3 bitlife bit life subway surfers temple run slope minecraft eaglercraft " +
  "fnaf fnf nba nfl nhl wwe fifa pes gta gta vice city gta san andreas cod call of duty " +
  "zelda oot majora mask botw totk nes snes n64 gba gbc gb ds 3ds ps1 ps2 ps3 xbox psp " +
  "td 3d 2d io rpg fps mmorpg html css"
).split(/\s+/));

const wordScore = word => word.length * word.length + (word.length >= 5 ? 5 : 0);
function splitCompound(value) {
  const input = value.toLowerCase();
  const best = Array(input.length + 1).fill(null);
  best[0] = { score: 0, parts: [] };
  for (let i = 0; i < input.length; i++) {
    if (!best[i]) continue;
    for (let j = i + 1; j <= input.length; j++) {
      const word = input.slice(i, j);
      if (!words.has(word)) continue;
      const score = best[i].score + wordScore(word);
      if (!best[j] || score > best[j].score) best[j] = { score, parts: [...best[i].parts, word] };
    }
  }
  const result = best[input.length];
  return result && result.parts.length > 1 ? result.parts : null;
}

function titleOf(file) {
  let raw = file.replace(/^cl/i, "");
  raw = raw.replace(/\s*\((?:1|2)\)\s*$/i, "");
  const overrideKey = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (titleOverrides[overrideKey]) return titleOverrides[overrideKey];

  let value = raw
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/([A-Za-z])(\d)/g, "$1 $2")
    .replace(/(\d)([A-Za-z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  value = value.replace(/\bv(\d+(?:\.\d+)*)\b/gi, "v$1");
  value = value.split(" ").map(token => {
    if (/^(td|nes|snes|n64|gba|gbc|ps1|ps2|ps3|xbox|ds|3ds|3d|2d|io|rpg|fps|fnf|fifa|nba|nfl|nhl|wwe|gta|cod|bmx|smb|snes|sms|sotn)$/i.test(token)) return token.toUpperCase();
    if (/^\d+(?:\.\d+)*$/.test(token)) return token;
    if (/^v\d/i.test(token)) return "v" + token.slice(1);
    return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
  }).join(" ");

  if (/^[a-z0-9]+$/i.test(raw)) {
    const alpha = raw.replace(/\d+(?:\.\d+)*/g, "");
    const numbers = raw.match(/\d+(?:\.\d+)*/g) || [];
    const parts = splitCompound(alpha);
    if (parts) value = parts.map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(" ") + (numbers.length ? " " + numbers.join(" ") : "");
  }
  value = value.replace(/\bPacman\b/gi, "Pac-Man")
    .replace(/\bPokemon\b/gi, "Pokémon")
    .replace(/\bVs\b/g, "vs.")
    .replace(/\bAnd\b/g, "and")
    .replace(/\bThe\b/g, "the")
    .replace(/\bOf\b/g, "of")
    .replace(/\bA\b/g, "A");
  return value || file;
}

function normalizedIdentity(file) {
  let value = file.replace(/^cl/i, "");
  value = value.replace(/\s*\((?:1|2)\)\s*$/i, "");
  value = value.replace(/[^a-z0-9.]/gi, "").toLowerCase();
  const aliases = {
    "btd5": "bloonstd5",
    "bloonstd5": "bloonstd5",
    "eaglercraftbeta13offline": "eaglercraftbeta13offline",
    "eaglercraftbeta1.3offline": "eaglercraftbeta13offline",
    "heartandsoul121": "heartandsoul121",
    "heartandsoul1.2.1": "heartandsoul121",
    "pokemonperfectemerald55": "pokemonperfectemerald55",
    "pokemonperfectemerald5.5": "pokemonperfectemerald55",
    "smashremix201": "smashremix201",
    "smashremix2.0.1": "smashremix201"
  };
  return aliases[value] || value;
}

const unique = new Map();
for (const file of sourceNames) {
  const key = normalizedIdentity(file);
  if (!unique.has(key)) {
    unique.set(key, file);
    continue;
  }
  const previous = unique.get(key);
  const rank = name => {
    const copySuffix = /\s*\((?:1|2)\)\s*$/i.test(name) ? 1 : 0;
    const punctuation = /[-_]/.test(name) ? 1 : 0;
    return copySuffix * 2 + punctuation;
  };
  if (rank(file) < rank(previous)) unique.set(key, file);
}

const games = [...unique.values()].map(file => {
  const title = titleOf(file);
  return { file, title, slug: "" };
}).sort((a, b) =>
  a.title.localeCompare(b.title, undefined, { sensitivity: "base" }) ||
  a.file.localeCompare(b.file)
);

const usedSlugs = new Set();
for (const game of games) {
  const base = game.title.toLowerCase().normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "game";
  game.slug = base;
  let number = 2;
  while (usedSlugs.has(game.slug)) game.slug = base + "-" + number++;
  usedSlugs.add(game.slug);
}

const escapeHtml = value => value.replace(/[&<>"']/g, char => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
})[char]);

const outDir = path.join("games", "library");
await fs.rm(outDir, { recursive: true, force: true });
await fs.mkdir(outDir, { recursive: true });

for (const game of games) {
  const src = gameBase + encodeURIComponent(game.file + ".html");
  const html = [
    "<!doctype html>",
    '<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta name="theme-color" content="#080d18"><title>' + escapeHtml(game.title) + ' | Solarion</title>',
    "<style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#050912;color:#edf4ff;font:14px system-ui}header{height:46px;display:flex;align-items:center;gap:14px;padding:0 14px;background:#101a2c}a{color:#69e3ef;text-decoration:none}strong{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}iframe{display:block;width:100%;height:calc(100% - 46px);border:0;background:#000}</style></head>",
    '<body><header><a href="/activities.html">← Activity library</a><strong>' + escapeHtml(game.title) + '</strong><a href="' + src + '" target="_blank" rel="noopener">Open source game</a></header>',
    '<iframe src="' + src + '" allow="autoplay; fullscreen; gamepad; clipboard-read; clipboard-write" allowfullscreen></iframe></body></html>'
  ].join("\n");
  await fs.writeFile(path.join(outDir, game.slug + ".html"), html);
}

const catalog = games.map(game => ({
  title: game.title,
  url: "/games/library/" + game.slug + ".html"
}));
await fs.writeFile("games/catalog.json", JSON.stringify(catalog, null, 2));
console.log("Generated " + games.length + " unique, alphabetized game pages from " + sourceNames.length + " upstream entries.");

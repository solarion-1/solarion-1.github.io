import fs from "node:fs/promises";
import path from "node:path";

const sourceUrl = "https://raw.githubusercontent.com/bubbls/ugs-singlefile/main/games.js";
const gameBase = "https://raw.githack.com/bubbls/ugs-singlefile/main/UGS-Files/";
const response = await fetch(sourceUrl);
if (!response.ok) throw new Error("Could not download the game catalog: " + response.status);
const source = await response.text();

const match = source.match(/let\s+files\s*=\s*\[([\s\S]*?)\];/);
if (!match) throw new Error("The upstream game catalog format changed.");

const names = [...match[1].matchAll(/"((?:\\.|[^"\\])*)"/g)]
  .map(item => item[1].replace(/\\(["\\])/g, "$1"));

const titleOf = file => file.replace(/^cl/i, "").replace(/([a-z])([A-Z])/g, "$1 $2")
  .replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim() || file;

const escapeHtml = value => value.replace(/[&<>"']/g, char => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
})[char]);

const slugBase = value => value.toLowerCase().normalize("NFKD")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "game";

const used = new Set();
const games = names.map(file => {
  const title = titleOf(file);
  const base = slugBase(title);
  let slug = base;
  let number = 2;
  while (used.has(slug)) slug = base + "-" + number++;
  used.add(slug);
  return { file, title, slug };
}).sort((a, b) =>
  a.title.localeCompare(b.title, undefined, { sensitivity: "base" }) ||
  a.file.localeCompare(b.file)
);

const outDir = path.join("games", "library");
await fs.rm(outDir, { recursive: true, force: true });
await fs.mkdir(outDir, { recursive: true });

for (const game of games) {
  const src = gameBase + encodeURIComponent(game.file + ".html");
  const html = [
    "<!doctype html>",
    '<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta name="theme-color" content="#080d18"><title>' + escapeHtml(game.title) + ' | Solarion Arcade</title>',
    "<style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#050912;color:#edf4ff;font:14px system-ui}header{height:46px;display:flex;align-items:center;gap:14px;padding:0 14px;background:#101a2c}a{color:#69e3ef;text-decoration:none}strong{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}iframe{display:block;width:100%;height:calc(100% - 46px);border:0;background:#000}</style></head>",
    '<body><header><a href="/arcade.html">← Arcade</a><strong>' + escapeHtml(game.title) + '</strong><a href="' + src + '" target="_blank" rel="noopener">Open source game</a></header>',
    '<iframe src="' + src + '" allow="autoplay; fullscreen; gamepad; clipboard-read; clipboard-write" allowfullscreen></iframe></body></html>'
  ].join("\n");
  await fs.writeFile(path.join(outDir, game.slug + ".html"), html);
}

const catalog = games.map(game => ({
  title: game.title,
  url: "/games/library/" + game.slug + ".html"
}));
await fs.writeFile("games/catalog.json", JSON.stringify(catalog, null, 2));
console.log("Generated " + games.length + " individual game pages in alphabetical order.");

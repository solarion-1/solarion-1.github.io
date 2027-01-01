import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const ignored = new Set([".git", ".github", "node_modules", "dist"]);
const htmlFiles = [];

async function walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".html")) htmlFiles.push(full);
  }
}

await walk(root);
if (!htmlFiles.length) throw new Error("No HTML pages found.");

const missing = [];
const checked = new Set();
const linkPattern = /(?:href|src)\s*=\s*["']([^"'#]+)["']/gi;

for (const file of htmlFiles) {
  const html = await fs.readFile(file, "utf8");
  for (const match of html.matchAll(linkPattern)) {
    const value = match[1].trim();
    if (!value || /^(?:https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(value)) continue;
    let clean;
    try {
      clean = decodeURIComponent(value.split("?")[0]);
    } catch {
      missing.push({ from: path.relative(root, file), target: value, original: value + " (invalid URL encoding)" });
      continue;
    }
    const target = path.resolve(path.dirname(file), clean.startsWith("/") ? "." + clean : clean);
    if (checked.has(target)) continue;
    checked.add(target);
    try {
      await fs.access(target);
    } catch {
      missing.push({ from: path.relative(root, file), target: path.relative(root, target), original: value });
    }
  }
}

if (missing.length) {
  console.error("Local asset/link check failed:");
  for (const item of missing.slice(0, 80)) console.error(`- ${item.from} -> ${item.original} (missing: ${item.target})`);
  if (missing.length > 80) console.error(`...and ${missing.length - 80} more.`);
  process.exitCode = 1;
} else {
  console.log(`Site check passed: ${htmlFiles.length} HTML pages and ${checked.size} local references checked.`);
}

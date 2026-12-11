// Boost X daily 20261211 — entry program (Node 22, standard library only).
//
// POSTS.json at the repository root lists the addresses of our X posts
// for this bounty. This program checks the list's shape and copies the
// file unchanged into the output directory the harness collects.
//
// Environment:
//   MAKEFUN_BOT_DIR    folder that holds POSTS.json (default ".")
//   MAKEFUN_OUTPUT_DIR folder to write POSTS.json into (default "/output")
//
// POSTS.json lists the four quote-post addresses published for this
// round (one per play code, in play-code order).

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const source = join(botDir, "POSTS.json");

function reject(reason: string): never {
  console.error(`POSTS.json rejected: ${reason}`);
  process.exit(1);
}

let rawText = "";
try {
  rawText = readFileSync(source, "utf8");
} catch {
  reject(`cannot read ${source}`);
}

let document: unknown;
try {
  document = JSON.parse(rawText);
} catch {
  reject("file is not valid JSON");
}

const posts = (document as { posts?: unknown })?.posts;
if (!Array.isArray(posts)) reject('"posts" must be an array');
if (posts.length < 1 || posts.length > 4)
  reject(`expected between 1 and 4 post addresses, found ${posts.length}`);

const addressShape =
  /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)$/;
const accounts = new Set<string>();
const seenIds = new Set<string>();

for (const item of posts) {
  if (typeof item !== "string") reject("every post address must be a string");
  const parts = addressShape.exec(item);
  if (!parts) reject(`not an X post address: ${item}`);
  if (parts[2].length < 10)
    reject(`post id too short to be a real X status id: ${item}`);
  accounts.add(parts[1].toLowerCase());
  if (seenIds.has(parts[2])) reject(`post id listed twice: ${parts[2]}`);
  seenIds.add(parts[2]);
}

if (accounts.size !== 1)
  reject(`posts must all come from one account, found ${[...accounts].join(", ")}`);

mkdirSync(outputDir, { recursive: true });
copyFileSync(source, join(outputDir, "POSTS.json"));
console.log(`copied ${posts.length} post address(es) to ${join(outputDir, "POSTS.json")}`);

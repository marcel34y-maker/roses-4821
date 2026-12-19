// Locks every readable note in notes.json using lock.json's public key.
// Run from the repo root:  node tools/seal-notes.mjs
// Never needs the passcode. Already-locked notes are left as they are.
import { readFileSync, writeFileSync } from "node:fs";
import { sealNote, isSealed } from "../lock.js";

const lock = JSON.parse(readFileSync("lock.json", "utf8"));
const notes = JSON.parse(readFileSync("notes.json", "utf8"));

let sealed = 0;
for (const [day, v] of Object.entries(notes.notes || {})) {
  if (!isSealed(v) && v) { notes.notes[day] = await sealNote(lock, v); sealed++; }
}
notes.backup = await Promise.all((notes.backup || []).map(async (v) => (isSealed(v) ? v : (sealed++, sealNote(lock, v)))));

writeFileSync("notes.json", JSON.stringify(notes, null, 2) + "\n");
console.log(`locked ${sealed} note(s)`);

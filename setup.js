import { createLock, unlock, sealNote, openNote } from "./lock.js";

const $ = (id) => document.getElementById(id);
const status = (msg, bad = false) => { $("status").textContent = msg; $("status").classList.toggle("bad", bad); };

$("show").addEventListener("change", () => {
  const t = $("show").checked ? "text" : "password";
  $("pass1").type = t; $("pass2").type = t;
});

$("make").addEventListener("click", async () => {
  const p1 = $("pass1").value, p2 = $("pass2").value;
  const numeric = /^\d+$/.test(p1);
  if (numeric && p1.length < 8) return status("Use at least 8 numbers (4 can be cracked in minutes). Example: a date like 08292026.", true);
  if (!numeric && p1.length < 10) return status("Make it at least 10 characters, or 8+ numbers.", true);
  if (p1 !== p2) return status("Those two don't match. Try again.", true);
  $("make").disabled = true;
  status("Making the lock… (a few seconds)");
  try {
    const lock = await createLock(p1);
    if (numeric) lock.numeric = true;          // her phone shows the number keypad
    // prove it works before handing it over
    const key = await unlock(lock, p1);
    const test = await openNote(key, await sealNote(lock, "test ♡"));
    if (test !== "test ♡") throw new Error("self-test failed");
    $("lockText").value = JSON.stringify(lock);
    $("result").hidden = false;
    $("pass1").value = ""; $("pass2").value = "";
    status("Lock created and tested ✓");
    $("result").scrollIntoView({ behavior: "smooth" });
  } catch (e) {
    status("Something went wrong: " + e.message, true);
  } finally {
    $("make").disabled = false;
  }
});

$("copy").addEventListener("click", async () => {
  const t = $("lockText");
  try { await navigator.clipboard.writeText(t.value); }
  catch (_) { t.select(); document.execCommand("copy"); }
  $("copy").textContent = "Copied ✓";
  setTimeout(() => ($("copy").textContent = "Copy"), 2000);
});

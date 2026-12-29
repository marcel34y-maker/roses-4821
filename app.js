/* =========================================================
   ROSES — a new 3D bouquet every day, with a note from you.
   Edit the three lines below, then write notes in notes.json.
   ========================================================= */
const CONFIG = {
  herName: "beautiful",          // shows as "Good morning, beautiful". Put her name or a nickname.
  fromName: "Marcel",            // signs every note
  signOff: "Love,",              // shows as "Love, Marcel" under each note
  newDayHour: 8,                 // new bouquet + note each day at 8:00 am her time
  firstDay: "2026-11-18",        // first day of bouquets; history never goes earlier than this
};

import { Bouquet3D } from "./bouquet3d.js";
import { unlock, openNote, isSealed, rememberKey, recallKey, forgetKeys } from "./lock.js";

/* ---------- dates (always her local time) ---------- */
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const c = new Date(d); c.setDate(c.getDate() + n); return c; };
const longDate = (d) => d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

/* ---------- seeded randomness: same day = same bouquet ---------- */
function seedFrom(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}
function rng(key) {
  let a = seedFrom(key);
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  return next;
}

/* ---------- what goes in each day's bouquet ---------- */
const STYLES = [
  { name: "Classic Red",   mix: { red: 1 } },
  { name: "Blush",         mix: { pink: 1 } },
  { name: "Ivory",         mix: { white: 1 } },
  { name: "Red & Ivory",   mix: { red: 0.55, white: 0.45 } },
  { name: "Blush & Ivory", mix: { pink: 0.55, white: 0.45 } },
  { name: "Red & Blush",   mix: { red: 0.5, pink: 0.5 } },
  { name: "All Three",     mix: { red: 0.34, pink: 0.33, white: 0.33 } },
  { name: "Garden Party",  mix: { pink: 0.45, white: 0.35, red: 0.2 } },
  { name: "Be Mine",       mix: { red: 0.7, pink: 0.3 } },
  { name: "First Snow",    mix: { white: 0.75, red: 0.25 } },
  { name: "Cotton Candy",  mix: { pink: 0.7, white: 0.3 } },
];
// Special bouquets that only show up when you ask for them in notes.json ("bouquets")
const SPECIAL_STYLES = [
  { name: "Sunflowers", mix: { sunflower: 1 }, count: [13, 16] },
  { name: "Sunshine",   mix: { sunflower: 0.6, white: 0.4 } },
  { name: "Sunset",     mix: { sunflower: 0.5, red: 0.5 } },
  { name: "Roses in a Vase", mix: { red: 0.34, pink: 0.36, white: 0.3 }, count: [18, 21], vase: true },
  { name: "Sorbet & Gardenias", mix: { gardenia: 0.38, peach: 0.2, lavender: 0.18, coral: 0.14, yellow: 0.1 }, count: [16, 19], vase: true },
  { name: "Autumn Sunrise", mix: { tigerlily: 0.3, goldlily: 0.17, sunflower: 0.15, red: 0.2, peach: 0.18 }, count: [16, 18], vase: true, buds: 6 },
  { name: "Sweetheart", mix: { lily: 0.3, gardenia: 0.25, pink: 0.25, red: 0.2 }, count: [16, 18], vase: true, buds: 5 },
  { name: "Harvest", mix: { burgundy: 0.28, orange: 0.26, peach: 0.14, tigerlily: 0.2, goldlily: 0.12 }, count: [17, 19], wrap: 0, ribbon: "#9a3b1b", autumn: true, filler: false },
  { name: "Velvet", mix: { red: 0.4, burgundy: 0.28, lily: 0.2, gardenia: 0.12 }, count: [17, 19], vase: "ceramic", buds: 4 },
  { name: "Tulip Garden", mix: { tulippink: 0.26, tulippurple: 0.2, tulipcoral: 0.16, tulipwhite: 0.16, white: 0.22 }, count: [18, 20], vase: "ribbed" },
  { name: "Sunday Morning", mix: { lavender: 0.26, tulipyellow: 0.2, tulippink: 0.14, gardenia: 0.2, white: 0.2 }, count: [17, 19], vase: "ceramic" },
  { name: "Falling in Love", mix: { hydrangeapink: 0.2, hydrangeapurple: 0.14, red: 0.28, pink: 0.22, tulipwhite: 0.16 }, count: [16, 18], vase: "bubble" },
  { name: "Anniversary", mix: { red: 0.46, pink: 0.37, lily: 0.17 }, count: [19, 21], vase: "crystal", buds: 5, celebrate: true, roseFocus: true },
  { name: "Forever", mix: { peonypink: 0.32, peonycoral: 0.14, peonywhite: 0.2, white: 0.34 }, count: [17, 19], vase: "pedestal" },
  { name: "Morning Breeze", mix: { hydrangeablue: 0.32, peonywhite: 0.2, white: 0.24, lavender: 0.24 }, count: [17, 19], vase: "ribbed" },
  { name: "Here For You", mix: { peonypink: 0.24, peonyblush: 0.16, pink: 0.26, white: 0.2, gardenia: 0.14 }, count: [17, 19], vase: "bubble" },
  { name: "Bear Down", mix: { cardinal: 0.42, navy: 0.32, hydrangeablue: 0.16, white: 0.1 }, count: [22, 24], wrap: { front: "#1b2a4e", back: "#121d38" }, ribbon: "#b00a24", filler: true },
  { name: "Happy Place", mix: { peonycoral: 0.22, tulipyellow: 0.18, tulipcoral: 0.16, peach: 0.24, white: 0.2 }, count: [18, 20], vase: "crystal" },
  { name: "Desert Sunset", mix: { coral: 0.2, orange: 0.16, pink: 0.16, cardinal: 0.12, tigerlily: 0.2, lily: 0.16 }, count: [18, 20], vase: "terracotta", buds: 4, roseFocus: true },
  { name: "Lavender Dreams", mix: { tulippurple: 0.24, lavender: 0.26, hydrangeapurple: 0.16, white: 0.2, gardenia: 0.14 }, count: [18, 20], vase: "pedestal" },
  { name: "Missing You", mix: { tulipred: 0.34, peonypink: 0.18, red: 0.22, pink: 0.14, white: 0.12 }, count: [19, 21], vase: true },
  { name: "First Frost", mix: { white: 0.26, peonywhite: 0.18, tulipwhite: 0.12, gardenia: 0.14, cardinal: 0.3 }, count: [19, 21], vase: "crystal" },
  { name: "Blush Hour", mix: { peonyblush: 0.2, tulippink: 0.2, hydrangeapink: 0.16, peach: 0.22, white: 0.22 }, count: [18, 20], vase: "ribbed" },
  { name: "SantaCon", mix: { cardinal: 0.46, white: 0.36, peonywhite: 0.18 }, count: [22, 24], wrap: { front: "#c8162e", back: "#a50f24" }, ribbon: "#fffaf2", filler: true, celebrate: true },
  { name: "Golden Hour", mix: { goldlily: 0.18, yellow: 0.22, peach: 0.22, gardenia: 0.14, white: 0.24 }, count: [18, 20], vase: "ceramic", buds: 3, roseFocus: true },
  { name: "Feel Better", mix: { pink: 0.26, white: 0.2, red: 0.14, peonyblush: 0.22, hydrangeapurple: 0.18 }, count: [18, 20], vase: true },
  { name: "Galaxy", mix: { navy: 0.26, lavender: 0.2, tulippurple: 0.16, hydrangeablue: 0.18, white: 0.2 }, count: [18, 20], vase: "bubble", celebrate: true },
  { name: "Back in Bloom", mix: { pink: 0.24, red: 0.22, white: 0.16, lily: 0.18, peonypink: 0.2 }, count: [18, 20], vase: "crystal", buds: 3, celebrate: true, roseFocus: true },
  { name: "Bon Voyage", mix: { hydrangeablue: 0.2, white: 0.2, coral: 0.2, peach: 0.18, tulipyellow: 0.22 }, count: [18, 20], vase: "ribbed", celebrate: true },
  { name: "Grand Canyon", mix: { orange: 0.22, burgundy: 0.18, peach: 0.14, yellow: 0.14, tigerlily: 0.16, goldlily: 0.16 }, count: [18, 20], vase: "terracotta", buds: 3, roseFocus: true, celebrate: true },
  { name: "Almost Home", mix: { red: 0.22, pink: 0.22, white: 0.18, peonypink: 0.18, tulipred: 0.2 }, count: [18, 20], vase: "bubble", celebrate: true },
  { name: "Noche Buena", mix: { poinsettia: 0.38, cardinal: 0.24, white: 0.24, peonywhite: 0.14 }, count: [18, 20], vase: "pedestal", celebrate: true },
  { name: "Sonoran Sunset", mix: { goldlily: 0.1, yellow: 0.1, orange: 0.18, coral: 0.16, peonycoral: 0.14, tulippink: 0.16, tulippurple: 0.16 }, count: [19, 21], vase: "crystal", buds: 2 },
  { name: "Lilies & Roses", mix: { lily: 0.55, pink: 0.22, white: 0.15, red: 0.08 }, count: [14, 16], vase: true, buds: 8 },
];

const WRAPS = [
  { front: "#dcb68c", back: "#c49a6c" },  // kraft
  { front: "#f6d3d7", back: "#e7b6bd" },  // blush
  { front: "#f5ecde", back: "#e0d1b9" },  // cream
  { front: "#cbd8c2", back: "#a9bc9e" },  // sage
  { front: "#3a3540", back: "#26222a" },  // midnight
];
const RIBBONS = ["#b3122b", "#f2a5b8", "#fffaf2", "#c9a24a"];

const ROSE_KINDS = ["red", "pink", "white", "peach", "lavender", "coral", "yellow", "burgundy", "orange", "cardinal", "navy"];

function chooseColor(mix, r) {
  let x = r(), acc = 0;
  for (const [k, w] of Object.entries(mix)) { acc += w; if (x <= acc) return k; }
  return Object.keys(mix)[0];
}

// never the same color mix two days in a row (from this date on; earlier days stay as she saw them)
const NO_REPEAT_FROM = "2026-11-20";
const rawStyle = (key) => Math.floor(rng("roses:" + key)() * STYLES.length);
function styleIndexFor(dateKey) {
  if (dateKey < NO_REPEAT_FROM) return rawStyle(dateKey);
  let d = addDays(parseYmd(dateKey), -60);
  if (ymd(d) < NO_REPEAT_FROM) d = addDays(parseYmd(NO_REPEAT_FROM), -1);
  let prev = rawStyle(ymd(d)), idx = prev;
  for (d = addDays(d, 1); ymd(d) <= dateKey; d = addDays(d, 1)) {
    const key = ymd(d);
    idx = rawStyle(key);
    if (idx === prev) idx = (idx + 1 + (seedFrom("shift:" + key) % (STYLES.length - 1))) % STYLES.length;
    prev = idx;
  }
  return idx;
}

function planFor(dateKey) {
  const r = rng("roses:" + dateKey);
  r();                                              // keep the random sequence the same as before
  let style = STYLES[styleIndexFor(dateKey)];
  const asked = NOTES.bouquets && NOTES.bouquets[dateKey];
  if (asked) style = [...STYLES, ...SPECIAL_STYLES].find((x) => x.name.toLowerCase() === String(asked).toLowerCase()) || style;
  let wrap = r.pick(WRAPS);
  let ribbon = r.pick(RIBBONS);
  if (wrap === WRAPS[2] && ribbon === "#fffaf2") ribbon = "#b3122b";
  const [lo, hi] = style.count || [19, 25];         // 19–25 roses by default
  const count = lo + Math.floor(r() * (hi - lo + 1));
  const roses = Array.from({ length: count }, () => ({ color: chooseColor(style.mix, r) }));
  let filler = r() < 0.6;
  if (style.wrap != null) wrap = typeof style.wrap === "object" ? style.wrap : WRAPS[style.wrap];
  if (style.ribbon) ribbon = style.ribbon;
  if (style.filler != null) filler = style.filler;
  return { name: style.name, wrap, ribbon, roses, filler, vase: style.vase || false, buds: style.buds || 0, autumn: !!style.autumn, celebrate: !!style.celebrate, roseFocus: !!style.roseFocus, r };
}

/* ---------- notes ---------- */
let NOTES = { notes: {}, backup: [] };

async function loadNotes() {
  try {
    const res = await fetch(`notes.json?t=${Date.now()}`, { cache: "no-store" });
    if (res.ok) NOTES = await res.json();
  } catch (_) { /* offline: the service worker serves the last copy */ }
}

/* ---------- passcode lock ---------- */
let LOCK = null;

async function loadLock() {
  try {
    const res = await fetch(`lock.json?t=${Date.now()}`, { cache: "no-store" });
    if (res.ok) LOCK = await res.json();
  } catch (_) { /* offline */ }
}

const lockId = () => (LOCK ? LOCK.salt : "none");
const needsKey = () => {
  const vals = [...Object.values(NOTES.notes || {}), ...(NOTES.backup || [])];
  return vals.some(isSealed);
};

// turn every locked note into readable text, in memory only
async function openAll(key) {
  const out = {};
  for (const [d, v] of Object.entries(NOTES.notes || {})) {
    try { out[d] = isSealed(v) ? await openNote(key, v) : v; } catch (_) { out[d] = ""; }
  }
  NOTES.notes = out;
  const backup = [];
  for (const v of NOTES.backup || []) {
    try { backup.push(isSealed(v) ? await openNote(key, v) : v); } catch (_) { /* skip */ }
  }
  NOTES.backup = backup;
}

function askPasscode() {
  return new Promise((resolve) => {
    const box = $("lock"), input = $("lock-input"), msg = $("lock-msg"), btn = $("lock-btn");
    box.hidden = false;
    if (LOCK && LOCK.numeric) { input.setAttribute("inputmode", "numeric"); input.setAttribute("pattern", "[0-9]*"); }
    setTimeout(() => input.focus(), 300);
    const tryIt = async () => {
      if (!input.value) return;
      btn.disabled = true;
      msg.textContent = "Opening…";
      try {
        const key = await unlock(LOCK, input.value);
        try { await rememberKey(lockId(), key); } catch (_) { /* will ask again next time */ }
        input.value = "";
        box.classList.add("opened");
        setTimeout(() => { box.hidden = true; box.classList.remove("opened"); }, 600);
        resolve(key);
      } catch (_) {
        msg.textContent = "That's not it, try again ♡";
        box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
        btn.disabled = false;
        input.select();
      }
    };
    btn.onclick = tryIt;
    input.onkeydown = (e) => { if (e.key === "Enter") tryIt(); };
  });
}

async function unlockNotes() {
  if (!needsKey()) return;
  if (!LOCK) { NOTES.notes = {}; NOTES.backup = []; return; }       // can't open without the lock file
  let key = null;
  try { key = await recallKey(lockId()); } catch (_) { key = null; }
  if (key) {
    try { await openAll(key); return; } catch (_) { try { await forgetKeys(); } catch (e) {} }
  }
  key = await askPasscode();
  await openAll(key);
}

function noteFor(dateKey) {
  const exact = NOTES.notes && NOTES.notes[dateKey];
  if (exact) return exact;
  const pool = NOTES.backup || [];
  return pool.length ? pool[seedFrom("note:" + dateKey) % pool.length] : "";
}

/* ---------- UI ---------- */
const $ = (id) => document.getElementById(id);
// the "day" flips at newDayHour, not midnight (before 8 am it's still yesterday's bouquet)
const currentDayKey = () => ymd(new Date(Date.now() - CONFIG.newDayHour * 3600 * 1000));
const todayKey = currentDayKey();
let selected = todayKey;
let scene = null;

const storage = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
};

function greeting() {
  const h = new Date().getHours();
  const part = h < 5 ? "Sweet dreams" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  return `${part}, ${CONFIG.herName}`;
}

function getScene() {
  if (!scene) {
    scene = new Bouquet3D($("bouquet"));
    scene.onPick = () => whisper();
    scene.onPutBack = () => $("whisper").classList.remove("show");
    scene.onInteract = () => {
      const hint = $("hint");
      if (!hint.classList.contains("gone")) { hint.classList.add("gone"); storage.set("hint2-seen", "1"); }
    };
  }
  return scene;
}

/* little messages that pop up when she picks a flower (edit them in notes.json "whispers").
   She sees every one once, in a shuffled order, before any repeats, even across days. */
const DEFAULT_WHISPERS = ["I love you", "You're my favorite person", "Thinking of you", "You make me so happy"];
let whisperTimer;
function whisperOrder(list) {
  const r = rng("whispers:" + list.length);
  const order = list.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return order;
}
function whisper() {
  const list = NOTES.whispers && NOTES.whispers.length ? NOTES.whispers : DEFAULT_WHISPERS;
  const order = whisperOrder(list);
  const n = parseInt(storage.get("whisper-n") || "0", 10) || 0;
  storage.set("whisper-n", String(n + 1));
  const el = $("whisper");
  el.textContent = `${list[order[n % list.length]]} ♡`;
  el.classList.add("show");
  clearTimeout(whisperTimer);
  whisperTimer = setTimeout(() => el.classList.remove("show"), 3400);
}

function bouquetNumber(key) {
  return Math.round((parseYmd(key) - parseYmd(CONFIG.firstDay)) / 86400000) + 1;
}

function showDay(key, animate) {
  selected = key;
  $("greeting").textContent = key === todayKey ? greeting() : "A bouquet from";
  $("date").textContent = longDate(parseYmd(key));
  $("gift").hidden = true;

  $("bouquet").hidden = false;
  const plan = planFor(key);
  getScene().build(plan, plan.r, animate);
  // special days: hearts burst out on their own once the flowers have bloomed
  clearTimeout(window.__celebrate);
  if (plan.celebrate) window.__celebrate = setTimeout(() => scene && selected === key && scene.love(true), animate ? 2600 : 700);

  const label = $("bouquet-name");
  const allOf = (c) => plan.roses.every((x) => x.color === c);
  const kinds = allOf("sunflower") ? "sunflowers" : plan.roses.every((x) => ROSE_KINDS.includes(x.color)) ? "roses" : "flowers";
  const num = bouquetNumber(key);
  label.textContent = `${plan.name} · ${plan.roses.length} ${kinds}` + (num > 0 ? ` · bouquet #${num}` : "");
  label.hidden = false;
  $("hint").hidden = false;
  $("actions").hidden = false;
  $("actions").style.animation = animate ? "" : "none";
  $("whisper").classList.remove("show");
  if (storage.get("hint2-seen")) $("hint").classList.add("gone");

  const text = noteFor(key);
  const note = $("note");
  note.classList.toggle("still", !animate);
  if (text) {
    $("note-text").textContent = text;
    $("note-sign").textContent = `${CONFIG.signOff} ${CONFIG.fromName}`;
    note.hidden = false;
  } else {
    note.hidden = true;
  }
  renderDays();
}

/* ---------- every bouquet she's gotten ---------- */
let thumbScene = null;
const thumbs = new Map();
const thumbQueue = [];
let thumbBusy = false;

function receivedDays() {
  const days = [];
  const first = parseYmd(CONFIG.firstDay);
  let d = parseYmd(todayKey);
  if (!storage.get("opened-" + todayKey)) d = addDays(d, -1);   // today only after she opens it
  for (; d >= first; d = addDays(d, -1)) days.push(ymd(d));
  return days;
}

function queueThumb(key, img) {
  if (thumbs.has(key)) { img.src = thumbs.get(key); img.classList.add("ready"); return; }
  thumbQueue.push({ key, img });
  pumpThumbs();
}

function pumpThumbs() {
  if (thumbBusy || !thumbQueue.length) return;
  thumbBusy = true;
  const { key, img } = thumbQueue.shift();
  setTimeout(() => {
    try {
      if (!thumbScene) thumbScene = new Bouquet3D($("thumb-stage"), { still: true });
      const url = thumbScene.snapshot(planFor(key), 300, 340);
      thumbs.set(key, url);
      img.src = url;
      img.classList.add("ready");
    } catch (_) { /* leave the soft placeholder */ }
    thumbBusy = false;
    pumpThumbs();
  }, 30);
}

function openGallery() {
  const grid = $("gallery-grid");
  grid.innerHTML = "";
  const days = receivedDays();
  $("gallery-count").textContent = `${days.length} bouquet${days.length === 1 ? "" : "s"} so far`;
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      seen.unobserve(en.target);
      queueThumb(en.target.dataset.key, en.target.querySelector("img"));
    });
  }, { root: $("gallery"), rootMargin: "200px" });

  days.forEach((key) => {
    const plan = planFor(key);
    const d = parseYmd(key);
    const card = document.createElement("button");
    card.type = "button";
    card.className = "card";
    card.dataset.key = key;
    const note = noteFor(key);
    card.innerHTML = `
      <div class="thumb"><img alt=""></div>
      <span class="card-num">#${bouquetNumber(key)}</span>
      <span class="card-date">${d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span>
      <span class="card-name">${plan.name}</span>
      ${note ? `<span class="card-note"></span>` : ""}`;
    if (note) card.querySelector(".card-note").textContent = note.replace(/\n/g, " ");
    card.onclick = () => { closeGallery(); showDay(key, true); window.scrollTo({ top: 0, behavior: "smooth" }); };
    grid.appendChild(card);
    seen.observe(card);
  });
  $("gallery").hidden = false;
  document.body.classList.add("no-scroll");
  $("gallery").scrollTop = 0;
}

function closeGallery() {
  $("gallery").hidden = true;
  document.body.classList.remove("no-scroll");
}

function renderDays() {
  const nav = $("days");
  nav.innerHTML = "";
  const first = parseYmd(CONFIG.firstDay);
  const today = parseYmd(todayKey);
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i);
    if (d < first) continue;
    const key = ymd(d);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.innerHTML = `${d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2)}<b>${d.getDate()}</b>`;
    btn.setAttribute("aria-label", longDate(d));
    if (key === selected) btn.setAttribute("aria-current", "true");
    btn.onclick = () => {
      if (key === selected) return;
      if (key === todayKey && !storage.get("opened-" + todayKey)) return showGift();
      showDay(key, true);
    };
    nav.appendChild(btn);
  }
  nav.hidden = nav.children.length < 2;
  const total = receivedDays().length;
  const all = $("all-btn");
  all.hidden = total < 2;
  all.textContent = `See all ${total} bouquets`;
}

function showGift() {
  selected = todayKey;
  $("greeting").textContent = greeting();
  $("date").textContent = longDate(parseYmd(todayKey));
  ["bouquet", "bouquet-name", "hint", "note", "actions"].forEach((id) => ($(id).hidden = true));
  const gift = $("gift");
  gift.classList.remove("opening");
  gift.hidden = false;
  renderDays();
}

$("btn-water").addEventListener("click", () => scene && scene.water());
$("all-btn").addEventListener("click", openGallery);
$("gallery-close").addEventListener("click", closeGallery);
$("btn-love").addEventListener("click", () => scene && scene.love());

$("gift").addEventListener("click", () => {
  const gift = $("gift");
  if (gift.classList.contains("opening")) return;
  gift.classList.add("opening");
  storage.set("opened-" + todayKey, "1");
  setTimeout(() => showDay(todayKey, true), 700);
});

/* if the app is open (or reopened) when the new day starts at 8 am, roll over */
const rollover = () => { if (currentDayKey() !== todayKey) location.reload(); };
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") rollover(); });
setInterval(rollover, 60 * 1000);

// for testing: open the app with ?day=2026-12-25 to preview any day's bouquet
const preview = new URLSearchParams(location.search).get("day");

(async function start() {
  await Promise.all([loadNotes(), loadLock()]);
  await unlockNotes();
  if (new URLSearchParams(location.search).has("gallery")) { showDay(todayKey, false); openGallery(); }
  else if (preview) showDay(preview, true);
  else if (storage.get("opened-" + todayKey)) showDay(todayKey, false);
  else showGift();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();

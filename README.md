# Roses 🌹

A little app for her phone. Every day she gets a new **3D bouquet** of pink, white and red roses, plus a note from you.

- She taps a sealed envelope and the roses bloom open one by one.
- **Drag** to spin the bouquet all the way around, **pinch** to zoom in.
- **Tap a flower to pick it up.** It floats out of the bouquet toward her, slowly turning, and a little message from you pops up. Tap again (or anywhere else) to put it back.
- **💧 Water:** rain falls on the bouquet, then every flower perks up, sparkles and drops a few petals.
- **💗 Love:** hearts float up out of the whole bouquet.
- A counter shows which bouquet number it is.
- Every day is different: 11 color mixes, 19–25 roses, 5 wrapping papers, 4 ribbons, sometimes baby's breath, all arranged differently. It changes at 8:00 am her time (set `newDayHour` in `app.js`).
- The dots at the bottom let her look back at the last 7 days, and **See all bouquets** opens a gallery of every bouquet she's ever gotten (tap one to see it again).
- It works offline once it's installed.

## 1. Personalize (2 minutes)

Open `app.js` and edit the top three lines:

```js
herName: "beautiful",     // her name or a nickname: "Good morning, ___"
fromName: "Marcel",       // how every note is signed
firstDay: "2026-11-18",   // the day you give it to her
```

## 2. Put it online (free, same as Stack)

1. Make a new GitHub repo (pick a name that's hard to guess, like `roses-for-j-4821`).
2. Upload everything in this folder to it.
3. Go to Settings → Pages → Source: **Deploy from a branch** → `main` / root → Save.
4. In about a minute it's live at `https://YOUR-USERNAME.github.io/REPO-NAME/`.

## 3. Get it onto her phone

Send her the link. Then:
- **iPhone:** open it in Safari → Share → **Add to Home Screen**.
- **Android:** open it in Chrome → ⋮ menu → **Add to Home screen** / **Install app**.

A rose icon called "Roses" shows up on her home screen, and the app opens full-screen like a regular app.

## 4. Sending her notes

Everything goes in `notes.json`. You can edit it from your phone on github.com (open the file → pencil icon → Commit).

```json
{
  "notes": {
    "2026-11-21": "Today's note goes here.",
    "2026-11-22": "You can schedule notes ahead of time too."
  },
  "backup": [
    "Shown on days you didn't write anything.",
    "Write a few of these so a day is never empty."
  ]
}
```

- Dates are `YYYY-MM-DD`. Each note shows up on that day.
- Use `\n` inside a note for a line break.
- Watch your commas and quotes. If the JSON breaks, the notes stop showing. Paste it into jsonlint.com if you're unsure.
- GitHub Pages can take a few minutes to update after you save.

## Pick-up messages

The little messages that pop up when she picks a flower live under `"whispers"` in `notes.json` (60 to start). She sees every one once, in a shuffled order, before any repeat. Add, change or delete any of them.

## Special bouquets (sunflowers!)

Roses are the everyday flower. To pick a specific bouquet for a day, add it under `"bouquets"` in `notes.json`:

```json
"bouquets": {
  "2026-11-20": "Sunflowers"
}
```

Options: `Sonoran Sunset` (gold lilies, yellow, orange and coral roses, coral peonies, pink and purple tulips in the crystal vase), `Noche Buena` (poinsettias with cardinal red and white roses and white peonies in the pedestal bowl), `Almost Home` (red, pink and white roses, pink peonies, red tulips in the bubble vase), `Grand Canyon` (orange, burgundy, peach and gold roses with tiger and golden lilies in the terracotta vase), `Bon Voyage` (blue hydrangeas, white, coral and peach roses, yellow tulips in the sea-glass vase), `Back in Bloom` (pink, red and white roses, pink lilies, pink peonies in the crystal vase, heart burst), `Galaxy` (navy and lavender roses, purple tulips, blue hydrangeas, white roses in the bubble vase, heart burst), `Feel Better` (pink, white and red roses, blush peonies, lavender hydrangeas in the clear vase), `Golden Hour` (golden lilies, yellow, peach and white roses, gardenias in the blush ceramic vase), `SantaCon` (red and white roses, white peonies, baby's breath, Santa-red wrap with a white ribbon, heart burst), `Blush Hour` (blush peonies, pink tulips, pink hydrangeas, peach and white roses in the sea-glass vase), `First Frost` (snowy white roses, peonies, tulips and gardenias with cardinal red roses in the crystal vase), `Missing You` (red tulips, pink peonies, red, pink and white roses in a clear glass vase), `Lavender Dreams` (purple tulips, lavender and white roses, purple hydrangeas, gardenias in the pedestal bowl), `Desert Sunset` (coral, orange, pink and red roses with tiger and pink lilies in a terracotta vase), `Happy Place` (coral peonies, yellow and coral tulips, peach and white roses in the crystal vase), `Bear Down` (cardinal red and navy roses, blue hydrangeas, navy wrap with a red ribbon), `Here For You` (pink and blush peonies, pink and white roses, gardenias in the bubble vase), `Morning Breeze` (blue hydrangeas, white peonies, white and lavender roses in the sea-glass vase), `Forever` (pink, coral and white peonies with ivory roses in a milk-glass pedestal bowl), `Anniversary` (red and pink roses with pink lilies in a cut-crystal vase with gold trim, plus an automatic heart burst), `Falling in Love` (pink and lavender hydrangeas, red and pink roses, white tulips in a round bubble vase), `Sunday Morning` (lavender and white roses, yellow and pink tulips, gardenias in the blush ceramic vase), `Tulip Garden` (pink, purple, coral and white tulips with white roses in a ribbed sea-glass vase), `Velvet` (red and burgundy roses, pink lilies and gardenias in a blush ceramic vase with gold trim), `Harvest` (fall bouquet: burgundy, burnt-orange and peach roses, tiger and golden lilies, autumn leaves, kraft paper), `Sweetheart` (pink lilies, gardenias, pink and red roses in a glass vase), `Autumn Sunrise` (orange tiger lilies, golden lilies, sunflowers, red and peach roses in a glass vase), `Sorbet & Gardenias` (gardenias with peach, lavender, coral and yellow roses in a glass vase), `Roses in a Vase` (pink, white and red roses with eucalyptus in a glass vase), `Lilies & Roses` (pink lilies, roses and eucalyptus in a glass vase), `Sunflowers`, `Sunshine` (sunflowers + white roses), `Sunset` (sunflowers + red roses), or any rose mix: `Classic Red`, `Blush`, `Ivory`, `Red & Ivory`, `Blush & Ivory`, `Red & Blush`, `All Three`, `Garden Party`, `Be Mine`, `First Snow`, `Cotton Candy`.

## Previewing a day

Add `?day=YYYY-MM-DD` to the link to see any day's bouquet, like `.../?day=2026-12-25`. It's handy for checking what she'll get.

## What's in here

- `index.html`, `style.css`: the page
- `app.js`: settings, daily bouquet recipe, notes, envelope
- `bouquet3d.js`: the 3D roses and interactions (built with three.js)
- `vendor/three.js`: the 3D engine, bundled so it works offline
- `notes.json`: your notes
- `sw.js`, `manifest.json`, `icons/`: make it installable and work offline

## Passcode lock

Notes can be locked so only her phone can read them.
1. Open `setup.html` on the site (…/roses-4821/setup.html), choose a passcode (8+ numbers or 10+ characters), and copy the lock text it gives you.
2. Give that lock text to Claude. Claude saves it as `lock.json` and runs `node tools/seal-notes.mjs`, which encrypts every note with the lock's public key. The passcode is never needed for this.
3. Tell her the passcode. She types it once and her phone remembers it.

New notes get locked the same way (`node tools/seal-notes.mjs` after adding them). If you both forget the passcode, locked notes can't be recovered.

## Security

- The app only loads its own files: no Google Fonts or other outside servers, enforced by a Content Security Policy in `index.html`.
- No referrer is sent, and `robots.txt` plus a `noindex` tag keep it out of search engines.
- Notes are shown with `textContent`, so nothing in a note can run as code.
- With the passcode lock on, notes.json only holds encrypted text. Repo history was wiped on Dec 19, 2026.

## Good to know

- **Privacy:** a free GitHub Pages site is public. Anyone with the exact link can see the notes. A random repo name keeps it practically private, but don't put anything in there you'd hate a stranger to read.
- **Changing the app:** if you edit the code (colors, layout, etc.), bump the version in `sw.js` (`roses-v2` → `roses-v3`) so her phone picks up the update.
- **To tweak it with Claude Code:** open this folder and describe what you want, like "make every bouquet all red on Valentine's Day", "let her pull a rose out and hold it", or "add a few tulips on her birthday".

# UI Feedback — 22 Sep 2026

Source: Pulkit review (Loom, ~4:13).

Spelling in the product is **spangram** (NYT Strands). In the official game it is the one theme word that touches two opposite sides of the board (left–right or top–bottom).

---

## Custom creator

### 1. Tap a word chip to mark the spangram — **done**

On the word chips, tapping the word itself sets it as the spangram (the same kind of tap as selecting on the board). Do not make the × the way to choose it. Default to a word long enough to span, and let a tap override that choice. Add a short line of subtext that one of the words is the spangram.

**Transcript:** 0:32–1:13

### 2. More minimal empty cells — **done**

The dashed circles on unfilled creator cells look wrong. Replace them with a quieter empty-cell mark.

**Transcript:** 1:57–2:16

### 3. Remove the creator footer — **done**

The bar at the bottom of Create Custom (theme toggle only) does not belong on this page. Remove it here.

**Transcript:** 1:47–1:57

---

## Play

### 4. Larger board — **done**

The play grid leaves too much empty space above the footer. Grow the board so it uses more of that space.

**Transcript:** 2:16–2:26

### 5. Hint label — **done**

The hint control reads like `Hint 0%`. Capitalize it and make the label look finished.

**Transcript:** 2:26–2:36

### 6. Move Reveal out of How to play — **done**

Reveal does not belong on the how-to-play dialog. Pressing it currently reveals while that dialog stays open. Put the control somewhere else. When it is used, ask for confirmation, close the dialog, return to the board, then reveal.

**Transcript:** 2:36–3:39

---

## How to play

### 7. Swipe between steps — **done**

The step dots are not swipeable. Swiping the guide should move between steps, same as tapping a dot.

**Transcript:** 3:39–3:50

### 8. Spangram step must be a real spanning word — **done**

The last step draws a nonsense string (`PCOGDR`) around the sample board. Show a real word whose path actually spans opposite edges, and keep the caption aligned with that rule.

**Transcript:** 3:50–4:04

---

## Spangram placement — do last

Hands-on. Do this after the other items, with the board in front of us.

### 9. Spangram must span the board — **done**

On publish, one word is the spangram, and the arranger has to place it so the path runs from one edge of the grid to the opposite edge. A long word that sits in the middle does not count. Update the placement formula so every generated board satisfies that rule.

**Transcript:** 0:06–0:32

---

## Extras — later

Not part of the client pass. See [EXTRAS.md](./EXTRAS.md).

- Wrong word shakes on the x-axis, then the word line becomes the reason (not a word, too short, already found, already counted).
- Hint letters pop off the grid and drop one by one into the word line.
- A correct strand draws in and pops along the path.
- Those motions replace the play-screen toasts.

## Left as-is

- **Fill leftovers** stays.
- Fitting leftover letters by hand is fine for now. Do not build a smarter auto-fill in this pass.
- Settings content is fine.
- Restart can stay on How to play. Only Reveal moves.

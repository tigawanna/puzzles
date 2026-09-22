# Extras — play animations

Bonus work. Do this after the client feedback in `TODOs.md`. Not part of that pass.

These three motions are meant to carry the feedback that play toasts carry today, so the toasts on the play screen can go away once the motions land. Editor toasts stay.

The original game this is matching is NYT Strands: a wrong strand shakes on the horizontal axis, then the word line turns into a short reason; a hint lifts letters off the grid and drops them one by one into the word line; a correct strand does a small motion of its own so the lock-in is visible on the board.

---

## Where this hooks in today

Play feedback is split across three places:

- `resolvePath` in `lib/strands/validate.ts` already classifies a release as `theme`, `already-found`, `extra`, `already-extra`, `too-short`, or `miss`.
- `onRelease` in `lib/strands/stores/player-store.tsx` paints a colored path (`missPath`, `extraPath`) and sets `lastWord` / `banner`. Several of those branches also call `notify`.
- `PlayedWord` in `components/strands/StrandsGame.tsx` is the line above the board. It already has `aria-live="polite"`. That is the place a wrong word should turn into a reason.
- `Board` draws the strand as an SVG polyline plus a circle per cell, with the letters as HTML spans on top. Hint today is a static gold ring on each hinted cell (`HINT_R`).
- `app/globals.css` already collapses animation and transition duration under `prefers-reduced-motion: reduce`. New motion has to stay inside that.

No animation library is installed. Keep it that way: CSS keyframes for the shake and the found-strand pulse, and the Web Animations API for the hint flight, because that one has to measure real cell positions.

---

## 1. Wrong word — shake, then the reason

### What it should feel like

On release of a bad path, the strand (and the word line) shifts left and right on the x-axis a few times, about 400ms, then stops. The letters in the word line crossfade into one of the reason strings. The colored miss path can stay for the same beat it does now, then clear.

### Reason copy

Map the existing resolve kinds. Do not invent new validation.

| Kind | When | Line becomes |
| --- | --- | --- |
| `miss` | Letters are not a dictionary word and not a theme word | Not a word |
| `too-short` | Path is under 4 letters. Today this clears the line and shows nothing | Too short |
| `already-found` | Theme word already in `foundIds`. Today a toast says "Already found" | Already found |
| `already-extra` | Non-theme word already in `extras`. Today a toast says "Already counted" | Already counted |

`hint` when a hint is already on the board ("Hint already showing") has no path to shake. Put that same sentence in the word line instead of a toast.

A hint that is not charged yet ("2 of 3 extras…") also has no path. That one can stay a toast, or use the word line if we want every play toast gone. Decide when we build it.

### How to build it

Shake the HTML, not the SVG group. CSS `transform` on an SVG `<g>` needs `transform-box: fill-box` and `transform-origin: center`, and it still fights the viewBox. The letters are already `<span>`s. Give the miss (or already-found) cells a class that runs a keyframe:

```css
@keyframes strand-shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(4px); }
}
```

Run the same keyframe on `PlayedWord` so the typed word shakes with the cells.

Then swap the text. Two beats, owned by the component, not by Zustand:

1. Show the played letters with `data-motion="shake"` for ~400ms.
2. Replace the text with the reason and `data-motion="reason"` for ~900ms, then return the line to idle / hint.

`too-short` has no `played` string today (`ResolveResult` is just `{ kind: "too-short" }`). The word line can still say "Too short" without the letters. If we want the short string to shake first, `wordFromPath` already exists and can be passed alongside the kind.

Keep `aria-live` on the reason so the message is announced after the shake. Under reduced motion, skip the keyframe and show the reason immediately.

Haptics stay: `error` for a miss, and the existing nudge / success presets for the other kinds. The shake replaces the toast, not the haptic.

---

## 2. Hint — letters pop off the grid and drop into the word line

### What it should feel like

NYT does not fade a ring on. The hinted word's letters lift out of their cells (a small scale-up, like they detach), then travel one by one into the word line above the board and settle in spelling order. Rings on the cells can appear as each letter leaves, which is what we already draw once `hintedId` is set.

### How to build it

This is a FLIP / element-flight, not a CSS transition on the rings.

1. On a successful `hint()`, before or as `hintedId` is set, read `getBoundingClientRect()` for each cell in `word.path` and for the destination slots in the word line.
2. Render one temporary letter per cell, `position: fixed`, sitting on top of its cell. Pointer events off.
3. Per letter, two Web Animations API keyframes, staggered ~70–90ms in path order:
   - Pop: `transform: scale(1)` → `scale(1.2) translateY(-8px)`, ~120ms, ease-out.
   - Drop: from that point to the slot above the board, ~280ms, `cubic-bezier(0.2, 0.8, 0.2, 1)` so it arcs slightly instead of sliding in a straight line.
4. When a letter lands, reveal that character in `PlayedWord` (start from empty or from "HINT", fill left to right). When the last one lands, show the gold rings and clear the clones.

Destination is the existing word line (`PlayedWord`), not the progress dots. The dots can keep the pulse they already have for `data-state="hinted"`.

Measure inside `Board` (the spans) and `PlayedWord` (one span per character, fixed width so slots do not jump). A small overlay component rendered next to the board can own the clones so the store stays free of DOM. The store only needs a one-shot `hintFlight: { wordId, generation }` that the overlay consumes and clears.

If a layout shift happens mid-flight (footer, help sheet), cancel and snap to the hinted state. The rings are the resting state either way.

Reduced motion: set `hintedId` and the word line immediately, no clones.

`notify("hint", "Hinted letters circled")` goes away. The flight is the confirmation.

---

## 3. Correct word — the strand acknowledges the lock-in

### What it should feel like

The line that was just traced does a short motion when the word is accepted, then settles into the found color. Not a full replay of the drag. A draw-on plus a pop at each joint reads as "that path locked."

### How to build it

The found strand is already a `<polyline>` plus one `<circle>` per cell in `Board`. When a word id first appears in `found`:

- Draw the stroke. Set `pathLength="1"` on the polyline, `stroke-dasharray: 1`, and animate `stroke-dashoffset` from `1` to `0` over ~280ms. `pathLength` avoids measuring the path with `getTotalLength()`.
- Pop the joints. Each circle scales `0.6 → 1.12 → 1` with `animation-delay` stepped by index (~40ms) so the pop runs along the path.
- The word line can do a one-step scale `1 → 1.04 → 1` in the found color. It already switches to `data-tone="found"`.

Mark the fresh word with `data-fresh` for ~500ms, then remove it so a re-render does not replay. A `foundAt` generation on the word, held in component state when `foundIds` grows, is enough. Do not persist it.

Spangram uses the same motion with the found-strand color (`data-kind="spangram"`). Theme words stay on `strand`.

Reduced motion: show the finished polyline and circles with no dash or scale animation. Confetti on a full board stays as it is.

---

## Toasts this retires on the play screen

From `player-store.tsx` once the motions exist:

- "Already found"
- "Already counted"
- "Hint already showing"
- "Hinted letters circled"

Leave editor `notify` calls alone. "Board complete" can stay a toast or fold into the existing "NICE" line. The uncharged-hint count is the one play message that has no path and no letters; keep it as a toast unless the word line is free.

---

## Order to build later

1. Wrong-word shake and reason line. Smallest change, and it covers the case players hit most.
2. Found-strand draw and joint pop. CSS only, same file as the board.
3. Hint flight. Needs measurement and a clone layer; do it once the other two feel right.

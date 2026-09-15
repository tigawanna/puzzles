# UI Feedback and Bug Fixes

Source: Pulkit review (Loom, ~5:00) — 15 Sep 2026.

Screenshots live in [`docs/ui-feedback-2026-09-15/`](docs/ui-feedback-2026-09-15/).

---

## Gameplay

### 1. Keep found letters visible — **done**

**Do not** hide / remove letters after a word is found. After playing the live version, found words stay on the board. Keep those letters visible.

**Transcript:** 0:03–0:14

![Found letters should stay visible](docs/ui-feedback-2026-09-15/01-found-letters-keep-visible.png)

---

### 2. Center invalid selection; drop the × — **done**

Rejected selections (e.g. `TURNKEE`) are not centered because of the ×. Remove the × and keep the text centered. Red color already shows it will not be accepted.

**Transcript:** 0:24–0:30

![Invalid word not centered because of X](docs/ui-feedback-2026-09-15/02-invalid-word-not-centered.png)

---

### 3. Close the gap above the keyboard; enlarge selected text — **done**

Unnecessary vertical space between the selected/input word and the on-screen keyboard. Use that space and increase the size of the selected word.

**Transcript:** 0:41

![Vertical space between selected word and keyboard](docs/ui-feedback-2026-09-15/03-selected-word-keyboard-gap.png)

---

## Settings & how to play

### 4. Settings as a modal (do not navigate away) — **done**

Settings currently opens a different page. Going back reloads the puzzle. Open settings as a modal on top of the game, same pattern as how-to-play.

**Transcript:** 0:58–1:05

![Settings currently a separate page; make a modal like how-to-play](docs/ui-feedback-2026-09-15/04-settings-and-how-to-play.png)

---

### 5. How to play: show, don’t tell — **done**

How-to-play is too much text. Follow show, don’t tell: demonstrate how the game works instead of a long written explanation. Update the how-to-play content/UI accordingly.

**Transcript:** 1:05–1:27

![How to play is too much text](docs/ui-feedback-2026-09-15/04-settings-and-how-to-play.png)

---

## Custom creator

### 6. Increase Create Custom edge spacing — **done**

The outer edge on Create Custom feels tight / weird. Increase spacing.

**Transcript:** 1:27

![Create Custom edge spacing](docs/ui-feedback-2026-09-15/05-create-custom-edge-spacing.png)

---

### 7. Match creator grid to in-game grid — **done**

Creator grid UI does not match the play grid. Boxes may still be needed for tapping/entering, but idle/empty state should be more simplistic and closer to the actual game.

**Transcript:** 1:41–1:52

![Creator grid vs game grid](docs/ui-feedback-2026-09-15/06-creator-grid-vs-game-grid.png)

---

### 8. Space should commit a new word (like comma) — **done**

Do not treat space as a character in a word. Space should become a new word, same as comma.

**Transcript:** 2:00–2:12

![Word input with spaces and invalid characters](docs/ui-feedback-2026-09-15/07-spaces-and-special-chars.png)

---

### 9. Reject special characters — **done**

Do not accept special characters in word input. Catch this in testing, not only after review.

**Transcript:** 2:18

![Special characters in word input](docs/ui-feedback-2026-09-15/07-spaces-and-special-chars.png)

---

### 10. Rearrange the grid so fitting words actually fit — **done**

Words that can technically fill leftover cells should fit. Rearrange the grid to use remaining spaces instead of rejecting a word that can be placed.

**Transcript:** 2:32–3:12

![Word should fit leftover cells; rearrange grid](docs/ui-feedback-2026-09-15/08-one-more-character-and-fit.png)

---

### 11. ~~Fix “one more character allowed” copy / counter~~ — **out of scope**

~~The “one more character allowed” (or similar) input helper is wrong — it still shows when the remaining cells should already accommodate the word.~~

The placement engine already reshuffles the board before throwing an error. Do not change this helper based on the review clip.

**Transcript:** 3:12–3:22 (ignored)

![Incorrect one more character allowed message](docs/ui-feedback-2026-09-15/08-one-more-character-and-fit.png)

---

### 12. Stop accepting extra letters after leftover is filled — **done**

After leftover cells are filled, the user can still keep adding letters. Input should stop. Related to the incorrect remaining-character message.

**Transcript:** 3:22–3:41

![Able to keep adding letters after leftover filled](docs/ui-feedback-2026-09-15/09-keep-adding-letters.png)

---

### 13. Example should open in a modal — **done**

Tapping Example replaces the current creator work and there is no way to go back. Open Example in a modal so the user’s in-progress puzzle is preserved.

**Transcript:** 3:52–4:07

![Example overwrites creator state; cannot go back](docs/ui-feedback-2026-09-15/10-example-cannot-go-back.png)

---

### 14. Remove creator question-mark / help — **done**

The question mark (creator help) is not needed. Prefer a self-explanatory UI. Do not keep a help control that users have to discover.

**Transcript:** 4:15–4:37

![Remove creator help question mark](docs/ui-feedback-2026-09-15/11-remove-creator-help.png)

---

## Out of scope / already fine (from review)

- **#11** “one more character allowed” helper — engine already reshuffles before erroring.
- Settings content itself is fine; only the presentation (page vs modal) needs to change.
- Theme field is okay.
- Fill leftover / start over / leftover flows after the letter-limit bugs are “nice and big” once working.
- Back to game and publish work. Example → publish → pick a spanogram is the intended end of that flow.

---

## Suggested implementation order

1. Gameplay: keep letters, center reject text, selected-word layout. — **done**
2. Settings modal + how-to-play visual rewrite. — **done**
3. Creator polish: spacing, grid look, remove help, example modal. — **done**
4. Creator input: space/comma, special chars, stop overflow, rearrange-to-fit. — **done** (Skip remaining-letter counter — #11 out of scope.)

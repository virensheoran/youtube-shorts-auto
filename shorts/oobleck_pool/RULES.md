# RULES · Oobleck Pool ("The Boy Who Outran the Deep End")

Numbered, measurable rules for this 30-second vertical short. Every rule that can be measured by code is
also a check in `checks.ts` (`npm.cmd run check` → prints PASS/FAIL per line and a final `RESULT: PASS/FAIL`).
Numbers below are the measured values from the latest run (`65/65 checks PASS, 0 FAIL`).

## Format and length

1. **Frame.** 1080 × 1920 (9:16), 30 fps, exactly 900 frames = 30.0 s. The three registered compositions are
   `OobleckPool` (captions on), `OobleckPoolNoCaptions` (same frames, captions off) and `OobleckPoolSkeleton`
   (skeleton overlay). *Check: FORMAT frame size, duration.*
2. **Word target adapted to 30 s.** 95–110 words (3.2–3.7 words/s). Measured: **104 words, 3.47 words/s**. *Check: WORDS word count.*
3. **Word pace inside a row.** 5–15 frames between words. Measured: 6–15 f (the 15 f gap is "and" → "stomped," in
   the climax, so the stomp impact at f648 lands inside the word "stomped,"). Last word of a row is held across the
   pause until the next row starts: 10–24 f. Measured: 11–23 f. *Check: WORDS spacing / hold across rows.*

## Captions

4. **Always on, one word at a time, from frame 0.** A word is on screen in every frame 0–899 (no empty caption frame,
   no line of text, no fade). Measured: 900/900 frames. *Check: WORDS captionAt never empty.*
5. **Caption style.** Montserrat ExtraBold (weight 900), bundled OFL 1.1 font file `public/fonts/Montserrat-ExtraBold.ttf`
   (also painted on the world signs), 100 px, uppercase, white `#FFFFFF`, 15 px `#10233A` stroke (painted behind the
   fill), drop shadow, 5-frame scale pop then still, −1.2° tilt, centred at top 1410 px. Longest word
   `cornstarch` (10 letters) fits on one line. *Not measured by a pixel check — set in `OobleckPool.tsx`; inspected on the
   preview stills.*
6. **Font fallback.** `@remotion/fonts` is not installed. The font is loaded by `OobleckPool.tsx` with the browser
   `FontFace` API; if it fails the caption falls back to `"Arial Black", Arial, sans-serif` and logs the failure.
   The canvas is only mounted after the font promise settles, so signs do not flash a fallback face.
7. **Hard changes only on word starts.** A caption changes only when a new word begins; 104 script words + 6 replayed
   hook words in the reprise = 110 shown word spans → 109 hard changes after the f0 opening. Measured: 0 misplaced
   changes. *Check: WORDS hard changes.*
8. **Reprise words.** Frames 860–899 replay the word clock of frames 0–39 (`captionAt(F − 860)`), so the loop is
   captioned too. *Check: WORDS first/last word, hard changes.*
9. **No other overlay text.** Only caption text and signs that belong to the world (rule 19). No title cards, no
   watermarks, no labels stuck on the frame.

## Cast and acting

10. **2D cards, face to camera.** Both characters are built by the kit's 2D card builder every frame. Bodies turn only
    around the vertical axis: the hero's spin (f618–633) is exactly 1.000 turn and rests at 0 from f634. *Checks: SUNK hero spin; kit builder.*
11. **Original cast.** Pip (hero, 0.92 D wide, yellow/coral striped shirt, teal band, teal spiky hair, no hat) and
    Marlow (lifeguard, 1.16 D wide, red tank, navy trunks, straw hat with blue band, moustache). Nothing is copied from
    another channel; no copyrighted characters.
12. **Planted feet do not slide or sink.** Stability tolerance: slide ≤ 2 mm/f, sink ≤ 5 mm, air gap ≤ 1 cm, bite
    ≤ 3 mm. Measured: every planted span passes (Pip hook run 43/77 and 35/77 frames on the ground, 0.0 mm/f slide;
    hero stance 209/209; stomp hold 36/36; Marlow seated 684/684; deck and pool spans exact).
    *Checks: CONTACTS TOUCH / PLANTED.*
13. **Bodies and props do not interpenetrate.** Pip ↔ Marlow least air 230.8 cm (≥ 50 cm); Marlow ↔ tower after
    climbing down 223.3 cm (≥ 10 cm). *Checks: CONTACTS CLEAR.*
14. **Stomp hop.** Both feet leave the surface for 13/15 frames (f634–648), apex hips 1.708 D (hop 0.5 D), landing
    squash 0.940 D, settled 1.210 D by f668; feet on their marks within 0.0 D. *Checks: CONTACTS stomp hop / stomp feet.*
15. **The sinking trick is an occlusion illusion, not a moving floor.** The characters hang from a group at
    `y = SURF = 0.22 m`, scale 0.5; one opaque pool plane at `SURF` hides everything with local `y < 0`.
    Marlow is visible through f845 and removed from f846, when the standalone straw-hat prop appears.
    At f800 his mouth is 0.098 D from the surface (target |y| ≤ 0.15 D); at f846 his highest solved joint is
    −1.030 D and the hat crown −0.531 D (both well under the surface). Sink is monotonic. *Checks: SUNK.*
16. **Pip in the soup.** Pip's chest-deep sink is 2.100 D (full from f352 to f601; surface at his armpits), and his
    shrug hop (f382–399) stays chest-deep (highest hips −0.780 D). *Checks: SUNK Pip chest-deep / shrug hop.*

## Set, light and performance budget

17. **One lightweight set built from primitives.** Pool, deck, rim, lawn, fence, pool house, sky, clouds, sun, lifeguard
    tower, signage, lane floats, starch boxes, pedestal, glass tank, tamper, boot, pusher, doorway, grains, bubbles,
    ripples, whistle, TWEET! sprite and hat are boxes / planes / cylinders / spheres / sprites / canvas signs.
    No imported models, no HDRI, no external textures, no post-processing passes. `kit/` is not modified.
18. **Three lights only.** `HemisphereLight` + sun `DirectionalLight` + cool fill `DirectionalLight`; Lambert
    materials; no shadow maps; neutral tone mapping at exposure 1.0. *Not measured by a check — fixed in `set.ts` /
    `OobleckPool.tsx`.*
19. **World signs are diegetic and in English.** OOBLECK (main board), OOBLECK LANE, CORNSTARCH, NO DIVING, DEEP END,
    LIFEGUARD, NO RUNNING, GRAIN TANK / CORNSTARCH + WATER, and the cornstarch box. No CTA, no moral, no "like &
    subscribe", no emoji, no meme text.
20. **No soft locks, no GPU, Windows scripts.** `package.json` keeps `--gl=swangle` and `--concurrency=1`; commands
    are run with `npm.cmd` / `npx.cmd`; dependencies are unchanged from the kit. A full 1080p render is optional and
    is never claimed unless it actually finished.

## Camera and editing

21. **Cuts: at most 13, all hard cuts.** Declared and measured: 13 cuts at frames 52, 126, 166, 237, 300, 358, 420,
    490, 552, 602, 684, 748, 860 → 14 shots, contiguous cover. No cross-fades, no dissolves, no hidden jump cuts.
    *Checks: CAMERA CUTS; FORMAT shots & cuts.*
22. **Lens and roll.** Vertical field of view 74–113° (measured 74.0–92.0°); roll ≤ 18° (measured max 2.7°, fastest
    change 0.22°/f). *Checks: CAMERA FIELD / ROLL.*
23. **The camera keeps moving.** Frames slower than 0.5 px/f ≤ 8 % of the short (measured 3.7 %; median 4.7 px/f);
    longest still run 8 frames. *Checks: CAMERA STILL / longest still run.*
24. **Camera stays in the set.** Height 0.86–2.16 m (above the 0.42 m deck), x −4.30…2.35 m, z 1.50…6.35 m; nearest
    approach to the grain tank 61.0 cm (≥ 25 cm). *Checks: SET.*
25. **Loop.** Frames 860–899 replay frames 0–39 of the hook exactly: max camera difference 0.0e+0, max pose difference
    0.0e+0; `camera(900) === camera(0)` (difference 0.0000). The f899 → f0 wrap is a **deliberate 1.079 m "rewind"** of
    the reprise (the same reset as at f860), not a hidden cut: the 40-frame cycle closes on itself exactly.
    *Checks: CAMERA LOOP / reprise = hook / wrap; hat prop out of reprise frame.*

## Mechanism (the grain tank)

26. **Grains.** 24 cornstarch grains, radii 0.054–0.062 m, two layers of 12, inside a 1.23 × 0.825 × 0.51 m glass tank
    interior. Measured: inside the glass on all 900 frames (tightest clearance 0.1 cm); no teleports (fastest step
    5.7 cm/f, limit 6.0 cm/f); never overlapping once settled (min surface gaps: rest 4.5 cm, jam 0.3 cm, lock 0.7 cm,
    flowed 3.8 cm). *Checks: MECH.*
27. **Whack jams the pack denser.** Hard hit at 29.0 cm/f (≥ 10 cm/f); plate stays on the pack (tightest gap 1.0 cm);
    mean nearest-neighbour distance drops to 75.94 % of rest (≤ 82 %).
28. **Stomp locks dense clusters around an open doorway.** Hard hit at 35.8 cm/f (≥ 10 cm/f); sole 50 × 40 cm sits
    clean on the clusters (tightest gap 3.3 cm, 0 grains poking through the sole footprint); clusters drop to 78.38 % of
    rest (≤ 80 %); the arch stones rise only after the boot lifts (f505–518) and clear the sole; the doorway opening
    keeps 2.6 cm clearance (≥ 2 cm); doorway glow 0.18 → 1.00 at f524 → 0.18 at f600.
29. **Slow push slides every grain.** Pusher top speed 0.7 cm/f (≤ 0.8 cm/f, **38.7× slower** than the whack hit);
    tightest plate-to-grain gap 2.7 cm; every grain shifts right 4.4–8.6 cm (mean 6.5 cm). *Checks: MECH.*
30. **Mechanism time.** Three shots of the tank: whack f420–489, lock f490–551, flow f552–601 (≈ 1.7 s, 2.1 s, 1.7 s).

## Story and content

31. **Structure.** Hook (f0–52) → context (f52–165) → mockery (f166–236) → turn/bow/soup (f237–357) → question
    (f358–419) → mechanism (f420–601) → climax sprint-spin-stomp (f602–683) → closer look (f684–747) →
    ironic ending (f748–859) → loop reprise (f860–899). See `PRODUCTION.md`.
32. **No CTA, no moral, no upload.** The video ends on the gag (the lifeguard sinks, his hat stays on the surface)
    and runs back into the hook. Nothing is posted or uploaded anywhere; no platform account is touched.
33. **Hook is visible immediately.** Frame 0 already has Pip mid-run across the pool surface with the caption "HE";
    the title sign OOBLECK and the dry pool are in frame by the wide reveal at f52–90.

## Audio status (honest)

34. **Audio is not built in this delivery.** No mixed voice track, no music, no SFX file exists in the repo. The
    captions carry the full script and the word clock in `layout.ts` is the single source for any future mix.
    `PRODUCTION.md` lists planned cue frames; they are **planned, not mixed**. If audio is added later it must keep
    the voice untouched, put effects on frames taken from `layout.ts` (never hand-typed), use no voice-like effect,
    and keep music ≈ 20 LU under the voice. The kit does not generate voices; `voice_en.txt` is the clean 15-line
    script for a user-recorded or user-generated take.

## Deliverable checks

35. `npm.cmd run typecheck` exits 0 (tsc --noEmit).
36. `npm.cmd run check` prints `65/65 checks PASS, 0 FAIL` and `RESULT: PASS` and exits 0.
37. `npm.cmd run still` writes `out/oobleck_still.png` (frame 36, 540 × 960, `--gl=swangle`).
38. No full video render is claimed. On this 4 GB / no-GPU machine one 540 × 960 still took 92.8 s wall clock
    including bundling; a full 900-frame 1080p software render was **not** attempted. `npm.cmd run render` is wired
    for the user's own machine (swangle, concurrency 1, 1080p, H.264, crf 16) but its output is not part of the
    measured results.

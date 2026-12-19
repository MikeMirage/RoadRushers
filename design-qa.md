# Economy visual implementation QA — 2026-11-03

final result: passed

## Target and evidence

Source visual truth: `art/ui-references/economy-2026-11-02/01-carrera-recompensa-cartas.png` (1536×1024, three mobile concept panels), and `02-ligas-torneos-mejoras.png`.
Implementation: `artifacts/economy/visual-drive-mobile.png`, `visual-car-mobile.png` (390×844), `visual-drive-desktop.png` (1280×800).
Browser CSS viewports: 390×844, 320×567, 1280×800; screenshot output has one pixel per CSS pixel. Browser override compensates the current 150% zoom and was reset afterward.

Full-view evidence: source and both mobile captures opened together in one comparison tool result. Compared the first and third source panels with Drive and the Borough detail. Source is a new duel and completed unlock; current saved QA profile has an ongoing cup and 4/10 Borough cards. Values and enabled state intentionally reflect actual data. No claim of pixel-identical reproduction or matching account states. Focused regions (CTA, stakes, model, cards, close control) are legible in the full mobile capture, so separate crops were unnecessary.

## Findings and iteration history

- P1, original UI: competitions and progression were primarily long text lists, unlike the visual concept. Fixed with actual scene artwork, rendered car models, compact illustrated event tiles, two-column stakes, card progress, and a visual pilot/league overview.
- P2, first mobile pass: inherited styling hid the small brand name. Fixed with scoped display; visible in final captures. Shortened the saved-entry label so it fits a single line.
- P2, event imagery: fallback could display a P1 model for P2/P3. Fixed category fallback and preferential use of the active run vehicle.
- P2, first desktop pass: primary CTA overlapped the fixed navigation at 1280×800. Reduced desktop hero height for shorter viewports and recaptured. Final CTA bottom 690.56px; navigation top 719px.

No remaining actionable P0/P1/P2 findings for this visual correction.

## Fidelity surfaces

- Typography: existing Barlow Condensed display type and DM Sans retained; large compressed titles, cyan numerical emphasis, compact secondary labels. Brand uses existing product wordmark component.
- Layout: mobile hero → stakes → CTA; desktop hero plus objective/free-race sidebar. Event tables remain inside details. Cards now illustrate locked models as well as owned ones. Short mobile screens scroll; persistent navigation remains reachable.
- Color: near-black slate panels, pale cyan progress/currency, pink primary actions, restrained outlines aligned with concept.
- Imagery: reused product coastal paddock, category art and collector workshop; actual personalized 3D model thumbnails. Existing Phosphor icons. No screenshot-as-UI. Loading is deferred to cards near the viewport.
- Copy: compact event summaries, accurate fees/prizes, persistent rules and exit controls. Global rankings remain explicitly unavailable.

## Functional verification

Opened Drive, Events, Cars, Career, Borough detail; closed detail back to collection; opened ongoing event from Drive and verified original table and preparation action. No console errors captured. At 320×567 no horizontal overflow and five navigation targets measure approximately 61×56px. At 390×844 the primary Drive action fits above navigation; car detail has visible sticky close control. At 1280×800 CTA is above navigation.

`node --test tests/league.test.js`: 16 passed. Production build passed (existing chunk-size warning).

## Intentional differences / follow-up polish

- Actual game meshes are visibly more angular than the concept's high-detail illustrative cars. They show the real collectible and customization, rather than promising an unavailable in-game model. A model-art pass would be separate work.
- Five navigation destinations follow the user's later direction; concept boards originally had four.
- Profile roadmap is compact requirement cards rather than a single illustrated carousel. All nine leagues remain inspectable.
- Physical-device validation remains outstanding. Existing celebration flows were preserved, not redesigned in this iteration.

## Decision-first revision — 2026-11-03

User feedback: decorative cards alone did not reproduce the clarity of the original mockups.

Changes: Drive now groups entry/prize, net outcome, target-card progress and a primary preparation action. Event preparation opens the car/confirmation step directly; fixed rules and circuit remain inspectable through the step navigation. No fee is charged on opening or closing preparation. Car detail shows missing cards, free unlock or upgrade cost and balance as rows, with one primary next action chosen from the actual state. The next locked league is a highlighted checklist; the rest are in an expandable overview. Duels are correctly labeled one race, not the size of their rotating circuit pool.

Assets: two new illustrations generated with Magnific / Google Nano Banana 2.1, Club and Forest; prompts and source IDs in `public/assets/prl/economy/sources.json`. Reference upload was rejected by automatic approval review; no file was uploaded and generation used text descriptions. Artwork depicts the league, while collectible cards retain the actual game models.

Evidence: `artifacts/economy/clarity-drive-mobile.png` and `clarity-next-league-mobile.png` at 390×844 CSS/screenshot pixels. Original second concept board, next-league capture and Drive capture opened in one comparison input. Next league is scrolled into view, source is an isolated conceptual screen; account progress differs intentionally. Reviewed readable labels, cyan completed/required counts, pink next action, art crop, remaining requirements and navigation.

Verified direct preparation opens Coche, X returns to Drive with 800 CR unchanged; existing pending entry quotes 0 CR. Missing-card detail shows 6/10 and an action to earn the four missing cards. No browser console errors. Desktop 1280×800 has no horizontal overflow. Desktop free-race action lives in the right-hand panel; mobile action stays directly beneath the main CTA. Portrait/desktop viewport override reset.

Added regression verifies missing-card / ready-to-unlock / insufficient-currency actions and that rendering does not mutate the wallet. Targeted suite: 17 passed. Production build passed.

Residual: mesh previews retain the existing angular game models; only newly commissioned scene illustrations were generated in Magnific. Other league artwork remains existing assets. Physical-device validation remains outstanding.

final result: passed

# Fishing Lab v0.12.0 — implementation and verification

## What changed

The catalog now has **84 entries: 83 playable selected profiles and one historical preview**. This release adds 47 playable profiles, including distinct named accounts where the descriptions differ. A playable label means the selected configuration is implemented and tested; it does not claim to reproduce every regional tradition.

The setup editor has eight category tabs. Conflicting fields and all their tabs display red highlights and exclamation marks. The issue summary explains the reason and links to each affected category. Errors block Start; advisory warnings remain visible. Keyboard navigation, numeric editing, and saved variants retain their state while tabs change.

Game variation is a combobox. It opens on the last configuration actually played, including a saved variant or Custom rules. Merely browsing or cancelling a selection does not change the next default.

## New families

| Family | Completed selected profiles | Shared mechanics |
| --- | --- | --- |
| Physical cards and building | Mulle (Sassersson and Glimne), Zwicker, Hungarian Kaszinó, African Casino (Swazi), South African Casino, Pluck, Krypkasino | Distinct physical copies, contextual values, numerical joker identities, multi-hand capture, mutable stacks, partner promises, table-only actions, captured top-card access, reverse scoring |
| Stealing and central piles | Casita Robada, Bella Donna Ħalliel, Cau Robat, Pişti, Xeri, Shlla’at, Ghârat | Whole-pile, rank-run and captured-set access; concealed openings; jack and special-card capture rules |
| Stock and sequence games | Chinese Ten, Red Frog Black Frog, Main Merah, Ronda, Cuarenta, Porrazo | Pair-to-ten captures, stock-card actions, sequence growth, declarations, challenge/response phases and live awards |
| Specialized play protocols | Mitaines, Hockey, Money, Laugh and Lie Down | Calls and completion obligations, breakaways/goals, hidden queues and public banks, pair banking and elimination |
| Regional, declaration and historical profiles | Dominican, Haitian, Diamond, Twenty-one, Tablanette, normal and Yorùbá Eléwénjewé, Spathi, Chkobba, Cirulla, Cirullone, Chorizo, Báciga, Žandari, Bella Donna, Snitch’ems, California, Callabra, Papillon, Tuxedo | Opening choices, protected Esun piles, locked tripe, declarations and wild values, compulsory captures, ordered/announced victories, counter pools and orange-call windows |
| Seep | Two-player 100-point Seep and partnership 30-point Seep | Appropriate deal schedules, thirty-point card/sweep scoring, opening restrictions and score-difference settlement |

There are 54 descriptor-backed mechanic controls in Custom setup, in addition to the existing deck, capture, build, turn and scoring controls. The same descriptors supply field help and map validation issues to tabs. Numeric and nullable select values retain their types, and named presets with unusual opening sizes or targets show their actual values.

## UI behavior

- Combined captures select every participating hand card and table target. Hints preserve the entire action without executing it.
- Declaration, pair/prial banking, forced spread, stock, response and end-turn actions appear without requiring an impossible hand selection.
- Public capture-pile tops and stock cards are shown; concealed opening cards, closed Money queues, and undisclosed opponents’ cards remain hidden.
- Declared cards show their assigned capture values and remain exposed until played. Nonstandard court values are displayed on the cards.
- Swazi captures offer optional bottom-to-top ordering, with the played hand card still placed on top.
- Money keeps its ordinary play action visible; purchases and exchanges expand separately. Papillon shows its public pool and current hand’s net counter changes.
- The incorrect-victory-claim option exposes a clearly labelled claim action and applies the loss. Out-of-turn claims cancel pending CPU work safely.
- Save/restore, undo, and CPU cache identity include declarations, openings, response windows, stock cards, multi-action phases, public exposure and pending bonuses.

## How rules were assessed

The exact source, selected tradition and non-obvious interpretation are recorded in:

- [Building and physical-card families](new-building-families.md)
- [Capture, stock and pile families](new-capture-families.md)
- [Regional, declaration and historical profiles](new-profile-families.md)

Tests include examples from the descriptions and deliberate counterexamples: actions that a simplified generic Cassino engine would permit but the selected game forbids. Score tests cover boundaries and ordering, not just totals from one random deal. Complete seeded matches exercise redeals, responses, end conditions, AI legality, physical-card conservation and serialization. Public-world tests verify that hidden information is excluded and public declarations or build promises are respected.

Passing simulations cannot prove every possible custom combination correct. Unsupported interactions are blocked with field-specific reasons, and the Rules lab remains available to simulate ten seeded deals of a Custom configuration with reproducible failure details.

## Explicit limits and choices

**Skwitz remains a preview.** Independent readings of the [1858 primary source](https://sammlungen.ub.uni-frankfurt.de/sdd/download/pdf/15098765) leave table residue and point carry after a deal with no Out claim unresolved. The paragraph sometimes cited as assigning residue to the dealer concerns drawing the final stock cards. The confirmed matching, matador, sweep and last-capture mechanics can be selected in Custom; that does not make an invented pool protocol a verified Skwitz preset.

The source notes explicitly identify selected or inferred decisions such as Egyptian Money, separate Mulle accounts, the Haitian two-player rules, Snitch’ems’ published reconstruction, Papillon’s agreed session boundary, and the South African tie convention. These choices are visible in catalog descriptions instead of silently combining incompatible accounts.

Hard and Expert in the capture-protocol families currently choose tactical moves using public information. They do not use the ordinary engine’s multi-turn search. Their legal action handling, privacy, and complete-match behavior are tested; deeper strategy for those families remains a distinct enhancement.

## Reproducing verification

```sh
npm run build
npm test
```

The focused suites are `tests/building-families.test.cjs`, `tests/capture-family-engine.test.cjs`, `tests/profile-families.test.cjs`, `tests/fishing-family-ui.test.cjs`, `tests/rule-tabs-ui.test.cjs`, and `tests/last-played-variation.test.cjs`. The shared gameplay matrix runs complete Easy and Medium matches across every playable preset, plus bounded advanced search and randomized Custom configurations. Release parity checks ensure `index.html` embeds the tested sources and all version markers agree.

Browser checks use isolated local fixtures and cover combined capture/undo, table-only building, ordered capture piles, declarations and wild values, Chkobba opening choices, Papillon spreading, hidden queues, stock actions, central piles, mobile layout, and conflict repair. These fixtures do not alter the production site or a user’s saved production match.

## Final release verification

The final merged build passed **560 tests, with zero failures**, in approximately 132 seconds. The build and version-parity checks are included in that result.

| Gate | Observed result |
| --- | --- |
| Playable preset validation | All 83 playable profiles validate both before and after setup activation |
| Complete Easy and Medium matches | 166 matches, 678 deals, and 32,615 legal actions across all 83 playable profiles |
| Bounded advanced search | 8 complete deals and 364 legal actions |
| Additional randomized deck configurations | 100 configurations: 88 playable configurations completed 176 deals; 12 incompatible configurations were blocked |
| Setup combinations | 1,152 checks: 653 playable configurations and 499 blocked configurations |
| Multiplayer deck matrix | 96 completed deals and 4,288 legal moves |

Browser verification also confirmed actual save/reload of an unfinished Laugh and Lie Down opening, and desktop and 360-pixel phone layouts. On the phone layout, changing Classic to complementary captures highlighted the capture rule, the building rule, and both tabs in red with exclamation warnings; Start was disabled. Restoring matching captures cleared the warnings and enabled Start. Cancelling after browsing Classic and reopening setup restored Pişti, the last game actually played.

The release tests caught and corrected duplicate Pâsur claim actions, a claim leaking into ordinary selection hints, and setup activation incorrectly dropping the final-sweep exclusion in the thirty-point Seep profile. Claim combinations that cannot establish a sound victory proof now return field-specific conflicts. These checks supplement the source-based fixtures; they do not remove the source ambiguity and strategy limits described above.

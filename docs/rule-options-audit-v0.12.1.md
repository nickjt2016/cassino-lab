# Rule option audit — v0.12.1

The v0.11/v0.12 controls were compared with the existing capture, building,
dealing and scoring settings. This release presents one control for each of
the duplicated decisions below, while keeping saved variants and the
documented playable profiles compatible.

## Consolidated decisions

| Decision | Previous overlap | Consolidation and compatibility |
| --- | --- | --- |
| Combined hand-card capture | `multiHandCapture` and `handCardsPerTurn` had to agree; the validator rejected either being enabled alone. | One **Combine hand cards for a capture** switch sets both legacy fields. There is no independent multiple-hand-card turn mode to lose. Existing saved fields remain readable. |
| Number of rank-only matching cards | `rankCaptureCount` offered one/odd while `allMatchingFaces` separately enabled any number and overrode the odd policy. | One rank-only capture choice represents **one / odd number / any number**, backed by the two existing fields. Numerical sum groups remain a separate rule. |
| Match length | `matchDeals` and `dealsPerPlayer` were simultaneously editable, but dealer circuits silently took precedence. | One match-length mode selects **target score / fixed number of deals / deals per player**, with only the applicable count active. A dealer circuit still follows the selected player count; it is not permanently converted to a fixed count. Switching modes remembers each count within the current draft. Older configurations containing both fields keep their original precedence until the mode is edited. |
| Announced target claim | `claimRule:'cassino'` and `'hungarian'` reached the exact same secured-point claim branch. | The menu has one announced-target claim choice. `normalizeRules` converts the legacy Hungarian spelling to `cassino`; the Hungarian preset retains its 11-point target and combined captures. Incorrect-claim penalties remain independently configurable. |

The relevant implementation is in `src/app.js` (the rule editor and
`updateDraftSetting`) and `src/engine.js` (`normalizeRules`, `validateRules`,
`rankCaptureValid`, `rankCaptureMoves`, `claimStatus` and `finishHand`).

## Similar controls that change different behavior

| Controls | Why both capabilities are needed |
| --- | --- |
| Rank-only capture count and `captureGroups` | A rank-only king can take one, an odd number, or any number of kings. A numerical 8 can take one or several groups such as 8 and 3+5. Changing numerical group count cannot reproduce all rank-only policies. |
| `requireAllDirect` and `captureExtent` | With a 5, a table 5, and a table 2+3, requiring direct matches still permits taking only the 5. A maximal capture also requires the extra 2+3 group. |
| `forcedCapture`, `captureFromAnyHand` and `forcedSweep` | These ask different questions: can the selected card capture, can any held card capture, or can any held card clear the entire table? A possible ordinary capture is not necessarily a possible sweep. |
| `contextualValues` and Royal/custom card values | A contextual ace can be 14 in the hand and 1 on the table. Giving every ace the alternatives 1/14 allows extra combinations that contextual values forbid. |
| `packCount` and custom deck selection | Two packs contain distinct physical copies of the same printed card. Selecting a subset of a single pack cannot supply the second copy or identical-card captures. |
| `pileAccess` and `capturePileRule` | African exposed-top access transfers individual captured cards into a build or capture. Whole-pile, top-run and captured-set stealing transfer different units and use different legal actions. |
| `tableOnlyBuild` and `actionsPerTurn` | A table-only construction needs the multi-action turn framework, but table building itself is an action permission. Pluck and African pile actions have additional timing and ownership rules. Enabling a turn framework is not permission for every extra action. |
| Mutable, protected, locked-rank and ordinary multiple builds | An ordinary multiple build contains fixed equal-total groups. Zwicker piles may change value, Esun piles must be captured alone, and a Haitian tripe adds equal ranks without adding their values. None is reproduced by merely enabling multiple builds. |
| `stockTurn`, `drawBeforePlay` and replacement draws | Playing a revealed stock card, privately drawing before choosing a play, and replacing a card after a play expose different information and permit different decisions. |
| `identicalCaptureBonus` and `previousCardBonus` | An identical-card bonus requires matching printed suit and rank from another pack. A previous-card bonus depends on the preceding player's action and need not match suit. |
| `highSequenceMax` and `sequenceMax` | The former can shorten only the high sequence while retaining a longer low sequence, as in Cirulla. A common cap cannot reproduce that asymmetry. |
| `seepHouseLimit` and independent-build limits | The Seep limit counts houses on the entire table, including shared houses. The ordinary limit counts an individual owner's independent builds. |

These distinctions are implemented in `describeCapture`, `validateAction`,
`tableCardValues`, `makeDeck`, `validateBuildingAction`, `describeMutableBuild`,
`describeProtectedBuild`, `scoreSequences` and the Seep validation/actions.
Named scoring systems remain useful presets for combinations of point-card,
majority, sequence and end-condition rules; their labels do not imply that each
label is a new independent primitive.

## Conditional overlap and inactive preferences

Some settings are redundant only while a parent mode is active. A variable
sweep formula replaces fixed `sweepPoints`; excluding the entire final batch
also excludes its final play. The editor makes the covered controls inactive
and explains which rule supplies their behavior, while retaining their values
for when they become applicable again. A conflicting required value must
remain repairable rather than being trapped behind an inactive control.

An incorrect-claim penalty remains a separate preference: it changes the
outcome of a false claim and only matters when announced claims are enabled.
It is not merged with the announced-claim selector.

## Verification

The complete release suite passed **575 tests**. The isolated browser harness
in `tests/menu-state-browser.html` passed all **12 checks** at 320×568,
360×640, 390×844, 844×390 and 1280×800. It exercises the real application code
inside a sandboxed iframe so the checks cannot overwrite an existing game's
browser storage. These are browser viewport checks, not a claim of testing on
physical Android hardware.

The focused compatibility test in `tests/claim-alias-compatibility.test.cjs`
loads an old Hungarian-claim save, rejects a claim based on unsecured
majorities, performs a legal capture, and verifies that the same out-of-turn
claim wins with the same score under the old and canonical spellings. It also
checks the explicit incorrect-claim loss without spending a hand card.

The setup review selected **all 83 playable profiles** and compared each
effective rules object with the engine's normalized source preset. All 83
matched and validated. Direct action checks verified that the consolidated
rank selector allows the expected one/two/three-card matching captures:
one = yes/no/no, odd = yes/no/yes, and any = yes/yes/yes. A legacy configuration
with both `matchDeals:4` and `dealsPerPlayer:2` retained its dealer-circuit
precedence, and switching modes cleared the other active field while
remembering both numeric choices during that draft.

Existing building, capture and profile tests contain examples and
counterexamples for the distinct mechanics above. Field-specific conflict
warnings map the stored legacy fields to their consolidated controls, so
issues remain reachable even when an old field no longer has its own input.

# Building, physical-card and multi-action families

This change implements `mulle`, `mulleGlimne`, `zwicker`, `hungarian`, `african`, `southAfrican`, `pluck` and `krypkasino`. Each catalog entry identifies the selected account and links to its source. Changes to other families belong to parallel engine work and must retain their routing and validation when these commits merge.

## Chosen accounts

| Profile | Implemented account | Source |
| --- | --- | --- |
| Mulle | Ola Sassersson: two packs, five-card batches, five initial table cards, unequal final batch; identical-only captures earn five. Swedish point cards are counted per physical copy; one spade-majority point, no card-majority point. Tied target scores continue. | [Pagat: Nordic Casino](https://www.pagat.com/fishing/nordic_casino.html) |
| Mulle, Glimne | Dan Glimne: four-card batches, eight table cards, hand/table values A 14/1, 2♠ 15/2 and 10♦ 16/10; building and the played-value identical-card bonus. Its card scoring is separate from Sassersson’s. | [Pagat: Nordic Casino](https://www.pagat.com/fishing/nordic_casino.html) |
| Zwicker | Dithmarschen partnership account: 55 cards; distinct 15/20/25 jokers; three stages of 4, 4, 5 cards. Mutable piles permit one-card addition/subtraction/equality and public partner reserves. The six-joker and Christiansen games are not conflated with it. | [Pagat: Zwicker](https://www.pagat.com/fishing/zwicker.html) |
| Hungarian Kaszinó | David Kirchner account: three-card hands, combined hand totals, no 13-point ceiling, no building. The other published versions’ extra turns, alternate redeal starter and exposed final hands are not applied. | [Pagat: Royal Casino](https://www.pagat.com/fishing/royal_casino.html) |
| Swazi | Jonathan Dushoff account: one hand card within a multi-action turn; table-only construction and augmentation; opposing exposed-top reuse; shared partnership capture stacks. Two-player first-batch restrictions apply. Computer opponents exercise their right to insist on complete captures and friendly-build augmentation. | [Pagat: African Casino](https://www.pagat.com/fishing/african_casino.html) |
| South African | Faizal Asmal account: pip-only pack, exposed-top captures, numeric capture-stack ordering and phase-dependent drifting. Previous-deal lowest scorer starts next. The source does not specify tied-lowest order: the catalog explicitly states clockwise selection among tied-lowest players. | [Pagat: African Casino](https://www.pagat.com/fishing/african_casino.html) |
| Pluck | One optional loose-card pluck per batch, immediately before or after the hand play. Excludes scoring cards, builds, the last table card and the just-trailed card; does not change last-capture ownership. Odd court matching and joint build raises are reusable options. | [Cats at Cards: Cassino](https://www.catsatcards.com/Games/Cassino.html) |
| Krypkasino | Swedish double-pack reverse game: hand/table aces, maximal compulsory captures, compulsory available sweeps, balanced setter credits, identical-card double sweeps, and court cards set aside at every deal. Lowest score wins a fixed series. | [Pagat: Krypkasino](https://www.pagat.com/fishing/krypkasino.html) |

Where an account permits an agreed series length without fixing one, the preset chooses a configurable fixed number of deals. This is a match-length choice, not an assertion that the source defines that target.

Hungarian `claimRule:'cassino'` and Pluck `claimRule:'cassino', claimFailure:'lose', endgameRule:'orderedCassino'` rely on the parallel declaration/scoring integration. These fields must survive the merge. The corresponding claim and counting-order tests belong to that integration.

## Engine contract

`BUILDING_RULE_OPTIONS` contains control descriptors with canonical UI tabs (`deal`, `values`, `capture`, `build`, `turn`, `score`). Existing fields that became active are included: `multiHandCapture`, `handCardsPerTurn`, `tableOnlyBuild`, `actionsPerTurn`, `pileAccess`.

`buildingFamilyActions(state, cardIds?, targetIds?)` returns legal, labeled extra actions. A null hand selection considers all available hand cards; an empty array requests actions without a hand card. A nonempty table selection narrows candidate actions. `buildingFamilyStatus(state)` supplies the current explanation and hand/table selectability.

| Action | Shape |
| --- | --- |
| Combined capture | `{kind:'capture', cardId:first, cardIds:[...], targetIds:[...]}` |
| Table-only build | `{kind:'tableBuild', value, targetIds:[...]}` |
| Exposed-top augmentation | `{kind:'pileBuild', cardId?:id, value, targetIds:[base,...], pilePlayers:[seat,...]}` |
| Exposed-top capture | `{kind:'pileCapture', cardId, targetIds:[...], pilePlayers:[seat,...]}` |
| Pluck | `{kind:'pluck', targetIds:[looseId]}` |
| Complete a multi-action turn | `{kind:'endTurn', targetIds:[]}` |

Single-card callers retain `cardId`. A multi-action turn stores `buildingTurn` with `played`, `playedCardId`, `pendingCaptureIds` and `swept`. A second hand play is rejected. Augmenting an opposing Swazi build creates a capture obligation that must be discharged before ending the turn. The end-turn path alone deals the next batch or scores the finished hand.

Swazi partners share the physical stack at their lowest seat number. The exposed card is always `captured.at(-1)`. A Swazi capture may supply `captureOrder`, containing every captured table card exactly once, excluding the played hand card; that hand card always goes on top. Omission uses a valid deterministic order. South African capture order is mandatory and automatic.

## Physical identities and value contexts

Pack one preserves IDs such as `S1`. Pack two uses IDs such as `S1@2`, with `baseId:'S1'` and `copy:2`. `cardKey` returns the printed identity, so custom point/value maps apply to both copies. Each copy independently contributes its card points.

`allCards(rules)` includes the selected joker identities. Zwicker jokers carry `jokerKind`, `jokerCaptureValue` and `jokerPoints`; keys are `X1`, `X2`, `X3`. Ordinary interchangeable jokers retain the shared `Joker` key.

`cardValues(card,rules,'hand'|'table')` distinguishes contextual values, and `tableCardValues` is the table shorthand. Per-instance declared values take precedence. A constructed pile stores its declared value; its physical cards are conserved without later reinterpreting the pile as loose cards.

## Public information and AI

Public snapshots carry the transaction phase, deal number, pluck allowance, set-aside cards and public build promises. Sampling reserves physical cards for promises as well as current builds. Equal-value mutable piles can share one matching reserve; ordinary independent builds retain their distinct-card reservations.

Opposing Swazi capture-stack interiors are canonicalized in public snapshots, then resampled; their current exposed tops stay fixed. This prevents hidden ordering from leaking into strategy. Root action identity includes all spent hand IDs and chosen captured piles. Multi-action or privately ordered-pile positions are not labeled exact endgame solutions merely because the remaining hand count is small.

Manual combined captures accept all selected hand cards. Exhaustive generation has no six-card cardinality cap; CPU candidate lists use an explicit count budget, and search still honors its interruption callback.

## Verification

`tests/building-families.test.cjs` has 44 focused tests at initial handoff, expanded by follow-up tests for redeal order, five-player scheduling, explicit partner ownership and large-hand search safety. Cases include the published Hungarian 24-point capture, Zwicker mutable/equal piles and partner reserve, Krypkasino maximal choices and double-sweep transfer, sequential Swazi 9 + (4+5) then (7+2), all three South African eight-build choices, and Pluck timing/target restrictions.

The suite also completes two seeded matches for twelve profile/configuration combinations (including Swazi and South African player counts), checks card conservation after every action, round-trips snapshots, samples public positions, and executes budgeted advanced-AI decisions in new phases. Contextual impossible-deck detection, custom configuration conflicts and seven-card captures have explicit checks.

A further 77 existing engine/AI/multiplayer/conflict tests passed in the integration subset. The remaining old test asserts that multi-hand captures must stay unavailable; that expectation is obsolete and requires updating alongside root UI work. Earlier core gameplay/custom-deck/build-reservation/signed-build regression tests also passed (38 tests).

### Follow-up hardening

Mutable builds optionally carry `buildOwner` to choose a publicly signalled partner even when the builder also holds the value. Build options expose this as a labeled alternative. It is included in search action identity.

Combined-capture enumeration immediately rejects empty tables and prunes hand-set sizes above the largest possible table total. Bounded CPU lists also have an explicit traversal budget; manually selected sets and the interruptible exhaustive generator retain their full cardinality semantics. Hungarian’s next batch starts with the nondealer even when multi-card actions changed which player emptied their hand last. Five-player Krypkasino is accepted as a five-deal series.

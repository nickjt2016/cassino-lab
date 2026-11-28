# Complementary captures and special cards

This release adds a common capture predicate and generator for complementary totals and physical-card powers. Manual moves, compulsory-capture checks, exhaustive legal actions, hints and computer candidates use the same rules. Ordinary equal-value captures and builds keep their existing behavior.

## Configuration contract

| Field | Values and meaning |
| --- | --- |
| `captureRule` | `match` (default), `total`, or `matchOrTotal`. A total includes the played card and one nonempty selection from the table. Multiple copies of that total cannot be combined in one capture. |
| `captureTotal` | Integer 1–30; default 15. Active in either total mode. |
| `cardPowers` | `none`, `basra`, `pasur`, `aceSweep`, or `aceNoSweep`. Powers identify physical ranks/cards and require the entire permitted selection. |
| `openingCapture` | `none` or `total15`. With four opening cards, a total of 15 or 30 awards the dealer those cards and one or two sweeps. |
| `ignoreLastBatchSweep` | Suppress sweep awards while the stock is empty, throughout the final batch. |
| `sweepScoreLimit` | Suppress a side’s sweep awards at this prior-hand score or higher; zero disables the limit. |
| `sweepCancelMode` | `net` uses final hand totals. `immediate` cancels one opposing recorded sweep as each new sweep occurs. Requires `sweepCancel`. |

The existing direct/additive switches govern equal-value matching; total captures have their own predicate. Compulsion in these profiles concerns the card chosen to play. A different card that cannot capture can still be trailed. Complementary modes and special powers currently require building to be disabled, because these source games do not define mixed build obligations.

Exact-total generation tracks reachable suffix sums bounded by the target. It does not generate every table subset or every multiple of a target before rejecting them. Generation stays interruptible; bounded CPU candidates and exhaustive legal actions share validation.

## Completed profiles and selected variants

### Escoba

The profile uses 40 cards, with J/Q/K representing the Spanish 8/9/10 values, three-card hands, four opening cards and a target of 21. Captures total 15 including the played card. Opening layouts totaling 15/30 award one/two dealer sweeps. Scoring awards cards, diamonds (coins), 7♦, sweeps and Setenta. Setenta compares the best card in each suit lexicographically, using 7, 6, A, 5, 4, 3, 2, courts; all four suits are required. This deliberately differs from summing Scopa’s primiera values. Two to four players are supported, including four players in pairs or individually. Residue goes to the last capturer without a sweep.

Source: [Pagat: Escoba](https://www.pagat.com/fishing/escoba.html).

### Basra

The selected Egyptian-style game uses 52 cards, four-card hands, two players or four partners, and target 101. Opening jacks and 7♦ are buried and replaced. Jacks take the whole table without a basra; 7♦ also clears, earning the bonus only when the table contains numerals totaling at most ten. Empty-table power cards stay on the table. Queens/kings take all matching ranks; ordinary captures take compatible matching groups. A normal basra scores ten. Aces and jacks score one each, 2♣ scores two, 10♦ scores three, and most cards scores thirty. Tied card-majority points carry to the next hand, including repeated ties. Lebanese scoring, double-jack bonuses and alternative 7♦ conditions are separate variants.

Source: [Pagat: Basra](https://www.pagat.com/fishing/basra.html).

### Pâsur

The profile uses 52 cards, four-card hands and target 62. Numerals complement eleven; Q/K pair with one same-rank card. Jacks take all numerals and jacks, leaving Q/K. Opening excess jacks or courts trigger a redeal; a single jack is replaced. Surs score five and cancel chronologically. Jacks never score a sur; neither the final batch nor a side already on fifty permits an award or cancellation. Aces/jacks, 2♣ and 10♦ score 1/1/2/3. Seven clubs secure seven points for two sides. In the three-player game, a tied pair of club counts gives the award to the other player. Supported seating is two, three, or four in pairs.

The optional mid-hand claim uses captured points and a certain club award. Uncaptured clubs cannot turn a provisional three-player lead into a claim. Prior-hand target ties must be resolved at hand end. Claims may be made outside the claimant’s turn, and leave all cards in place.

Source: [Pagat: Pâsur](https://www.pagat.com/fishing/pasur.html). The repeated-jack replacement case is also described in [Cats at Cards: Basra/Pasur](https://www.catsatcards.com/Games/Basra.html).

### Scopa relatives

`assoPigliatutto` lets an ace clear and score a sweep when no ace is on the table; otherwise it pairs one ace. `scopaDassi` excludes ace sweep bonuses. Both leave an ace on an empty table; no optional self-capture or Napola is enabled. `scopaQuindici` selects Pagat’s first version: only totals of fifteen capture. It retains Scopa scoring and the final-play sweep exclusion; Escoba’s opening awards are absent. All three use ordinary Scopa’s 40-card pack, three-card hands and target eleven. The combined match-or-total predicate is available for custom rules, without claiming to implement every named Quindici variant.

Source: [Pagat: Scopa variations](https://www.pagat.com/fishing/scopa.html).

## API and verification

`claimStatus(state, playerIndex = state.turn)` returns `{ok, reason?}` or `{ok:true, points, scores, winner, playerIndex}`. `applyAction(state, {kind:'claim', playerIndex})` finishes an eligible Pâsur game with `result.claimed = true`. Public AI information and saved-state copies retain the ordinary scoring fields; no hidden cards are used to establish eligibility.

The capture extension tests include an independent exhaustive small-table oracle, alternate values, a 53-card table, special-power completeness, opening redeals/awards, all sweep exclusions, chronological three-sided cancellation, Setenta ordering, majority carryover, claims during another seat’s turn, public copies and seeded complete deals. Scoring primitives are shared with the separate scoring foundation; their named profiles do not duplicate point bookkeeping.

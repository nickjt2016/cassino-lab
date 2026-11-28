# Capture, pile, stock and response families

This change implements seventeen formerly preview-only catalogue entries. Each catalogue row includes its rule source and identifies the selected version. Traditional games have local differences; the entries below identify the actual defaults, rather than treating every published variation as interchangeable.

## Selected versions and source records

| Preset | Implemented version | Source |
| --- | --- | --- |
| Casita Robada | Argentine 40-card pack, anticlockwise play, four-card batches, compulsory matching captures, whole-bundle theft, most cards over one agreed deal. | [Pagat: Stealing Bundles / Casita Robada](https://www.pagat.com/fishing/bundle.html) |
| Bella Donna Ħalliel | The CatsAtCards two-player, four-card-hand version: one matching/summing group, optional captures, whole-pile theft, red-card values and fixxa/stoppa, target 150. | [CatsAtCards: Bella Donna and Halliel](https://www.catsatcards.com/Games/Cassino.html) |
| Pişti | Four players in partnerships, anticlockwise, concealed opening cards, public bottom stock card, jack clears, 10/20 pişti bonuses with opening/final exclusions, target 151. | [Pagat: Pişti](https://www.pagat.com/fishing/pishti.html) |
| Xeri | Two players, six-card batches, opening top-rank restrictions, jack clears, 10/20 xeri scores and 25 base points; one agreed round. | [Pagat: Xeri](https://www.pagat.com/fishing/xeri.html) |
| Shlla’at | Sudanese 54-card version, three players, private draw before playing, capture chains while stock remains, ace/joker rules, stealable top sets, target 500. | [Pagat: Shlla’at](https://www.pagat.com/fishing/shllaat.html) |
| Ghârat | Anticlockwise Iranian game, buried opening cards, matching top runs from the play pile or a chosen capture pile, own-pile protection, unscored residue, target 500. | [Pagat: Ghârat](https://www.pagat.com/fishing/gharat.html) |
| Chinese Ten | Two players with twelve cards each and four on the floor; complementary pairs, printed-rank court matches, hand action followed by an exposed-stock action; net score relative to 105. | [Pagat: Chinese Ten](https://www.pagat.com/fishing/chinten.html) |
| Red Frog Black Frog | Chinese Ten play with the Thai black-card scoring schedule, including 50 for the spade ace; one deal. | [Pagat: Red Frog Black Frog](https://www.pagat.com/fishing/chinten.html#redfrog) |
| Main Merah | Two-player Indonesian deal: ten-card hands, twelve on the floor, dealer starts, red-card scoring. Opening rejection includes the described complementary-group impossibility safeguard. One deal. | [Pagat: Main Merah](https://www.pagat.com/fishing/chinten.html#mainmerah) |
| Ronda | Moroccan 40-card game, three-card batches, nonwrapping sequences, ronda/tringa declarations, legal bluffing, risky challenges, caida/counter response, live target 41. | [Pagat: Ronda](https://www.pagat.com/fishing/ronda.html) |
| Cuarenta | Ecuadorian two-player game, five-card batches, empty opening floor, matching/summing followed by sequences, four-of-a-kind immediate wins, triple declarations, caida/limpia limits and live target 40. | [Pagat: Cuarenta](https://www.pagat.com/fishing/cuarenta.html) |
| Porrazo | Published options are selected explicitly: final tendido, sequences stop at king, and automatic declaration claims. Includes cards in place, counter porrazo, San Benito, exact tendido scoring and target 61. | [Pagat: Porrazo](https://www.pagat.com/fishing/porrazo.html) |
| Cau Robat | Three players with full hands; distinct opening ranks, wrapping sequences, theft only within a sequence, cau/recau/contracau, ordered card payments and unpaid debts. One agreed hand. | [Pagat: Cau Robat](https://www.pagat.com/fishing/cau.html) |
| Mitaines | Two-player French Canadian game: voluntary calls, obligatory completion, higher calls, single-card steals, added gloves/socks, doubles, jack combinations, opening combinations and diamond-ten points, target 500. | [Pagat: Mitaines](https://www.pagat.com/fishing/mitaines.html) |
| Hockey | Modern two-player Canadian game: five-card batches then six, breakaways, jack exceptions, three periods, four-card sudden-death overtime with a final six-card batch. | [Pagat: Hockey](https://www.pagat.com/fishing/hockey.html) |
| Money — Egyptian | The documented Egyptian automatic-match version; both play queues are concealed, purchases are allowed before any play, opponent purchases come from the bottom, Q=5/K=10/J=15, and equivalent-value exchanges are available. | [Pagat: Money](https://www.pagat.com/war/money.html) |
| Laugh and Lie Down | Willughby/Parlett five-player reconstruction: eight-card hands, twelve-card floor, optional opening banking, matching sets, elimination, dealer residue and zero-sum stake accounting. Five deals rotate the dealer advantage. | [Parlett: Laugh and Lie Down](https://www.parlettgames.uk/histocs/laughand.html) |

### Explicit adjudication decisions

These are visible choices of the software implementation, not extra claims about universal traditional rules.

- **Bella Donna Ħalliel:** the source describes fixxa/stoppa as increasing the scoring values of captured cards. Those increments are attached to physical cards and transfer with a stolen bundle. Coincident fixxa and stoppa each add their increment. The Halliel paragraph does not separately spell out how those accumulated increments move; this interpretation follows the preceding per-card scoring description and is covered by a theft fixture.
- **Ghârat:** one play chooses one matching target pile and takes its exposed equal-rank run. The source describes a matched pile in the singular and does not explicitly discuss simultaneous captures from several piles. This choice is stated in the catalogue note. Cards beneath the exposed run become visible only as the run is removed.
- **Cuarenta:** declarations and remembered ronda-capture bonuses are tracked automatically. The application enforces complete sequences and does not simulate accidental missed captures or forgetting a score claim.
- **Porrazo:** the three selected options are all described by the source. This entry deliberately states them. The final tendido is arranged for its maximum legal positional score; no inferior arrangement is required from the player.
- **Laugh and Lie Down:** provable pair claims are adjudicated immediately, and the application prevents throwing away an eligible unmatchable set or overlooking two cards in a table prial. This preserves the capture/elimination/stake game without a real-time race to punish an interface mistake. The historical reaction contest is not simulated.
- **Money:** this is explicitly the Egyptian version. The Jordanian reaction race, Syrian prices, optional money aces and optional diamond-seven power are not enabled by this entry.

## Configurable mechanisms

`CAPTURE_RULE_OPTIONS` exports descriptors for all new controls. It includes the label, type, select values, description and destination rule tab. These mechanisms can be changed in a custom configuration:

- `tableMode`: separate cards or a central stack.
- `capturePattern`: ordinary configured matching/sums, pair-to-ten, or ascending sequence.
- `capturePileRule`: none, whole bundle, equal-rank top run, top captured set, or a pile reached inside a sequence.
- `stockTurn`: expose and resolve one stock card after each hand-card action.
- `drawBeforePlay` and `repeatAfterCapture`: private draw and capture-chain timing.
- `stackJackCapture` and `stackBonus`: jack clearing and single-card bonus policy.
- `specialCaptureCards`: Shlla’at aces/jokers and protection rules.
- `sequenceWrap` and `sequenceResponse`: king-to-ace continuation and explicit counter-capture phases.
- `familyCalls`: named protocols for declarations, obligations, breakaways, closed-queue economies and elimination.

Every incompatible combination returns structured validation issues with all relevant field keys. The UI can mark both the control and its category tab. These modules require building to be disabled; independently implemented hand declarations and special table powers cannot silently override one another.

The existing score-profile control includes the family scoring schedules. Custom card-point overrides remain effective. Family event bonuses also work with a general scoring profile, rather than disappearing when the player changes a score setting.

## Action and presentation contract

`familyActions(state, cardId?)` returns complete, legal, labelled actions. Validation and execution consume the same action descriptions. The UI must preserve the action object; it need not reconstruct sequence targets, selected capture piles or monetary exchanges. An invalid or stale action is rejected without mutation.

Ordinary family actions retain `capture` and `trail`. Additional actions include:

| Action | Purpose |
| --- | --- |
| `stockCapture`, `stockTrail` | Resolve the exposed stock card; no hand `cardId` is used. |
| `steal` | Capture one or more explicitly listed `pilePlayers`, according to the selected mechanism. |
| `familyCounter`, `familyResponsePass` | Counter the pending equal-rank capture or allow it. |
| `familyDeclare`, `familyChallenge`, `familyAllowDeclaration` | Announce, challenge, or accept potentially winning Ronda points. |
| `mitainesPlay` | Play, call a set, continue an obligation, or steal a call. A call uses `callSize` and `addTop`. |
| `moneyPlay`, `moneyBuy`, `moneyExchange` | Turn over the unknown queue top, buy a precise number of cards, or exchange equal money values. |
| `laughSet`, `laughReady`, `laughCaptureSet`, `laughDown` | Bank an eligible set, finish opening inspection, spend a set, or lie down. |

`familyStatus(state, viewer)` returns a public title/message, optional labelled details, and selectability flags. Money additionally returns `handHidden:true`. Ronda declaration details reveal the size first; the rank appears only after public proof or a challenge. Mitaines call ranks are public immediately.

## Physical-card and information model

All physical cards remain in one conserved zone. The existing `players[].hand`, `players[].captured`, `table`, `stock` and `unclaimed` zones are retained. New zones are:

- `hiddenTable`: concealed opening entries. Render backs/count only.
- `stockCard`: one exposed second-action card, or `null`.
- `family.response.cards`: openly played cards awaiting a counter-capture decision.
- `family.banks` and `family.floorBank`: Money picture cards.

The last array element is the top of a central or captured pile. Money is different: its concealed hand queue uses index zero as the next card to be played. `knownStockBottom` is a public reference to an existing stock card and is not a second physical zone.

Pişti tracks concealed opening cards after capture in `family.hiddenCapturedIds`. The capturing side can see them; opposing public observations contain only counts. Challenged Ronda hands expose `players[].exposedCardIds` and are constrained in sampled worlds. Shlla’at records captured-set boundaries in `family.captureSets`; equal-rank adjacent sets merge.

`publicPosition` removes unseen identities and closed-queue order. `samplePublicPosition` preserves exposed cards, the known stock bottom, live Mitaines obligations and truthful automatic declarations while allocating the remaining unseen physical cards. Family simulation copies use independent serialized containers. Save/restore therefore preserves pending stock plays, responses, debts, calls, banks and declarations.

Hard/Expert currently use a family-specific public-information tactical evaluation. They produce legal decisions for every phase and do not inspect the live opponents' hidden hands. The deeper Cassino search remains unchanged for ordinary games; equal search strength across all new protocols is not claimed.

## Verification

Run:

```sh
node --test tests/capture-family-engine.test.cjs
```

The dedicated suite has 59 tests at this checkpoint. It includes primary-rule examples and forbidden alternatives, printed card totals, hidden-information observations, ordered Cau transfers, the Cuarenta 36-to-40 exception, Mitaines stolen/added combinations, Ronda proof/challenge behavior, Money queue direction, and Laugh's residue recipient.

For all seventeen profiles it also runs seeded complete deals and complete matches using ordinary and public-information AI decisions. Every action is checked for legality and conservation; serialized copies must produce identical next states. Public samples are repeatedly checked for complete physical-card conservation, and Money wins must own all forty number cards and all twelve money cards. Additional fixtures verify the winning-declaration challenge window, concealed third-card privacy, independently disabled stealing/jack switches, public stock-bottom lifecycle, and both overtime endings.

Integration fixtures additionally cover ordinary/contextual capture values with pile theft, two physical packs sharing printed point identities, final-sweep exclusions and immediate cancellation under general scoring, exposure clearing at a new Ronda batch, table remainders, secured target claims, and the setup activation of all 83 playable catalogue profiles. Unsupported combinations of independent opening, turn, declaration and victory protocols return field-specific conflicts. The dedicated capture, building and regional-profile suites are run together so their shared score, action, public-information and completion paths remain compatible.

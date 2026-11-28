# Fishing rules in v0.11.0

This release implements the first expansion milestone: reusable capture and scoring rules, complete profiles using those rules, and the main four-player partnership form of Seep. The larger multi-card, multiple-pack and captured-pile systems remain separate roadmap work.

## Playable additions

Choose **New Game → Game variation**. The selected profile supplies its deck, deal, capture rules, scoring and target; its description identifies the variant. Open **Settings → Current rules** during a game for help based on the active configuration.

| Profile | Selected implementation | Main new behavior |
|---|---|---|
| Seep | Four players in fixed partnerships; main 100-point pack; one baazi | Four-card opening bid, concealed floor, constrained first play, full subsequent deal, shared houses, score-difference settlement. |
| Escoba | Standard 40-card, total-15 game to 21 | Complementary captures, dealer opening sweeps, Setenta comparison. |
| Basra | Egyptian 52-card form to 101; two players or four in partnerships | Jacks and 7♦ clear the table with different sweep treatment; tied card-majority points carry. |
| Pâsur | 52 cards, target 62; two or three players, or four in partnerships | Total-11 numeral captures, jack powers, chronological sweep cancellation, club scoring and mid-hand victory claims. |
| Cicera | Four-player partnerships, 12-card hands, target 51 | Optional single-group captures, rank-only courts, combined capture bonuses and spade sequences. |
| Scopa — Re Bello | Standard Scopa plus the diamond king | Additional point for K♦ while retaining the usual diamond-seven point. |
| Scopa — Napola | Scopa to 21, low diamond sequence capped at nine cards | Sequence points and complete-diamond-suit victory. |
| Scopa con le Scalette | Scopa to 21, sequences from both ends of diamonds | Separate low/high sequence scores and complete-suit victory. |
| Asso Pigliatutto | Ace-clearing Scopa | Ace captures table aces when present; otherwise clears the table with the selected sweep policy. |
| Scopa d’Assi | Ace-clearing Scopa without an ace sweep bonus | Same clearing mechanism with its distinct scoring exception. |
| Scopa di Quindici (total 15) | Explicit total-15 Scopa variant | Played card plus one table group must total 15. This is the complementary-only version. |

The capture profiles have source-based player limits. The setup validator reports incompatible arrangements. Generic capture and scoring options remain available for other custom configurations.

## Reusable options in Game Variations

| Area | New controls |
|---|---|
| Capturing | Matching groups, complementary total, or matching-or-total; editable target; Basra/Pâsur/ace powers. |
| Deck and dealing | Opening total-15/30 dealer capture; Basra/Pâsur table restrictions; Seep opening bid. |
| Card points | Independent per-card scoring overrides, including zero and negative values. Capture values remain separately configurable. |
| Capture bonuses | Same suit, at least a chosen number of table cards, and a same-rank capture of the previous player's just-trailed card. |
| Sequences | Low or both-end runs, selected suit, cap in cards per run, and complete-suit victory at the scoring boundary. |
| Sweeps | Immediate or hand-end cancellation, last-batch exclusion and previous-deal score cutoff. |
| Turn order | Clockwise or anticlockwise progression. |
| Seep houses | Unlimited houses or at most two houses on the whole table. |

Complementary capture and clearing-power families are configured without builds. The engine rejects unsupported mixtures rather than allowing an obligation that can never be discharged. Custom point overrides replace a card's point value while majority, sequence, event and sweep categories still apply.

## Seep details

The bidder receives four cards. The four floor cards remain private until a legal bid from 9 to 13 is selected. The opening play must create a house at the bid value, capture with that value, or trail that value when legal. The remaining cards are then dealt, leaving eleven cards for the bidder and twelve for the other players.

House ownership can include opposing co-owners. Each owner retains a matching card; adding to a partner's house can retain the partner's ownership. Creating a house absorbs available matching sums and merges houses of the same value. Cemented houses retain their fixed value.

Scores are accumulated as the lead between teams. A 100-point lead wins the baazi. Scoring fewer than nine points in a deal, **including sweep points**, loses the baazi regardless of the earlier lead. Opening sweeps score 25, ordinary sweeps 50, and the final play earns no sweep. The result screen labels the running lead separately from points scored in the hand.

This profile does not represent two-player Seep, 30-point Seep, or a multi-baazi session. Changing a target alone would not reproduce those variants, so incompatible Seep settings are blocked.

## State, AI and interaction

Validation, legal-action generation, hints, CPU evaluation and hand settlement share the same capture/scoring rules. AI sampling receives the count of concealed Seep floor cards, not their identities. Shared house ownership and scoring history survive the public-view and simulation-copy paths.

Bids do not spend a hand card or increment the ordinary card-move counter. Saves and CPU-search caching therefore track the opening stage as well as the move number. Pâsur claims can occur while an opponent is preparing a turn: the claim cancels pending CPU work, preserves unplayed cards and records an undo checkpoint. Undo resumes the restored actor. Numeric rule edits keep the Start button mounted through blur/change events.

The browser audit page includes isolated live profiles for checking bid controls, dealing, hints, settings and ordinary moves without accessing a saved match.

## Sources and remaining work

The release catalog contains **79 entries: 36 playable profiles and 43 research previews**. Automated verification covers 340 test cases, with the complete suite followed by focused reruns of updated endgame/UI expectations. The complete-match audit finished **72 matches, 320 deals and 14,044 legal actions**, including bids and claims. Additional checks cover all four Seep CPU levels, randomized custom decks, scoring examples, old saves, claim/undo transitions and generated-release parity.

Selected profile rules were checked against the corresponding Pagat accounts:

- [Seep](https://www.pagat.com/fishing/seep.html)
- [Escoba](https://www.pagat.com/fishing/escoba.html)
- [Basra](https://www.pagat.com/fishing/basra.html)
- [Pâsur](https://www.pagat.com/fishing/pasur.html)
- [Cicera](https://www.pagat.com/fishing/cicera.html)
- [Scopa and its variants](https://www.pagat.com/fishing/scopa.html)

[The expansion roadmap](fishing-expansion-roadmap.md) retains the research baseline and larger next projects: multi-card captures for Hungarian Kaszinó, multiple packs and contextual values for Mulle, mutable piles and distinct jokers for Zwicker, and table-only/captured-pile actions for African Casino. They are not silently enabled by this release.

# Declaration, regional, and historical profile expansion

This document records the selected published rules, the reusable mechanics, and the boundaries of this engine change. The presets deliberately identify a particular account when sources describe different local games. A named complete profile is playable; an unresolved historical game remains a preview rather than inheriting unrelated Cassino rules.

## Sources and selected profiles

| Profile | Selected source and implemented tradition |
| --- | --- |
| Dominican Cassino | [Pagat, David Lockward’s Dominican account](https://www.pagat.com/fishing/royal_casino.html). Two-player preset, anticlockwise play, numerical courts and dual aces, compulsory loose direct matches, optional additional sums, backed builds without raising one’s own build, cancelling sweeps, and the specific restrictions at 18, 19 and 20 points. |
| Haitian Kazino | [Lakou Jwèt’s published two-player solo rules](https://lakoujwet.com/en/jeux/kazino). Six four-card deals; optional capturing but maximal captures when taking; locked equal-rank tripe builds; bands of captured-card points; target 160; separately switchable four-kings and four-aces bonuses. The incomplete four-player Pagat summary is not combined with this account. |
| Diamond Cassino | David Parlett, [The Penguin Book of Card Games](https://rexresearch1.com/CardGamesLibrary/PenguinBookCardGames.pdf), Diamond Cassino passage around PDF page 555. A–10 deck, three-card hands, ordinary Cassino building and compulsory capture with a playable selected card, diamond majority and seven, complete fours of aces/sixes/sevens, sweeps, target 11. |
| Twenty-one Point Cassino | [CatsAtCards, Cassino](https://www.catsatcards.com/Games/Cassino.html), announced count-out and ordered scoring. First valid claim wins even if another side has more points; an incorrect claim loses the two-player game. End-of-deal categories are counted in the published order. |
| Tablanette | [CatsAtCards, Tablanette](https://www.catsatcards.com/Games/Tablanette.html). Six-card hands, opening jacks returned below stock, J clears, Q=13/K=14, ace 1 or 11, additive captures, captured-value sweep bonus, Tablić card scoring, first correct announcement of 251. |
| Eléwénjewé | [Pagat, professional normal and Yorùbá rules](https://www.pagat.com/fishing/elewenjewe.html). Separate normal and Yorùbá presets; fixed diamond K/Q/J/9 table; four-card batches; three deals; one point per captured card; residue to the final player, regardless of whether their last action captured. Esun protected piles are a separate option. The amateur Joker game is not selected. |
| Spathi | [VITOWEB, Spathi](https://vitoweb.al/rregullat/spathi). Two players; multiple additive groups; a chosen card must capture when it can; most cards two, tied 26–26 one each, most clubs one, C2 and D10 one each; target 21. Other contemporary four-player accounts differ and are not mixed into this preset. |
| Chkobba | [Pagat, Chkobba](https://www.pagat.com/fishing/scopa.html#chkobba). Initial drawn card may be kept or placed on the table; three equal floor ranks cause a whole-deal restart; J=9/Q=8/K=10; direct-match priority; Barmīla compares sevens, then sixes; target 21. |
| Cirulla and Cirullone | [Pagat, Cirulla](https://www.pagat.com/fishing/cirulla.html). Cirulla uses three-card declarations and a persistently declared seven-of-hearts value, complement-to-fifteen captures, ace clears, diamond sequences, and immediate victory for all diamonds. Cirullone is separately named for the nine-card partnership version and target 101; each declared group must be played before the next group. |
| Chorizo and Báciga | [Pagat, Flores account](https://www.pagat.com/fishing/chorizo.html). Additive declarations; Báciga changes the low-hand award to two for nine or less; total-fifteen captures; C2 worth four; numeral prime; partial plurality ties score each tied side. Escoba en mano is an independent optional bank of a three-card fifteen. Alternative Capagorry and wild-diamond rules are not silently combined. |
| Žandari | [Pagat, Žandari](https://www.pagat.com/fishing/zandari.html). Opening jacks are given to the cutter with replacements to the floor; four-card hands; one matching/additive group; captures compulsory for the chosen card; jacks clear; club scoring. The preset chooses the source’s agreed target of 21. |
| Bella Donna | [Pagat, Malta](https://www.pagat.com/national/malta.html). Three-card hands; red card values; fixxa and stoppa awards count all cards in the event, including the capturing card. The source provides no match target, so the preset explicitly says “one deal.” The independently described four-card Ħalliel stealing game is a separate profile. |
| Snitch’ems | [Pagat’s explicitly stated reconstruction](https://www.pagat.com/fishing/snitchems.html). Pairs or totals of eight/ten, optional extra matching eights/tens, compulsory capture from any hand card, and one-deal card majority. A second capture option requires a matching table eight/ten for a total, preserving the documented alternative interpretation without presenting it as settled history. |
| California Cassino | [CatsAtCards, Cassino variants](https://www.catsatcards.com/Games/Cassino.html). Any number of matching face cards may be taken; no sweep points; each player deals twice. `dealsPerPlayer` follows the configured player count. |
| Callabra | Parlett, [The Penguin Book of Card Games](https://rexresearch1.com/CardGamesLibrary/PenguinBookCardGames.pdf), Callabra passage around PDF page 573. Two or three players, three cards each, five on the table, numerical courts and no further stock; the chosen card captures if able. First strict card majority or an exhausted hand/table ends the deal. Unused pack cards are retained separately and never enter play. |
| Papillon | Philippe Lalanne, [Salon des Jeux](https://www.salondesjeux.fr/papillon.htm), account based on the 1725 Académie des Jeux. Three-player preset; four-player rule configuration supported. Compulsory whole-hand spread, hannetons, ace payments, sweep/petit-papillon payments, pool and final-papillon precedence are implemented as counter transfers. A session is one dealer circuit, extended until a remaining pool has been won. |
| Tuxedo | [Pagat, Royal Casino variations](https://www.pagat.com/fishing/royal_casino.html), forty-card Rook version. Rook colours map to ordinary suits; orange uses hearts plus diamonds; captured fives, card majority and two sweep sizes score. The small final stock remainder goes to the table. Orange claims are serialized into a visible claim/pass window, with the capturer offered first and opponents able to claim a passed bonus. |
| Two-player Seep | [Pagat, Seep](https://www.pagat.com/fishing/seep.html), two-player 100-point game. Opening bid and houses remain unchanged; each first twelve-card hand is followed by a second twelve-card hand. |
| Thirty-point Seep | [Pagat, Seep](https://www.pagat.com/fishing/seep.html), thirty-point partnership variant. Special 26 card points plus four for majority, forbidden opening point cards, card-value sweeps and Satthi are implemented. A thirty-point cumulative lead wins; the hundred-point game’s fewer-than-nine automatic loss does not apply. |

## Exact choices and interpretation

### Captures, builds and endgames

Dominican direct-match obligation includes every matching loose card but does not force optional additive groups. Restricted endgame points are applied to the score brought into the deal. At 18 only card majority can end the game, at 19 only D10, and at 20 only spade majority. The first mathematically secured qualifying event is recorded so a later higher total cannot replace that winner. Sweep cancellation is evaluated before restricted sweep points are removed.

Haitian equal-rank tripe differs from a normal summed build: two sevens remain a seven build and cannot be announced as fourteen. A locked tripe can receive further sevens, but not an unrelated 2+5 group. Ordinary mare builds and an opponent’s permitted increase still use retained capture cards.

Esun piles are immutable and must be captured whole and alone. The source example 2+3+5 can be taken with either five or ten under normal rules. Under Yorùbá rules repeated capture ranks are forbidden, so only the permitted distinct-rank partition remains. Rank-only face Esun piles are supported. The owner must retain a distinct capturing card for every independent protected pile; public-world sampling preserves that knowledge.

Announced victory counts only secured majority points, not a temporary lead that remaining cards could overturn. The same claim implementation serves Hungarian Kirchner scoring to eleven. It does not require a unique lead: a valid first caller wins. In two-player games with the losing-false-claim option, the other player wins without spending a hand card.

Tuxedo checks the capture and sweep score before offering an orange window, preserving the first achieved target. An explicit false orange action applies the source’s ten-point penalty without spending a hand card; the legal move menu and AI do not recommend knowingly false calls.

Ordered Cassino scoring checks cards, spades, D10, S2, AS, AC, AH, AD and sweeps in sequence. This prevents a later category from undoing an earlier crossing of the target. Tablanette summed sweeps use a legal capture partition when aces have alternative values; an ace taken with four by five is worth one in that capture, not eleven.

### Declarations and public information

Declarations are optional, explicit actions. Cirulla, Chorizo and Báciga permit them before the first card of the dealt hand; later declarations are rejected. Cirullone permits successive groups, with the active group enforced until all its cards have been played. Every revealed card remains public until it leaves the hand.

Cirulla H7 receives a declared capture value only through a valid qualifying declaration. Its printed identity remains intact for card conservation and scoring. Opening-floor H7 wildness is used only to determine a valid initial fifteen bonus. Low diamond sequences cap at six; the K-Q-J high sequence awards five; all diamonds end the match immediately.

Chorizo declarations are cumulative: club A-2-3 scores flush three, run three and low-hand two. Three threes score triplet twenty plus total-nine three. Báciga changes the low bonus, not the other declarations. Banking a hand of fifteen captures those three cards and skips the player’s turn without incorrectly making them the last table capturer.

Illegal declarations are prevented, like other invalid card moves. Physical penalties for misdealing, forgetting an announcement, or intentionally misstating a declaration are outside the engine’s legal-action model except where a specific incorrect-victory-claim option is provided.

### Papillon counters and session boundary

The selected primary account provides enough detail to implement payments instead of approximating Papillon as a card-count game. Each player starts by contributing twenty counters to the pool. A required spread pays one per hand card to the pool and exposes any ace payments. Hanneton, ace, sauterelle, petit-papillon and final-papillon payments are cumulative when the source allows them. Final-papillon precedence is dealer first, then reverse order of play. Remaining table cards go to that winner or, if none, to the last spreader. The latter also receives the source’s consolation transfer. Tied most-card payments carry to the next deal.

The source lets the players agree a session length. The preset chooses one complete dealer circuit and continues if that leaves a pool outstanding. Counters are abstract scores and may go negative; no money is exchanged. This boundary and the selected Salon account are stated in the catalog rather than silently importing conflicting details from later summaries.

### Skwitz remains an honest historical preview

The [1858 Vanderheid primary book](https://sammlungen.ub.uni-frankfurt.de/sdd/download/pdf/15098765), printed pages 13–26, confirms matching and additive captures, rank-only court matching, spade matadors J/10/2, sweeps and last-capture scoring. These confirmed card points are available through `scoreProfile: 'skwitz'` in Custom rules, and the preview configures its confirmed capture mechanics.

Two matters are not unambiguously determined by the primary text: who receives table residue, and whether points carry after a full deal with no Out claim. The paragraph sometimes translated as giving residue to the dealer instead describes the final draw from stock. A second independent reading of the source reached the same distinction. The consecutive-win counter-pool game therefore remains blocked with those precise gaps. Clearing the blocker to play an explicitly Custom configuration does not turn that configuration into a verified historical Skwitz preset.

## Integration contract

`PROFILE_RULE_OPTIONS` describes independent switches and selects with their setup-tab identities. `PROFILE_SOURCES` maps preset identifiers to their chosen public source. Every rule conflict includes all participating field keys so controls and their tabs can display the same warning. The special capture field is `profileCapture`, distinct from the central-pile/sequence family’s `capturePattern`.

`profileActions(state, cardId?)` returns fully legal labeled actions. Kinds are `handDeclare`, `openingChoice`, `orangeClaim`, `orangePass`, `spreadHand` and `papillonTriple`; ordinary announced victory continues to use `claim`. `profileStatus(state, viewer)` explains mandatory choices and whether card/table selection is meaningful. Hand-declaration actions carry `cardIds` and must not require the UI to select the whole hand before offering the button.

Public positions include declared exposed cards and the public counter/claim metadata; they omit the private opening shuffle seed. Hidden-world sampling fixes exposed cards in their owners’ hands and preserves special build capture-card constraints. JSON save/restore and undo require no nonserializable state. The deterministic Chkobba restart seed is stored only in the authoritative state.

Status messages do not reveal whether another player’s hidden hand qualifies for a declaration or has no Papillon capture. Hints include mandatory opening, orange and spread actions. Esun move generation enumerates actual capture-group unions rather than every subset of a crowded table, with an interruption bound retained for search.

CPU move generation recognizes declarations, claims, special openings, spreads and orange windows. The ordinary first-correct-claim and declared-score bonuses are not left to random chance. Analytical search uses the same legal-action validation and public exposure information.

## Verification

`tests/profile-families.test.cjs` supplies concrete source examples, forbidden alternatives, scoring boundaries, exact endgame decisions, public-information checks, save/restore/undo replay, and conflict keys. Every complete profile runs four deterministic full-deal simulations and a real multi-deal match to its declared stopping rule. Match fixtures check card conservation after every action, save/replay determinism and legal AI output. Specific tests cover the Chorizo partial-tie rule, all Haitian card-band boundaries, fixed Eléwénjewé opening, protected-pile alternatives, Cirulla declaration wildness and complete-suit win, orange pass/resume, Papillon pool precedence, and both Seep variants.

The existing gameplay, Seep, scoring and capture-extension suites are retained as regression coverage. Tests exercise rules rather than merely comparing preset objects. The Skwitz test requires the exact historical blockers to remain present while independently verifying the confirmed custom scoring.

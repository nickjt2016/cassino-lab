# Preset options by eligible player count

The searchable selector is backed by `src/preset-options.js`. It exposes one
alphabetical list; player-count checkboxes filter that list with **OR** semantics.
Search terms and the player filter combine with **AND** semantics. Filtering
never changes rules or chooses a player count. Selecting an entry applies its
rules and starts at the **minimum count printed on that entry**.

The initial catalog contains **148 entries derived from the existing 84 engine
presets**. It preserves all 84 base IDs, their original configurations when
restored at their original player count, and their playable/preview status.
Skwitz remains unavailable. The illustrative Cassino and Zwicker counts used
during UI design are not treated as rules evidence.

## Identity and grouping

Each entry has `id`, `baseId`, `name`, `label`, `players`, `status`, `partial`,
`note`, `overrides`, `sources`, `evidence`, and `teamMode`. The base ID belongs to
the entry containing the original configuration. Additional entries use IDs
such as `african@2`, `krypkasino@6`, or `krypkasino@6-pairs`. Source qualifiers
in existing names are retained. Additional partnership alternatives have a
plain-language name qualifier.

Player counts are grouped only when all other normalized configured rules are
identical. Comparison also includes the effective number of deals in a fixed
match. Explicit semantic boundaries cover rules that the engine selects from
the player count internally, such as three-player Pâsur club scoring and the
two-player South African second-batch rule.

Consequences of an unchanged allocation policy do not require extra entries.
Ordinary Cassino can retain four-card batches for two, three, or four players;
the number of batches follows from the stock. Likewise, Tuxedo keeps one
unchanged equal-deal/remainder policy for two through six. Cau Robat shares its
full-stock/four-table-card configuration across counts where that same policy
applies. Five players requires a different five-card table and a separate
entry. Count gaps are explicit: `(2, 4)` and `(2–4, 6)` do not imply eligibility
for missing counts.

Two-player legacy direction settings are retained. The new three-player Scopa
and Tablić entries apply the sources' anticlockwise direction; this visible
setting difference keeps them separate from their old two-player entries.

## Source decisions for expanded families

These are eligibility decisions for the implemented, named profile. They do
not assert that every historical version of a game shares the same rules.

| Profile or family | Eligible entries and material differences | Evidence |
| --- | --- | --- |
| Classic Cassino; Wippen, Spade, sweep, 50-point, trailing, build-sum and Connecticut/New York variations | Individual play with 2–4. Existing Partnership Cassino retains 4 partners. Unqualified variations inherit the basic count range; no generic 5/6-player expansion is inferred. | [Pagat: Casino](https://www.pagat.com/fishing/casino.html), players/deal/variations |
| Diamond Cassino | 2–4, three-card hands and four table cards. | [Parlett: Penguin Book of Card Games](https://rexresearch1.com/CardGamesLibrary/PenguinBookCardGames.pdf), PDF p. 555 |
| Draw, Royal, Royal Spade | Retain the two-player scope given by Parlett; the app's Royal profile remains its explicitly labelled house-rule implementation. | [Parlett](https://rexresearch1.com/CardGamesLibrary/PenguinBookCardGames.pdf), PDF pp. 555–556 |
| Dominican Cassino | 2–3 individuals; separate 4-player partnerships. | [Pagat: Royal Casino](https://www.pagat.com/fishing/royal_casino.html), Dominican account |
| Diloti | 2, or 4 in partnerships. New multiplayer play is anticlockwise. | [Pagat: Diloti](https://www.pagat.com/fishing/diloti.html), partnership rules |
| African Casino (Swazi) | Separate 2, 3 and 4. Two players have two twelve-card batches and early restrictions; three receive the remaining stock; four play partnerships. Existing four-deal match convention is retained. | [Pagat: African Casino](https://www.pagat.com/fishing/african_casino.html), Swazi account |
| Casino (South African) | Separate 2, 3 and 4. Three players receive thirteen cards plus a one-card table. Two players' second batch changes drifting rights. Existing two-deal match convention is retained. | [Pagat: African Casino](https://www.pagat.com/fishing/african_casino.html), South African account |
| Swedish Kasino and Överspader | 2–4 individuals, unchanged hand/table rules. | [Pagat: Nordic Casino](https://www.pagat.com/fishing/nordic_casino.html) |
| Mulle (Ola Sassersson) | 2–6 using the source's unrestricted player-count policy, five-card batches and uneven final deal. | [Sassersson: Mulle](https://vingel8.neocities.org/mulle), [Pagat](https://www.pagat.com/fishing/nordic_casino.html) |
| Mulle (Dan Glimne) | 2, or 4 partners. Its four-card/eight-table-card setup remains separate from Sassersson's version. | [Pagat: Nordic Casino](https://www.pagat.com/fishing/nordic_casino.html), Glimne account |
| Krypkasino | Separate 2, 3, 4, 5 and 6-player initial deals. Additional 4-player pairs, 6-player pairs, and 6-player triples. | [Pagat: Krypkasino](https://www.pagat.com/fishing/krypkasino.html), players/deal table |
| Tablić | Separate 2 and 3-player direction settings; 4 partners. The shorter equal final batch for three follows from the existing replenishment policy. | [Pagat: Tablić](https://www.pagat.com/fishing/tablic.html) |
| Tabinet | 2–3 individuals; 4 partners. The existing implementation's omitted optional opening rejection remains omitted. | [Stancu: Tabinet](https://games.stancu.me/tabinet/) |
| Scopa and Scopa (21 points) | Separate 2, 3, 4 partners, and 6 in two teams of three. Scopa's named scoring/capture variations inherit these arrangements; those already anticlockwise can group 2–3. | [Pagat: Scopa](https://www.pagat.com/fishing/scopa.html), players and named variations |
| Chkobba | 2 or 4 partners. Its source is narrower than general Scopa. | [Pagat: Chkobba](https://www.pagat.com/fishing/scopa.html#chkobba) |
| Cirulla | 2–3 individuals; 4 partners. Cirullone remains its separate nine-card, four-player profile. | [Pagat: Cirulla](https://www.pagat.com/fishing/cirulla.html) |
| Escoba, Chorizo and Báciga | 2–4 individuals, plus separately named 4-player partnerships. | [Pagat: Escoba](https://www.pagat.com/fishing/escoba.html), [Chorizo/Báciga](https://www.pagat.com/fishing/chorizo.html) |
| Basra | 2 or 4 partners. | [Pagat: Basra](https://www.pagat.com/fishing/basra.html) |
| Žandari | 2–3 individuals; 4 partners; 6 in two teams of three. | [Pagat: Žandari](https://www.pagat.com/fishing/zandari.html) |
| Pâsur | Separate 2, 3 and 4 partners. Three-player tied-club scoring differs. Four individual players are described in the source, but are not supported by the engine's verified scoring gate. | [Pagat: Pâsur](https://www.pagat.com/fishing/pasur.html) |
| Ronda | 2–3 individuals; 4 partners. | [Pagat: Ronda](https://www.pagat.com/fishing/ronda.html) |
| Cuarenta | 2 or 4 partners. | [Pagat: Cuarenta](https://www.pagat.com/fishing/cuarenta.html) |
| Porrazo | 2–5 individuals, plus 4 partners. Larger historical counts are not added. | [Pagat: Porrazo](https://www.pagat.com/fishing/porrazo.html), practical count range |
| Bella Donna (Maltese) | 2 or 4 partners, retaining the app's one-deal convention. | [Pagat: Malta](https://www.pagat.com/national/malta.html) |
| Snitch'ems (Pagat reconstruction) | Shared 2/4-player four-card table; separate 3-player seven-card table. The extra counts are the reconstruction author's explicit extensions. | [Pagat: Snitch'ems](https://www.pagat.com/fishing/snitchems.html) |
| Casita Robada | 2–4, retaining the named Argentine deck and dealing variant. | [Pagat: Stealing Bundles](https://www.pagat.com/fishing/bundle.html) |
| Shlla'at | 3–5, the source's stated preferred range. Its open-ended theoretical count statement is not used to add further counts. | [Pagat: Shlla'at](https://www.pagat.com/fishing/shllaat.html) |
| Cau Robat | 2–4 and 6 share a four-card table and full-stock deal. Five uses a five-card table. The source explicitly allows any number, with 3–5 usual. | [Pagat: Cau](https://www.pagat.com/fishing/cau.html) |
| Pişti | 2–4 individuals, plus 4 partners. | [Pagat: Pişti](https://www.pagat.com/fishing/pishti.html), variations |
| Mitaines | Separate 2 with six-card hands, 3 with eight-card hands, and 4 partners with six-card hands. | [Pagat: Mitaines](https://www.pagat.com/fishing/mitaines.html), deal |
| Ghârat | 2–4 individuals, plus 4 partners. | [Pagat: Ghârat](https://www.pagat.com/fishing/gharat.html) |
| Chinese Ten and Red Frog Black Frog | Separate 2/3/4-player hands of 12/8/6. Chinese Ten's scoring also varies by count. | [Pagat: Chinese Ten](https://www.pagat.com/fishing/chinten.html) |
| Main Merah | 2 uses 10-card hands and 12 table cards; 3 uses 7-card hands and 10 table cards. | [Pagat: Chinese Ten](https://www.pagat.com/fishing/chinten.html), Main Merah section |
| California Cassino | Separate 2, 3, 4 and 6-player entries. Each player deals twice, yielding effective match lengths of 4/6/8/12 deals. | [Cats at Cards: Cassino](https://www.catsatcards.com/Games/Cassino.html), California section |
| Callabra | 2–3 with the same short deal; the majority threshold follows from cards in play. | [Parlett](https://rexresearch1.com/CardGamesLibrary/PenguinBookCardGames.pdf), PDF p. 573 |
| Papillon (Salon des Jeux) | 3 uses seven table cards; 4 uses four. The selected one-circuit convention means three or four deals respectively. | [Salon des Jeux: Papillon](https://salondesjeux.fr/papillon.htm), sections 1–3 and 15 |
| Tuxedo | 2–6 with one shared equal-deal/remainder-to-table policy. | [Pagat: Royal Casino](https://www.pagat.com/fishing/royal_casino.html), Tuxedo section |

The existing Seep, two-player Seep and 30-point partnership Seep IDs remain
independent; their different opening and play protocols are not collapsed.
The existing two-player professional Eléwénjewé accounts are not broadened into
the amateur multiplayer game. The Dithmarschen Zwicker entry remains four
players: the source's other count arrangements belong to different versions
or require a separately specified adaptation of its 4/4/5 deal.

## Conservative retained scope

Ten profiles retain their existing count without asserting additional
eligibility. Their `evidence` field is `retained`; this records the scope of this
catalog update, not an unavailable game:

| Existing IDs | Retained scope |
| --- | --- |
| `haitian`, `spathi` | Explicitly named two-player source accounts. |
| `hungarian`, `twentyOne`, `pluck`, `tablanette` | Existing two-player claim/game protocols. Wider player support is not inferred from the general Cassino family. |
| `bellaDonnaHalliel` | Existing two-player Cats at Cards account; not merged with the distinct Maltese Bella Donna profile. |
| `suipi` | Existing two-player house-rule profile, including its stated limitations. |
| `fivePlayer` | Existing five-player **unequal-final-deal house profile**. It is not relabelled as the distinct published reduced-deck five-player game. |
| `skwitz` | Existing two-player preview, still blocked by its unresolved historical rules. |

## API and preservation behavior

```js
const P = require('./src/preset-options.js');
const entries = P.catalog(E);                         // memoized per engine
const shown = P.filter(E, {query: 'cassino', players: [2, 6]});
const rules = P.rulesFor(E, 'tuxedo');                 // always starts at 2
const six = P.rulesFor(E, 'tuxedo', {playerCount: 6}); // explicitly valid count
const old = P.findEntry(E, 'african', 2);              // finds african@2
```

An omitted filter includes all counts; an empty checkbox array returns no
entries. Searches ignore accents and letter case. Entry objects and catalog
arrays are frozen; rules are returned fresh. Unknown entry IDs and explicit
ineligible player counts throw `RangeError`, preventing the engine's generic
fallback-to-Classic behavior from silently changing a selection.

Count-aware `findEntry` resolves old **base IDs** to an eligible variant.
Explicit variant IDs never switch to another ruleset. This helper should not
be used to rewrite the rules of a saved custom game; saved rules remain the
authority. The engine's legacy preset IDs and saves are not migrated by this
module.

`tests/preset-options.test.cjs` validates every advertised playable count,
checks unchanged original configurations, exercises count-specific rules and
legacy lookups, and verifies grouping, alphabetical filtering, minimum
defaults, memoization, immutability and the browser UMD export.

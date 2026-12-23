# Opening sequences and hand replenishment

The opening and later hand refills are separate rules. `openingSequence: null`
and `replenishment: null` preserve existing named protocols and old saves. The
editor obtains an editable decomposition from `getOpeningSequence()` where
that decomposition preserves the established behavior. Editing an opening
stores explicit steps. Editing only replenishment first preserves the current
opening as explicit steps when it can be decomposed faithfully.

## Opening steps

| Step | Options and behavior |
| --- | --- |
| Deal cards | Recipients, allocation, quantities, cumulative allotment, indivisible remainder, table visibility, source cards, and card requirements. |
| Bid | Minimum, maximum, and whether the opening player must hold a card of the bid value. |
| Reveal cards | All concealed table cards, the literal top card, a number of concealed cards, or through the first non-jack. It does not deal new cards. |
| Play an opening turn | Exactly one turn, using normal rules or constrained by the preceding bid. Later opening steps then continue. |
| Begin normal play | Always last. After an opening turn, play resumes with the following player. |

The editor permits only one opening turn. This supports the Seep opening
exception without adding a repeated play/deal loop to the setup sequence.
Later batches belong to hand replenishment.

## Deal allocation

Recipients can be all players, the opening player, everyone except the opening
player, dealer, cutter, bidder, chosen seats, or no players for a table-only
deal. Role-based recipients follow the dealer and turn direction; chosen seats
refer to the actual seat numbers.

| Allocation | Meaning |
| --- | --- |
| Fixed amounts | Deal a fixed quantity per selected player and a fixed table quantity. Leave unused stock available for later steps or replenishment. |
| Fix table, split the rest | Reserve the table quantity, then divide the stock among the selected players. |
| Fix hands, rest to table | Deal the player quantities, then put the remaining stock on the table. |
| Split remaining stock | Divide all available stock among the selected players. |

Equal divisions support keeping indivisible cards in stock, adding them to the
table, or handing out one extra in dealing order. Fixed quantities do not
silently allocate unused stock.

For a later fixed hand deal, **Deal this many more** is additional. **Complete
this total allotment** counts every opening card credited to that player,
including a card already played during the single opening turn. Ordinary
captures are never credited as dealt hand cards. A transferred correction can
explicitly count toward the recipient's allotment.

The sequence calculator starts with the current deck and tracks its state at
each step. Actual card-dependent corrections can make later quantities
provisional. Execution recalculates against the actual remaining stock and
rejects impossible deals instead of losing or duplicating cards.

## Visibility and requirements

New table cards can be all face up, all face down, have only the top card face
up, or expose a selected quantity. The last card dealt is the top card. Repeated
top-card reveals do not reveal additional lower cards. Spread-table games must
reveal their table before play; supported central-pile games can keep lower
cards concealed, and capturing a whole pile includes its concealed cards.

A deal may take the next shuffled cards or a specified list of identities.
For example `K♦, Q♦, J♦, 9♦` selects the fixed diamond opening. An `@2` suffix
selects the second physical copy. Specified cards must still be in stock at
execution time; earlier random deals can make a later specified selection
conditional.

Requirements target new table cards, each selected hand, or the whole table.
They exclude selected cards, require at least one, or limit how many can be
present. Card selectors include common groups and explicit ranks/identities.
Several requirements can apply to one deal.

Corrections can return and replace cards, give them to a player and replace
them, set them aside without replacement, or restart the opening. Replacements
can return to the bottom or be buried in the remaining stock. A failed
replacement can be replaced again or trigger a complete restart. The latter
preserves Pâsur's second-jack procedure. Requirements can be checked before or
after exposing the dealt cards, preserving the corresponding public knowledge.

Whole-opening restarts and whole-table corrections must precede the opening
turn. The validator rejects those operations after a player has already acted.

## Replenishment during normal play

| Trigger | Quantity |
| --- | --- |
| All hands empty | Deal a new quantity to every player. |
| After each player's turn | Fill the acting player's hand to the configured size while stock remains. |
| Never | Leave undealt stock out of subsequent play. |

Empty-hand batches may end in smaller equal hands, unequal hands, full batches
only, or equal hands with the remainder on the table. Zwicker and Krypkasino
retain their named schedules. A hand with **Never** replenishment is treated
as the final played hand even when unused cards remain in stock.

Games whose turn procedures also manage purchases, declarations, eliminations
or stock-card actions retain their existing named replenishment protocol. The
editor explains that protocol; it does not present an ordinary refill as an
equivalent replacement.

## Compatibility and failure handling

Untouched named presets and existing saves continue through their established
engine paths. The decomposed editor covers ordinary openings, Seep, Basra,
Pâsur, Žandari, openings without table jacks, and fixed-diamond openings.
Procedures that need further step types remain named and described. For
example, Pişti also discloses the bottom stock card and has a specific pile
order, so a simple hidden-table deal/reveal sequence is not substituted for it.

The number of opening Deal steps does not advance the normal-play batch
counter. This preserves the first-batch restrictions in the African variants.
Opening execution state, credits and random state survive serialization, but
private information is excluded from public CPU views. Revealed cards and
concealed set-aside cards are handled separately during public sampling.

An impossible conditional opening leaves the previous game and settings
intact and displays the engine's reason. The same applies when starting a new
hand. Interactive opening actions roll back atomically when a later step
fails, including random state and allotment credits.

## Sentence rules in Edit Deal

For an editable Deal step, choose **Rules → +**, select the affected seats
and/or common table, and choose **Define rule**. The targets are evaluated
separately. A hand-only rule skips the common table. The first checklist
combines the selected areas before counting physical cards. Face-down personal
table cards remain distinct while evaluating the opening and join the player's
private hand for ordinary play, as in the existing deal editor.

A deal may have eight sentence rules. They are stored as `step.sentences`
alongside the preset's existing requirements. Rules run in display order,
after the dealt cards have their opening visibility and before the final
check for conflicts with preset requirements. AND binds more tightly than OR.
The first true branch runs. Consequences in that branch run from left to
right, using the updated cards. A correction in one rule can affect the next.

* Each selected card counts once. Between includes the endpoints. A total
  matches if an assignment of one eligible value per card reaches the target.
* A same-rank, same-suit or same-value count checks whole matching groups.
  At most caps every group. Rank runs skip missing ranks, and a physical
  card may fill at most one position in a run.
* Keeping a minimum preserves the first matching cards in deal order, per
  group where relevant. Any keeps one. At least, exactly and between use the
  stated count or lower endpoint. When there is no unambiguous minimum the
  editor asks for a different selector.
* Return destinations are inside the remaining deck, the bottom, or a shuffle
  with the remaining deck. A replacement cannot consume a card assigned to
  a later step. Rejected replacements can retry or restart the opening.
* Dealer, cutter and opener follow the game's dealing direction. A named
  seat remains fixed. An opening restart resets card ownership and credits.

To change an existing rule, tap its number, adjust the targets if needed,
then choose Define rule. Save commits the sentence to the current game setup.
Closing the editor discards unsaved edits. The older Card requirements section
continues to edit the original preset requirements separately.

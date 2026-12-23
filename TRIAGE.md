# Keep, merge or cut

Every system and mode that was in the game on 21 December 2026, judged against `DESIGN.md`. The state of the game before any of this is commit `6830423` on the branch `lively-ports`. Anything cut can be read or restored from there.

Status is one of: **done**, **partly** (with what is left), **waiting**. Everything below was carried out on the branch `one-game`.

## Modes on the title screen

| Mode | Decision | Why | Status |
|---|---|---|---|
| Twelve ports | Keep. This is the game | | done. It is the only way to start |
| Original story (Kit's fare, the whale, the mirrors, the goat) | Cut as a mode | A separate short game with its own goods and rules | done. The whale off Mannar and the camp and cave ground stay as scenery |
| Merchant voyage | Cut | An older version of the same trade loop | done. Its price rules, its racing marks on the way in and the flag that told the two games apart are gone from the code |
| Private trade | Merge | Examining and selling single pieces already works inside the campaign. It needs no separate entry or save | done |
| Explore, Old Goa, Diving, roof, beach and kite outings | Cut as title entries | The places stay where the campaign reaches them | done |
| Sailing (charter practice) | Cut | See flag charters below | done |
| Expeditions | Cut | See below | done |
| Bandit road practice | Cut as a title entry | Fighting stays, with a cause | done |
| Replay panel (`?lab`) | Cut | It replayed the modes that were removed. `?port=` previews stay | done |

## Ways to earn pay

| # | System | Decision | What it becomes | Status |
|---|---|---|---|---|
| 1 | Market cargo: buy and sell lots | Keep | Deals with the port's named merchant | done |
| 2 | Fixed price ("Fix at") | Keep | A deal: an advance sale to a named buyer | done |
| 3 | Paid freight | Keep | A deal: carry for a fee | done |
| 4 | Sample premium ("Show X a sample") | Merge | A term on a sale to that dealer | done |
| 5 | Quay clerk's two jobs | Cut | A merchant does not tally cargo for 6 silver | done |
| 6 | Quay cargo and the sealed lot | Merge | The port merchant's own cargo, plain or sealed for a named buyer. The clerk goes | done |
| 7 | Night boat letter and passenger (Madras) | Merge | A deal with Thomas and Kaveri | done. Thomas is still called a warehouse clerk |
| 8 | Captains' offers | Keep | Deals in the ledger | done |
| 9 | Private exchange and pledges | Keep | Deals in the ledger | done |
| 10 | Sale of a great piece through an agent | Keep | A deal in the ledger | done |
| 11 | Household work puzzles and timed deliveries | Cut | Piecework and a 55-second parcel run. Houses, residents and their notes stay | done |
| 12 | Bench work and receipt errands | Cut | The same in the newer ports. Buying a lot from a maker stays, and only a person whose trade is one of the port's goods sells one | done |
| 13 | Bundle errand | Cut | News and price tips from named people stay | done |
| 14 | Flag charters and drifting casks | Cut | A race course at sea. The ship, stores, trim, gusts, squalls and shipwright stay | done |
| 15 | Inn panniers | Cut | | done |
| 16 | Work at outposts ("keepers") | Cut | | done |
| 17 | Expeditions: commissions, assignments, requests | Cut | Three ports only, built on mini-games | done |
| 18 | Cabinet curios from the original story | Cut with the story | | done |
| 19 | House book in the older ports: a collection of fourteen households to visit, with headings from the cut mini-games | Cut | The older ports' households moved into the shared people table. One house page serves all twelve ports | done |
| 20 | "A longer line" given by a host after visits | Merge | The coir climbing line is bought with the rest of the outfit | done |
| 21 | "Work a watch" at the landmark for a pilot and stores | Merge | The landmark is where the port's officer sits. His page says who he is and what duty he takes, and sells a pilot and full stores for a fee | done |
| 22 | "Sea chart" and "House book" menu entries | Merge | Both opened the same page. It is one entry, "Port map", on M | done |
| 23 | Every named resident for hire as crew, in a berth drawn at random | Merge | A person's trade decides. A river pilot signs on as pilot and a boat builder as carpenter. Merchants, dealers and people with a trade ashore are not for hire. The crew book lists one seaman for each berth, not every figure in the street | done |
| 24 | All 117 named people holding a stock of rare goods and wanting another, drawn at random (a rice grower "wants ambergris by day 6") | Merge | Only the 46 whose trade is dealing keep a stock and a want. The other 71 talk, and sell a piece only if they hold one. A save from before is put right when it loads | done. The dialogue service's replies to them were not read. See DESIGN.md, Still to decide, 10 |
| 25 | Sound for the ending, the pearl dive, the caves and the trial, and 417 lines of styles for screens that were cut | Cut | | done |
| 26 | Flat drawings of each trial on the Examine page (balance, bowl, bodkin, pin, light) | Merge | The page shows the piece as a solid model that is turned by dragging, and each trial is played on the model and leaves its mark there. The flat drawing of the piece stays for the small pictures in lists | done |
| 27 | On Helm's Examine page: a row of trial buttons under the piece, a separate list of findings, a label of what had been done to the piece, a footnote on what cannot be undone, and a quotation always shown | Merge | One list. Each trial is a button that names what it shows and what it costs, and becomes its finding when made. A verdict line says what the findings come to, with this counter's price beside it. A trial that could tell nothing new is not offered. The quotation is in a fold. Windrose keeps the older page | done |

## Standing

| System | Decision | What it becomes | Status |
|---|---|---|---|
| "Your name in port": seals for eleven kinds of help | Cut | Standing comes from dealings: a sale, duty paid, freight delivered, an order kept for a captain, a cargo landed ahead of a rival | done |
| Letter of introduction earned from three seals | Merge | A merchant who trusts the player writes to a named correspondent in another port. It is a deal in the ledger | done |
| Suggested next job ("leads") | Cut | The ledger shows what is agreed. People say what is wanted | done |
| Landmark search for a seal | Cut | Landmarks and the lookout view stay | done |

## Action

| System | Decision | The cause it gets | Status |
|---|---|---|---|
| Sailing, squalls, capsizing, star sight | Keep | Weather and navigation | done |
| Surf at Madras, the bar at Aceh | Keep | Landfall | done |
| Sea fights, patrols, rescues | Keep | Pirates and patrols | done |
| The harbour watch | Keep | It comes for a merchant whose cargo was seen landing without paying duty. Caught, they are fined or lose a lot | done |
| Small boats | Keep | A moored boat belongs to someone. The prompt says "Steal", it costs standing with the owner's port, and the harbour guard boat gives chase | done |
| Staff fighting | Keep | Robbery on an inland road, for goods bought from a maker in the country | done, in the seven ports where someone inland sells a lot |
| Climbing, rooftops, jumps, falls, dives, swimming | Keep as movement | No pay, no seal, never required | done |
| Kite chase, pot throw, pillar run, tower-swing pearl | Cut | Stunts for rewards | done |
| Silver for smashing jars, pearls for shells | Cut | The same | done |

## People

| Registry | Decision | Status |
|---|---|---|
| `actors`: 117 named people in twelve ports | Keep. It becomes the cast | done (`src/cast.js`) |
| Captains and crew | Keep, joined to the cast | partly. They are still their own list in `src/company.js` |
| Port officers (harbour, customs) | Add. None existed | done. One for each port, names invented, titles and rates unchecked |
| "Friend" who calls the player over | Merge into the cast, without the bundle | done. Once a call, someone who knows the player gives a price or stores |
| Expedition clients and errand-givers | Cut with expeditions | done |
| Outpost workers and inn hosts ("keepers") | Cut | done |
| Quay clerk, roof sorter, port agent | Cut | done |
| Opening remarks of 86 people ("Look through the lid at the light…") | Keep as folded shop talk. In Helm a stranger now opens with who they are and what they deal in | done |

## Interfaces

| System | What happened | Why |
|---|---|---|
| Calico and Classic | Cut, with their fonts and the five Classic color themes | Each had its own version of several screens, so a change could need making three times |
| Helm | Kept, now the default | Clear at a glance at sea, and it shares its pages with Windrose |
| Windrose | Kept unchanged | The baseline to compare against |

## Added

Two things were added, both to give kept action a cause. `DESIGN.md` has the rules.

| System | Why |
|---|---|
| Customs duty, and landing a cargo unseen | The loop said the player answers to whoever rules the harbour, and nothing did that. It is also the cause for the watch |
| Robbers on the inland road | The cause for staff fighting. It replaces the bandit road practice and the treasure chain of the old story |

## Left over

Found during the work and not done.

- The three older ports (Mannar, Goa, Lahari Bandar) keep their hand-built towns on the first street engine, with towers and a hoist, a free well and a supply boat. Their people, house pages, port map and makers are now shared with the other nine.
- The travelers on the title have a one-line description each and no merchant's footing.

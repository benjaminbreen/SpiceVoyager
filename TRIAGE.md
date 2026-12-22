# Keep, merge or cut

Every system and mode that was in the game on 21 December 2026, judged against `DESIGN.md`. The state of the game before any of this is commit `6830423` on the branch `lively-ports`. Anything cut can be read or restored from there.

Status is one of: **done**, **started**, **waiting**.

## Modes on the title screen

| Mode | Decision | Why | Status |
|---|---|---|---|
| Twelve ports | Keep. This is the game | | waiting |
| Original story (Kit's fare, the whale, the mirrors, the goat) | Cut as a mode | A separate short game with its own goods and rules | waiting |
| Merchant voyage | Cut | An older version of the same trade loop | waiting |
| Private trade | Merge | Examining and selling single pieces already works inside the campaign. It needs no separate entry or save | waiting |
| Explore, Old Goa, Diving, roof, beach and kite outings | Cut as title entries | The places stay where the campaign reaches them | waiting |
| Sailing (charter practice) | Cut | See flag charters below | waiting |
| Expeditions | Cut | See below | waiting |
| Bandit road practice | Cut as a title entry | Fighting stays, with a cause | waiting |
| Replay panel (`?lab`) | Keep | A development tool, left out of builds | done |

## Ways to earn pay

| # | System | Decision | What it becomes | Status |
|---|---|---|---|---|
| 1 | Market cargo: buy and sell lots | Keep | Deals with the port's named merchant | waiting |
| 2 | Fixed price ("Fix at") | Keep | A deal: an advance sale to a named buyer | waiting |
| 3 | Paid freight | Keep | A deal: carry for a fee | waiting |
| 4 | Sample premium ("Show X a sample") | Merge | A term on a sale to that dealer | waiting |
| 5 | Quay clerk's two jobs | Cut | A merchant does not tally cargo for 6 silver | waiting |
| 6 | Quay cargo and the sealed lot | Merge | The port merchant's sealed consignment for a named correspondent. The clerk goes | waiting |
| 7 | Night boat letter and passenger (Madras) | Merge | A deal with Thomas and Kaveri | waiting |
| 8 | Captains' offers | Keep | Deals in the ledger | waiting |
| 9 | Private exchange and pledges | Keep | Deals in the ledger | waiting |
| 10 | Sale of a great piece through an agent | Keep | A deal in the ledger | waiting |
| 11 | Household work puzzles and timed deliveries | Cut | Piecework and a 55-second parcel run. Houses, residents and their notes stay | waiting |
| 12 | Bench work and receipt errands | Cut | The same in the newer ports. Buying a lot at the workshop stays | waiting |
| 13 | Bundle errand | Cut | News and price tips from named people stay | waiting |
| 14 | Flag charters and drifting casks | Cut | A race course at sea. The ship, stores, trim, gusts, squalls and shipwright stay | waiting |
| 15 | Inn panniers | Cut | | waiting |
| 16 | Work at outposts ("keepers") | Cut | | waiting |
| 17 | Expeditions: commissions, assignments, requests | Cut | Three ports only, built on mini-games | waiting |
| 18 | Cabinet curios from the original story | Cut with the story | | waiting |

## Standing

| System | Decision | What it becomes | Status |
|---|---|---|---|
| "Your name in port": seals for eleven kinds of help | Cut | Standing comes from dealings: deals kept, duty paid, freight delivered | waiting |
| Letter of introduction earned from three seals | Merge | A merchant who trusts the player writes to a named correspondent in another port. It is a deal in the ledger | waiting |
| Suggested next job ("leads") | Cut | The ledger shows what is agreed. People say what is wanted | waiting |
| Landmark search for a seal | Cut | Landmarks and the lookout view stay | waiting |

## Action

| System | Decision | The cause it gets | Status |
|---|---|---|---|
| Sailing, squalls, capsizing, star sight | Keep | Weather and navigation | done |
| Surf at Madras, the bar at Aceh | Keep | Landfall | done |
| Sea fights, patrols, rescues | Keep | Pirates and patrols | done |
| Small boats and the harbour watch chase | Keep | Running goods ashore past the customs | waiting |
| Staff fighting | Keep | Robbery on an inland road | waiting |
| Climbing, rooftops, jumps, falls, dives, swimming | Keep as movement | No pay, no seal, never required | waiting |
| Kite chase, pot throw, pillar run, tower-swing pearl | Cut | Stunts for rewards | waiting |
| Silver for smashing jars, pearls for shells | Cut | The same | waiting |

## People

| Registry | Decision | Status |
|---|---|---|
| `actors`: 117 named people in twelve ports | Keep. It becomes the cast | waiting |
| Captains and crew | Keep, joined to the cast | waiting |
| Port officers (harbour, customs) | Add. None existed | waiting |
| "Friend" who calls the player over | Merge into the cast, without the bundle | waiting |
| Expedition clients and errand-givers | Cut with expeditions | waiting |
| Outpost workers and inn hosts ("keepers") | Cut | waiting |
| Quay clerk, roof sorter, port agent | Cut | waiting |

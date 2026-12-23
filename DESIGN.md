# Monsoon: what the game is

This page defines the game. A change to the game should fit it. If a change does not fit, change this page first, with Ben's agreement, and then the game.

## The player

A private merchant with one small ship in the Indian Ocean in 1679, trading on their own account from port to port with the monsoon. The player is never a labourer, a servant or an errand-runner.

The three travelers (Kit, Dewi, Inês) are who the player can be. They change where the player starts and what they are good at. They do not change the game.

## The loop

1. **Make port.** Bring the ship in (surf, bar, pilot), then answer to whoever rules the harbour: dues and customs.
2. **Deal.** Named people buy, sell, ask the player to carry goods or letters, and say what is wanted elsewhere.
3. **Fit out.** Stores, repairs, crew, and a passage that suits the season.
4. **Sail.** Wind, weather and other ships.

Across voyages the player gains silver, a better ship, a crew, standing with particular people, and knowledge of who wants what.

## The five nouns

Everything in the game is one of these. Each has one definition in the code.

| Noun | What it is | Where it lives |
|---|---|---|
| Port | A real place with a ruler, an authority over shipping, its trading communities and its goods | `src/gazetteer.js`, `PORTS.md` |
| Person | A named individual with a role that existed in that port. The role decides what they offer | `src/cast.js` for merchants and officers, `src/neighbours.js` for everyone with a door or a pitch in the twelve ports |
| Good | Bulk cargo by the lot, and rare things by the single piece, which can be examined and warranted. On the Examine page a piece is a solid model that can be turned and looked at closely, made from the piece's own record and marked by each trial made on it. In Helm the page says in a line what the trials so far come to and what the piece fetches at that counter, and each trial is a button that becomes its finding | `src/trade.js`, `src/lots.js`, `src/pieceArt.js`, `src/pieceStage.js` |
| Deal | Anything agreed with a person: buy, sell, carry, deliver, pledge, introduce | `src/deals.js` |
| Passage | A crossing between two ports in a season | `src/trade.js`, `src/passage.js` |

## Rules

1. **A merchant's game.** Nothing asks the player to do paid labour or run an errand for a few coins.
2. **Every activity has a person and a reason.** No unnamed "clerk", "keeper", "agent" or "host" gives the player anything to do. The person is in the cast, with a role.
3. **From the record.** Roles, offices, goods and practices come from sources. Each role in the cast carries a source or is marked unchecked. Prices, rates, odds and timings are the game's own, and the game says so.
4. **Action needs a cause.** Sailing in weather, a landfall, pirates and patrols, running goods past the customs, robbery on a road, getting away from the watch. Moving well is its own reward: no silver, pearls or standing for a jump, a race, a dive or a broken jar.
5. **New content is data.** A new merchant, good, office or commission is an entry in the shared model. It is not a new system, a new screen type or a new reward.
6. **Simple first.** A screen says who the player is dealing with and what that person offers, with one line and one button each. Rules, terms and background are folded away until asked for.
7. **One of each.** One cast, one kind of deal, one ledger of what the player has agreed to, one set of screen parts, one voice.

## Where the rules live

| Rule | Code | Test |
|---|---|---|
| The merchant's screen: sell, buy, carry, what is in the hold, sail | `src/merchantBook.js` | `tests/voice.test.js` |
| What the player has agreed to | `src/deals.js`, shown by `src/dealsBook.js` | `tests/deals.test.js` |
| The merchant's own cargo, plain or sealed | `src/house.js` | `tests/house.test.js` |
| A maker's one lot a day at the maker's price. Only a person whose trade is one of the port's goods sells one (`makes` in `src/neighbours.js`) | `src/makers.js`, shown by `src/homes.js` | `tests/workshops.test.js` |
| The port map: who lives where, and the officer's page with a pilot and stores for a fee | `src/portBook.js` | `tests/voice.test.js` |
| Who deals in rare goods: merchants, brokers, druggists, jewellers and their like, by trade (`dealer`). Only a dealer keeps a stock, looks for more, and is named in word going round. Anyone else buys nothing and sells only a single piece they happen to hold. The conversation screen with them has no Trade tab unless they hold one | `src/factors.js`, `src/exchange.js` | `tests/exchange.test.js`, `tests/workshops.test.js` |
| What a dealer looks for follows from their trade (`wantsOf`): a goldsmith wants pearls and bezoars, an apothecary drugs. Goldsmiths mounting bezoars is sourced. The other rows are unchecked | `src/factors.js`, `src/exchange.js` | `tests/exchange.test.js` |
| What a person says on meeting, in Helm: their name, then what they buy, sell or offer, put together from the rows on the page (`greeting`). A remark about their work is never the first thing said. It is kept in a fold and on the shelf. Windrose keeps its old wording | `src/homes.js` | `tests/workshops.test.js` |
| Who signs on as crew: a local whose trade is a ship's trade, in that berth (`berth`). A merchant or dealer is not for hire | `src/company.js` | `tests/company.test.js` |
| Standing in a port and the letter of introduction | `src/goodname.js` | `tests/goodname.test.js` |
| Customs | `src/customs.js` | `tests/customs.test.js` |
| Robbers on the road | `src/road.js`, fought in `src/combat.js` | `tests/road.test.js` |
| Screen parts: button, note, fold, group, row | `src/parts.js` | |
| The ship, the shipwright, the controls and the history page | `src/ledger.js` | `tests/voice.test.js` |

## Standing

Standing in a port rises once in a call for each kind of dealing there: a sale, duty paid to the port's officer, freight or a sealed cargo delivered to the person it was for, an order kept for a captain, and landing a cargo ahead of a rival ship. So a cargo landed unseen earns less standing than one that paid its duty. Rescuing a crew at sea, or giving a ship water, raises standing with that ship's home port. A blow struck in the street, a boat seen landing cargo unseen, a stolen boat and cargo taken from a wreck lower it. Nothing else changes it. A merchant who knows the player will write a letter of introduction to a named merchant in another port, and the first sale there pays a tenth more.

## Customs

Each port has a harbour officer in the cast, with a title and a rate. The officer takes that share of what the player sells in the port, reckoned lot by lot. Freight carried for someone else pays nothing: it is its owner's to answer for. The merchant's own cargo pays where it is landed and not where it was bought.

The player can have a call's cargo landed unseen instead. Nothing sold on that call pays duty. The officer's men see about two boats in three, and the roll is fixed when the ship arrives. If they see it, the harbour watch comes for the player and standing in the port falls by one. A player who loses the watch keeps the duty. A player who is caught pays a fine of twice the duty, and at least 12 silver, or loses the most costly lot of their own if they cannot pay. The watch does not strike a merchant over a fine.

The officers' names are invented. A title or a rate carries its source in `src/cast.js` only where the passage was read, and each officer's page shows it under a fold. So far:

| Port | Title | Rate | Read in |
|---|---|---|---|
| Mannar | Company chief ("Opperhoofd") | 7½, on exports, 1697 | Zwaardecroon's memoir of 1697, in the 1911 translation |
| Mocha | not sourced | 5, about 1690 (Europeans 3) | Ovington, *A Voyage to Suratt* (1696) |
| Muscat | not sourced | 4, about 1690 | Ovington |
| Surat | shahbandar ("Shawbunder … Chief Customer") | not sourced | Fryer, *A New Account of East India and Persia*, vol. 1 |
| Madras | Customer (the fourth in council) | 3, in 1684. Nothing found for 1679 | Love, *Vestiges of Old Madras*, vol. 1 |
| Melaka | shahbandar | 10 on imports, by a memorandum of 1668 | Bort, *Report on Malacca* (1678) |

These were read in the scanned text on the Internet Archive, not on the page, so a figure such as 7½ rests on the scan. The other six titles and seven rates are the game's own. The fine and the odds are the game's own figures.

## Robbers on the road

A lot bought from a maker in the country has to be walked back to the town gate. On about one call in two, robbers wait on the main road for it, and the maker's page says so before the player buys. They stop only a merchant carrying goods bought inland on that call, once, on the first stretch of road with clear ground. Goods that have passed the gate are safe.

The player can fight with the staff, or hand the goods over from the pause page. Driving the robbers off keeps the goods and pays nothing. Losing the fight loses the goods and costs health. Handing them over costs only the goods.

This is the only cause of a staff fight. Robbers wait only where someone in the country sells a lot. The three older ports (Mannar, Goa, Lahari Bandar) have no country scene. At Aceh the people inland are a rice grower and a raft builder, and at Batavia a mill carpenter and a sugar worker, none of whom has pepper or sugar of their own to sell. So there are no robbers in those five ports. No source was read for robbery near any of these ports. The odds and the outcome are the game's own.

## Words

Player-facing text uses plain modern English. A period or foreign term appears only if it is in this list, and the first time a screen uses one it says what it means.

| Term | Meaning | Used for |
|---|---|---|
| lot | one hold space of a bulk good | cargo |
| piece | a single rare thing sold on its own | bezoar, pearl, ambergris |
| freight | someone else's goods carried for a fee | deals |
| sealed | packed and sealed for a named buyer, who pays more if it arrives direct | deals |
| warranted | sold with the seller answerable if it proves false | pieces |
| duty | the share of a cargo's value owed to the port | customs |
| shahbandar | the officer in charge of a harbour and its foreign merchants | Aceh, Melaka, Batavia, Lahari Bandar, Surat |
| broker | a go-between who finds buyers and sellers for a commission | Gujarati brokers |
| shroff | a money-changer and banker | Surat and Gujarati communities |
| nakhuda | a ship's master or owner | captains |

Add a term here before using it on a screen.

## Interfaces

There are two. Ben decided this in December 2026.

- **Helm** is the default, in the Signal typeface, dark. New interface work goes here.
- **Windrose** is the baseline. It keeps its look and its wording. A change to a shared page must leave it as it was.

Helm runs on Windrose's pages. `src/helm.css` restyles them, and `src/helm.js` adds the title, the instruments at sea and a heading with a face in it. Where a page says something differently in Helm, the page function takes a flag (`merchantPage(s, true)`, `book(game, true)`). There is no second copy of a screen.

Rules for a Helm page:

- What you can do and what it costs come first. Rules, rates and background go in a fold under it.
- Silver is a figure of its own, not part of a subtitle.
- Show the person you are dealing with. `face(person)` in `src/portraits.js` draws a round portrait from the same figure that walks the port, so a face always matches its owner.
- Every action has an outline. On a touch screen it is at least 44 pixels high.
- Titles and labels use the title face, and reading text uses Newsreader. No text is smaller than 12 pixels.
- At sea, a store shows its figure when it is low or changing. Wind, gust and the nearest squall share one box.

## What is out

`TRIAGE.md` lists every system and mode that was in the game on 21 December 2026 and what happened to it: kept, merged or cut.

## Checks that hold this in place

`npm test` includes these, and they fail when the game drifts:

- `tests/voice.test.js` reads the words of every merchant, deal, cargo, ship, shipwright and house screen in all twelve ports, and the controls and history pages. It fails on vocabulary from a system that was cut, on a period term missing from the Words table, on an empty screen, and on a screen that grows longer before its folds.
- `tests/guards.test.js` pins the number of screens, button handlers, leftover mode flags and places that pay silver. A pin may go down. Raising one is a decision.
- `tests/names.test.js` fails on a name used but never declared, an import of a file or export that does not exist, a function nothing uses, and an `if` left with an empty body.

`npm run script` prints the words of every screen. `npm run script -- aceh --screen merchant` prints one.

`npm run test:campaign` plays one pass in a real browser: the title, a purchase, duty, an unseen landing, a conversation, a robbery.

## Still to decide

These are Ben's calls. Until he decides, they stay as they are.

1. Bargaining by reading the buyer's gestures. The covered handshake is from Tavernier. The gestures and percentages are invented.
2. Bonuses from clothes (a waistcoat that raises prices) and from animals aboard (a parakeet that shortens reloading).
3. Whether the three travelers should each be given a merchant's footing in 1679 (who would an English sailor, a Makassar pilot and a Goan apothecary be trading for or with).
4. The officers' titles and customs rates that are still unsourced: the title at Goa, Lahari Bandar, Mozambique, Mombasa, Mocha, Muscat, Aceh and Batavia, and the rate at Goa, Lahari Bandar, Mozambique, Mombasa, Surat, Aceh and Batavia. A comment in `src/cast.js` lists what a search turned up for each and where, none of it read in the source: for example 10 in the hundred at Goa by 1661, and 10 on cloth at Batavia by the tariff of 1671. Nothing was found for Lahari Bandar. Rates also differed by who was paying (Europeans 3 and others 5 at Mocha), and the game has one rate for each port. The fine, the odds of being seen and the odds of robbers on the road are the game's own.
4a. The same search reported, from Hornell's table of 1905, that no pearl fishery was held off Mannar between 1667 and 1694. This was not read in the source. If it is right, the game's Mannar of 1679 has a fishery it should not have.
5. The three older ports (Mannar, Goa, Lahari Bandar) keep their hand-built towns, drawn by the first street engine, with towers and a hoist and no country scene. Their people, house pages, port map and makers now come from the same tables and pages as the other nine. Rebuilding the towns themselves on the newer engine would lose scenes that look good, so it has not been done.
6. Company servants called "clerk" in the cast: Thomas at Madras ("Company warehouse clerk") and Pieter at Batavia ("Company clerk"). The English Company's word was writer and the Dutch Company's was assistant or bookkeeper. At Madras the Warehousekeeper was the third in council (Love, vol. 1), so a junior in the warehouse was a writer under him.
7. The well that fills the water jars for nothing and the supply boat that sells stores for 6 silver, both only in the older ports.
8. The cost of a passage (5 silver alone, 8 with the convoy, more on long routes, less with a purser), taken from the sale at the far end. No screen says what it pays for. It could be named, as convoy money and port charges, or cut.
9. What the dialogue service says when the player asks someone who is not a dealer to buy or sell rare goods. The game now sends it no stock, no want and no prices for such a person, tells it this is not their trade, and drops any terms it proposes anyway. The rules are tested. The replies themselves were not read, because a run against the service costs money. Two people who are not dealers each start with one piece to sell: Manuel the warehouse keeper at Goa (a bezoar) and Ravi the net mender at Mannar (ambergris).
10. Kaveri, a weaver at Madras, signs on as a topman after the night boat deal. It is the one berth that does not follow from a person's trade.
11. The weight of Tavernier's great bezoar. The game says four and a half ounces, which is the reading of the 1678 English translation and of the small French reprints. Ball's translation (1889, vol. 2, p. 148) and the Paris quarto print four and a quarter. The game's price rule, the square of the weight at 100 francs for a stone of one ounce, gives 2,025 for four and a half ounces against Tavernier's 2,000 livres.

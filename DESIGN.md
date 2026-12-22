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
| Person | A named individual with a role that existed in that port. The role decides what they offer | `src/cast.js` |
| Good | Bulk cargo by the lot, and rare things by the single piece, which can be examined and warranted | `src/trade.js`, `src/lots.js` |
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
| broker | a go-between who finds buyers and sellers for a commission | Gujarati and Banyan brokers |
| shroff | a money-changer and banker | Surat and Gujarati communities |
| nakhuda | a ship's master or owner | captains |

Add a term here before using it on a screen.

## What is out

`TRIAGE.md` lists every system and mode that was in the game on 21 December 2026 and what happened to it: kept, merged or cut.

## Still to decide

These are Ben's calls. Until he decides, they stay as they are.

1. Bargaining by reading the buyer's gestures. The covered handshake is from Tavernier. The gestures and percentages are invented.
2. Bonuses from clothes (a waistcoat that raises prices) and from animals aboard (a parakeet that shortens reloading).
3. The four interfaces. Windrose and Helm share their menus. Calico and Classic have their own versions of several screens, which multiplies the work of every change.
4. Whether the three travelers should each be given a merchant's footing in 1679 (who would an English sailor, a Makassar pilot and a Goan apothecary be trading for or with).
5. The customs rates and the names of each port's officers in `src/cast.js`, which are marked unchecked where no source was read.

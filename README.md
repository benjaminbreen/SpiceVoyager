# Monsoon · The Western Sea

A single-player 3D action and trading game set in the Indian Ocean in 1679. Choose **Set sail** on the title screen to start a campaign in any of twelve ports from Mozambique Island to Batavia. With a saved voyage the title offers **Continue** and **New captain**. The rest of this file calls the campaign **Twelve ports**, which is also its name on the Calico and Classic titles. The shorter games are in one row at the foot of the title. Pick a traveler, take freight, examine a specimen, visit traders and sail between ports. The campaign carries your ship, cargo, silver, contacts and findings across passages.

## Your name in port

In **Twelve ports**, the slip under **Offers** keeps count of the help you give in each port. Three different kinds of help during one call earn a sealed letter of introduction. These count: quay work, a workshop batch, an errand, a sale, crossing the rooftops, visiting a landmark, packing stores at an inland house, filling a captain’s order, bringing the boat in well and helping in the country. Each kind counts once per call. Striking someone in the street costs you the last seal, unless the letter is already sealed.

The letter works at any other port. You start there with a name, and your first private sale pays about a tenth more, between 6 and 30 silver.

Each kind of help also raises your name in that port. Known from 1, workshops take 2 silver off a lot. Trusted from 4, the quay pays 3 more and a pilot and full stores cost no day. From 6 the shipwright mends your hull when you land. Prices follow the name you arrived with. Crews from that port deal with you at sea by the same name.

After each job the slip suggests a nearby one of another kind. Select it to mark the way. The marker moves by itself unless you are on an errand or have picked another place. Select the seals to see your name and the list of landmarks. In the overseas ports the port guide shows your name too.

People greet you by your name in the port. Where you are watched they fold their arms and turn away. Strangers glance, acquaintances nod, friends wave, and people who count you as one of their own bow and then wave. Once you are known, one person near the market calls you over in each call. Depending on the port and your stores they hand you a bundle to carry, tell you what sells elsewhere, or give you water and rice. After your letter is sealed they call again with something for the road.

A bundle earns the errand seal. Take it to the named person. It pays more for a longer run, with 6 silver extra if it arrives whole before the count runs out. A hard landing, a roll, a blow or a swim knocks it and costs 3 silver. You cannot swing the staff while you carry it.

When the letter is sealed, you and everyone nearby celebrate.

Your first voyage as a new captain is gentler. The first marker leads to the market so that you leave with a cargo, a missed lull in the Madras surf costs speed but does not wet the cloth, the tide is in your favour at Aceh, and the rival boat gives you a minute more.

A job you have started keeps the marker until it is done. When somebody "has an order to finish", going in to speak with them opens the order itself.

Press **T** to sit down, or stand still for ten seconds. Resting ashore restores your health. Once in each call you overhear what one of the local goods fetches in another port. Move to stand up.

Press **E** beside a landmark to climb it. From the top you are asked to find something you know: your boat, the market awning or another landmark. Drag, or hold **A** or **D**, to look round, and hold the thing in the ring for half a second. Finding it earns the seal. After seven seconds the page tells you which way to look. Each new call asks again. Two people who know the place stand beside most landmarks and greet you when you come up. The lookout labels landmarks. Select a label to mark one.

`goodname.js` holds the rules, `leads.js` chooses the suggestions, `letterUI.js` draws the slip and pages, `outlook.js` holds the search from the top of a landmark, and `gaze.js` moves the camera up to it and back again. `tests/goodname.test.js` checks the rules and walks the suggestions in all twelve ports. `manners.js` holds the greetings, favours, bundle and rest, with checks in `tests/manners.test.js`. `acting.js` holds the gestures. `townActs.js` draws the people and goods around them.

## Bargaining

In **Twelve ports**, open the market with goods of your own to sell and choose **Bargain**. Signed orders are left out because their price is already agreed, and freight you carried for somebody is signed for and paid before the talk begins. The buyer weighs the goods or feels the cloth, then shows what they are thinking with their hands.

| What the buyer does | Your answer | Key |
|---|---|---|
| Leans in and handles the goods | Hold your price | 1 |
| Rubs their chin | Show the goods | 2 |
| Folds their arms and looks away | Offer betel, or coffee at Mocha and Muscat | 3 |

The right answers raise the price by 7, 8, 9 and then 9 percent of what your own goods are worth, and each one is worth at least 2 silver. A wrong one takes back 3 percent, but never below the asking price. A second wrong answer ends the talk and the sale closes at the price you have reached. In a port that is watching you, the first one does. Where you are trusted there is a fourth round. From the third round a buyer may start one gesture and settle into another.

When the talk has gone well the buyer holds out a hand. Shake it, or press for more. Up to twice you can read one more gesture for another 10 percent. Get it wrong and you lose half of everything you have gained, and the sale closes. Pressing opens after your first bargain.

Shake hands at any point to sell at the price shown. The buyer counts out the silver, and when you step back porters carry the goods away. Each port bargains once in a call. **Sell** still sells at the asking price without any talk.

The first two bargains describe each gesture in words and have no time limit. After that you have eight seconds to answer. If somebody told you what sells in this port and you bring it, you start 6 percent up.

The covered handshake follows Jean-Baptiste Tavernier, who describes sellers and buyers agreeing prices by touch under a cloth for all kinds of goods. See his [Travels in India](https://archive.org/stream/travelsinindia00tavegoog/travelsinindia00tavegoog_djvu.txt), book 2, chapter 15. The gestures before the handshake and the percentages are invented for play.

`haggle.js` holds the rules and `haggleUI.js` draws the page. Run `npm run test:bargain` to check the rules, then play a bargain, a bundle and a rest in every port on desktop and phone.

## Captains and crew

In **Twelve ports**, press **N** or tap **Offers** by the compass. You can also hail a captain within 16 paces at sea. The Fleet page shows dated sightings. Captains choose cargo and routes, compete at the scales and remember a broken promise, water shared or a shot across the bow. The ships, commissions and people are fictional. The simulation runs on game days, including time spent on passage.

Sign up to three offers. Open **Signed** to chart a destination, send a report or deliver a lot before selling at market. Orders require dry, fully paid goods free of other promises. Each report records a local bid and expires after 48 days. A captain only buys the same report once. To intervene in a fight, sail towards the marked ship and fire with **C**. Driving off a rival or patrol has consequences for your standing.

Start alone. Open **Crew** to visit the deck, move between stern and mast with **W/S** or tap the deck controls. Two berths are available. Gain a resident’s trust through trade or share supper for eight food, then ask them to join. Captains can introduce a specialist for a report or goods. Look for Kaveri after carrying her testimony from Madras to Aceh, or offer a berth to a sailor rescued from a ship you did not attack. Visit a crewmate in port to part ways.

Each human specialist earns two to four silver per crossing. Take them to their chosen port to lower their wage by one. A macaque or parakeet takes one berth without drawing wages. Share four food at the rail and invite it aboard. The macaque retrieves food on arrival. The parakeet warns of hostile ships and shortens reload times.

Talking to a captain or human crewmate uses the optional parley service. A captain may raise an unsigned freight offer by up to three silver once per leg. Acceptance, prices, deadlines, crew membership and payments are enforced locally. All offers, rescues and recruitment work offline. Run `npm run test:company` for the simulation tests and desktop and touch playthroughs with simulated dialogue responses.

[Port guide and historical references](PORTS.md) · [Open the chart on the local server](http://127.0.0.1:5178/?atlas)

Use `?port=muscat` or `?port=batavia&lookout` for a temporary visit that leaves your campaign save alone. Run `npm run test:ports` for the twelve-port simulation and the desktop and mobile browser playthroughs. The terminal reports rendered geometry and the browser captures views in `playtests/harbours` and `playtests/harbours-phone`.

Try the [Mombasa rooftops](http://127.0.0.1:5178/?port=mombasa&roofs) or [the boats at the water’s edge](http://127.0.0.1:5178/?port=mombasa&boats). These temporary visits work with any port slug. In a campaign, head for the beach on either side of the landing.

**Climb and jump** — Sprint into a house wall with Shift held or face it and press Space. Release forward to hang. A and D carry you around corners, W pulls you up, S plus Space springs away, and X drops. On the roof, Q lines up a nearby jump. Press Space to leap and keep moving to chain jumps. On touch, use the stick, Look, Jump and Roll.

**Take a boat** — Press E by a mooring post. W and S row forward and back. Steer with A and D. F brakes for a tight turn. Press Space to pull hard, then press again as the marker crosses the green strip. The arrow beside Watch points toward the pursuing boat. Open a gap of 45 metres or stay clear for 18 seconds. Getting caught costs up to eight silver. E lands on a clear bank. After you shake the watch, you can leave the boat there and board it again. Q faces the starting beach. Press R twice for a tow back after the chase.

The seven hull types and the harbour watch are gameplay interpretations. These boats stay within local waters. Ocean passages, provisions and upgrades belong to your merchant ship.

Run `npm run test:freeport` to check roof traversal and boat handling in all twelve ports, then run the desktop and touch browser scenarios. Screenshots go to `playtests/freeport` and `playtests/freeport-phone`.

Try [Hira’s loom outside Surat](http://127.0.0.1:5178/?port=surat&visit=5) or [the cane mill outside Batavia](http://127.0.0.1:5178/?port=batavia&visit=5). Press **E** at the door. The left counter offers conversation and work. The open book on the right records an object. **R** steps outside. Use the chart for town and country addresses. The nine added regions contain 45 workshops and 27 walking contacts. [Compare the towns and countryside in the screenshot gallery](playtests/harbours/index.html). Live conversations require the server.

Try [Bwana Ali’s chandlery in Mombasa](http://127.0.0.1:5178/?port=mombasa&stall=1) and press **E** to speak with him. On temporary visits to the nine overseas ports, `stall=0` opens near the main market and `stall=1` or `stall=2` places you at a specialist’s counter.

## Day and night ashore

In **Twelve ports** the clock runs on shore as well as at sea. The log turns over at eight in the morning and an hour ashore takes 40 seconds. Sitting down makes it pass five times faster. The sun sets over the water, windows light up, and lamps are lit at the stalls, doors and piers. At night the instruments change to their dark colours by themselves and change back at dawn. Pages keep the tone you chose.

`daylight.js` holds the clock and the sun. `lamplight.js` draws all the flames in one draw call and their pools of light in another, with one real light near the player except on phones.

## The market and the quay

The market page leaves the stall in view. You stand at the counter with the dealer, and the goods you buy or sell pass between you before porters take them to the boats or the store. The quay clerk’s page is set at the ledger table in the same way. In Calico and Classic both pages stay as they were.

A ladder leads up to the roofs in every port, marked by a strip of house cloth. Press **E** at its foot to climb without holding anything. In the overseas ports it stands against a side or back wall if it can, away from the awnings.

## The middle watch

A convoy passage in **Twelve ports** shows your ship leaving, the night at sea and the landfall. At midnight the pilot calls you to take the height of a star with a kamal, a small board on a knotted cord. Hold **Space** or the button on the screen to raise the board, and let go when its top edge touches the star. The board moves with the ship. You have three tries. Choose **Leave it to the pilot** or press **Escape** to skip it. Set **Shake on impact** to Off in Settings to hold the board still. Express passages have no star sight. Half way across, an Express passage meets a following sail, fever or a squall. This happens at night with the ship in view, and a squall brings rain and a heavier sea while you choose.

A true reading saves one or two days on a passage of more than three days, with their food and water, and gives you 24 seconds more before the rival boat unloads. A near one gives you 8 seconds.

The instrument is documented. It came from Arab pilots, was used across the Indian Ocean, and measured heights in *isba*, or fingers. Ibn Majid and Sulaiman al-Mahri wrote about such measurements around 1500, and two Portuguese pilot books of the early sixteenth century describe it. See [Kamal](https://en.wikipedia.org/wiki/Kamal_(navigation)), [Malhão Pereira, 2003](https://arquivo.pt/wayback/20230119122710mp_/http://chcul.fc.ul.pt/textos/malhao_pereira_2003a.pdf), [an article on Ottoman sources](https://dergipark.org.tr/en/download/article-file/659838) and [UNESCO on navigation by the stars](https://en.unesco.org/silkroad/knowledge-bank/lastronomie-nautique-le-long-de-la-route-maritime-de-la-soie). The game uses the Pole Star for ports north of about 6° N, one of the Guards near the equator and the Plough for Mozambique. The last two are the game’s own choice, and no source was found for Gujarati pilots using the kamal in the 1670s. The days saved are invented.

`starSight.js` holds the rules, with checks in `tests/star-sight.test.js`. `passageView.js` places the ship, the camera and the board.

## Fights and rescues at sea

The first hard collision with a friendly ship damages both hulls and costs a little of your standing with its flag. A second one with the same ship starts a fight.

When a hostile ship or people in the water lie ahead, the camera moves to one side so that your own sail does not hide them. A beaten ship takes about nine seconds to go down. The compass then marks the survivors until you reach them, move away or 95 seconds have passed.

## Madras to Aceh

Choose **Twelve ports → Madras** to save a voyage or [try Venkata’s counter](http://127.0.0.1:5178/?port=madras&stall=0) without changing your save.

1. Press **E** at the counter. Carry Venkata’s freight for 18 silver. He supplies the voyage. One private bale of indigo-blue cloth costs 30 silver and adds 1½ feet of draught. Fix a bid for one bale or risk the open market. **The night boat** offers a letter or a passenger who insists on waiting for daylight.
2. Walk to the pier and board with **E**. Steer with **A/D**, sail with **W** and face your heading with **Q**. Reef with **F** or wait for a lull in the surf to keep the cloth dry. Sail offshore and select Aceh. Try the convoy first.
3. Hold **R** and release to cast the lead or tap **Lead** as you approach Aceh. Compare the shallowest reading ahead with your draught. Steer into the dark cut between the breakers. If the ship draws too much, use **E** at the bar to wait or hire shallow boats. Aminah can sell her cargo while you wait.
4. At market, sell lots separately or collect everything. Compare the receipt with the original estimate. Buy benzoin and rub a shaving. Muthu can witness the test. A fragrant parcel can fetch more in Goa. Returning to Madras and selling a return cargo earns a fourth space.

Each port uses the same freight rules. Madras and Aceh have special landfalls. The people, prices, depths and voyages are fictional. Open the source notes in the two markets and at the bar to see which accounts inspired the scenes.

Run `npm run test:freight` for the rules, quote audit, ten-leg simulations and browser playthroughs. The simulations skip manual steering and sea hazards. The browser harness steers the route and saves images under `playtests/bar` and `playtests/bar-phone`. Live dialogue is off in these tests. With a server key configured, `node tests/live-trade.mjs --freight` sends one synthetic negotiation to the live service.

## People in the streets

The shopkeepers and pedestrians use the player’s character builder. `appearance.js` assigns a named resident a stable face, clothing and work gear from their address. It uses the voyage seed for street traffic and checks nearby routes for repeated combinations. The clothing is a stylized interpretation. Named people keep their existing conversation and trade rules. Other pedestrians carry goods and make room as you pass.

`citizen.js` builds each resident with `people.js` and `costume.js`. `drapery.js` adds cloth that moves with the knees and grips for the loads. `workerSkin.js` combines passersby’s mesh parts by material and binds them to the moving joints. At a distance, the game uses a simpler silhouette with matching colours and gear. The player and speaking characters keep their facial and hand animation. The port stalls, timber screens, ground wear and textile repeats live in `bazaar.js`, `joinery.js`, `roadSurface.js` and `loom.js`.

Run `npm run test:residents` to animate the registered cast and capture desktop and touch views. The test checks that nearby pedestrians use the detailed rig, then measures the mobile rendering budget. It makes no paid dialogue requests. After refreshing the harbour, workshop and resident captures, run `node scripts/harbour-guide.mjs` to rebuild the gallery.

The original story begins in Mannar and follows four rare goods through three main regions. The story, expeditions and specialist trade modes remain available. Starting a new Twelve ports voyage shares the regular story save slot. Private trade and Merchant voyage keep their own saves.

## Play

Open `release/Monsoon.html` in a modern WebGL 2 browser. This build includes the game, fonts, music, sounds and illustrations. File URLs and hosted copies have separate browser storage. For reliable saves, keep playing on the same hosted address. This browser keeps one campaign save, a best time per character and a separate Merchant voyage save for each traveler.

Run `npm ci` and `npm run dev` for development. Use `npm run build` to produce `dist` or `npm run portable` to rebuild the standalone file. For Vercel the project root is `Monsoon`. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) describes the hosting setup. The campaign works offline. Live conversations use the server function in `api/parley.js`.

## Interfaces

**Windrose** opens on the first run of this version. Use **Settings → Interface** to change between Windrose, Helm, Calico and Classic. Classic retains its last theme. Choose light or dark in Windrose or use the half-sun on the title screen, compass or trading screen. The choice persists in this browser. The colors affect the interface independently of the 3D rendering style.

- Open the compass with **Tab**, **Esc** or the compass in the upper right. Select a sector or use arrow keys and Enter. On desktop you can also hold Tab, point in a direction, and release. Click the center or press Escape to resume.
- The red bearing slides with the camera. Turn until it lines up with the center tick. An arrow at either edge points toward an off-screen bearing. Select the scale or minimap to open the local chart. The small harbour drawing beside the day opens the lookout. Hide the minimap with **Local map** in Settings.
- In a private conversation, open Settings from the conversation itself to keep your draft. In Calico or Windrose press 1 through 4 outside a text field to change between conversation, examination, trade and the record. Counter focuses the reply box. Enter sends a line and Shift + Enter inserts a line break.

**Helm** keeps the Windrose menus and replaces the instruments at sea. Water, food and hull sit at the upper left as dials or as bars: choose under **Settings → Gauges**. Speed and sail trim sit beside them, the crest meter is at the bottom centre with its key, and a vane at the lower right names the wind and what it does to your speed. Notices queue under the bearing rail. With **Feedback** set to Lively, a crest catch stamps a seal, silver flies to the counter, and a prize is stamped and filed in the menu. Calm keeps the notices only. **Typeface** offers Rutter (EB Garamond titles, narrow Archivo), Signal (Bricolage Grotesque) and Almanac (the Windrose faces). The settings page shows a live preview. The code is in `src/helm.js` and `src/helm.css`.

`npm run test:helm` checks the Helm settings, instruments and feedback at four screen sizes. `npm run test:squalls` sails into a squall in Helm, Windrose and Classic and on a phone: it checks the gust front, the rain, thunder, crew orders and the shake setting. `npm run test:hud` checks the map at all twelve ports, counts redraws and tests touch controls and saved preferences. `npm run test:windrose` draws and checks desktop, compact, portrait and landscape scenes in both modes. It uses an isolated browser and makes no paid requests.

The freight market shows the margin on the next lot, including a consignment fee if applicable. Freight values fall as you load more of the same goods. Passage costs and events affect what you finally earn.

## Private trade in Goa

Select a traveler and **Private trade**, or open [the goldsmith’s house](http://127.0.0.1:5178/?practice=botica) with the local server running on port 5178. Each traveler has a separate trade save. Pause and choose **Start a fresh trade** to replace that save. The campaign and Merchant voyage keep their own saves.

A dealer has sold you a bezoar. At **Examine** each single piece shows the weight it was sold as, where it is said to come from and what has been tried on it. Weigh it, or squeeze it in the hand and blow on it. If it is yours you can also steep it in warm water or try it with a hot bodkin. Water carries off any paste for good and takes until the next day. The iron is quick and leaves a scorch. A pearl can be weighed and held to the light. Ambergris can be weighed and tried with a pin. Whoever is with you witnesses the trial. In **Talk**, try asking Isabel whom she would trust to value the piece, or ask her to write to a contact. **Record** lists people and lets you mark their addresses. The college dispensary and Rosa’s shop at the market are independent buyers.

### Single pieces

Bezoar, pearl and ambergris are sold by the unit at a posted price. A piece heavy enough to matter is sold on its own, and its price rises faster than its weight. A bezoar of twice the weight costs four times as much. Pearls go by the table the Portuguese in India used. In it a pearl of four carats counts for a little over three times a pearl of one, and a pearl of twelve for twenty times.

Seven pieces are in play at the start, and one of them is yours. A dealer’s bezoar may be a small stone padded with coats of gum paste, or paste throughout. The larger the stone, the more often it is padded. Pale ambergris that sits heavy in the hand may be mixed with gypsum. A pearl may be yellowish or off the round. About three dealer’s pieces in ten are sold above their true weight. What you take yourself from the goat, the oyster bank or the shore is what it seems.

The buyer has to look out for themselves. A seller asks the price of a piece as described: the weight named, a white round pearl, stone throughout, nothing mixed in. **Examine** lists what still rests on the seller’s word. Each check you make brings the price to what the check shows. A dealer always weighs, blows on, lights or pins whatever you offer, so none of those faults can be passed on.

Padding is the one fault no buyer can see. Only warm water or the hot bodkin shows it, and both cost something. Water takes a day and carries off the paste for good. The iron is quick, but its scorch takes a tenth off the price of a sound stone. So a buyer pays less for any untried bezoar, less again for a large one and a little more if they trust you.

You can instead sell a stone **Warranted**. The buyer pays for it as proven and steeps it within a few days. If it stands the water, the buyer trusts you more. If it sheds its coats, the stone comes back to you. The buyer takes back the price, or as much of it as you have, trusts you less and writes to a correspondent. A dealer who distrusts you takes no warranty. A stone sold **As it is** stays sold. A buyer who later finds paste in it thinks the less of you and does nothing more. Dealers give no warranty on what they sell.

An apothecary judges drugs better than a goldsmith does, and a jeweller judges pearls. A practised dealer has already steeped most of the sound stones in the shop. An untried stone on that shelf is more often bad than one held by someone who does not know the trade. Stock turns over, and every few days a new piece comes to one of the dealers.

A shop cannot pay for a great piece. In **Trade** choose **Send to be sold** and the shop sends it to a buyer who can: a bezoar to a great lord inland, a pearl to a court of Asia, ambergris to the China trade. The shop keeps fifteen silver in the hundred. The answer comes six days later. That buyer has the piece tried before paying, so it sells for what it is.

Now and then a find is heavy enough to be kept apart from the common run. This happens about once in sixteen finds of bezoar or ambergris and once in eighty of pearl. The piece appears under **Examine** the next time you open private trade. **Examine** also gives a measure from the books for a piece of that kind and weight.

Pieces are drawn by rule from the traveler’s seed. None is written by hand. Each has its own portrait, drawn from its record, and each trial is shown as it is made: the balance settling, breath turned aside or passing through, the water clouding, the bodkin skidding or sinking in. A pearl is shown in shade until it has been held to the light.

Goods, money, evidence and reputation carry between visits. In **Trade** you can use a posted price, settle an offer or advance a day. A spoken offer can also be answered in your own words. A pledge reserves the other party’s stock until the stated day. Signed pledges travel with your save. A broken promise can cost you another buyer’s trust. Local news travels immediately. Letters take four game days between the original three ports. Mail on the wider network takes longer with distance. Merchants trade with one another as the days pass. These timings, prices, households, objects and letters are invented for play. The story has no required buyer or final sale.

### Live dialogue

Use a server-side `OPENAI_API_KEY` in `.env.local` for development, or the same environment variable in the Vercel project. Restart Vite after editing the environment. Use `MONSOON_MODEL` to override `gpt-6-luna` with a compatible Responses API model. Keep secrets out of Vite’s client variables. An optional `MONSOON_PLAY_CODE` prompts players for a separate shared code. Before sharing a paid deployment, protect the preview or set a code and configure project spending limits. The built-in request limits apply per running process.

Sending a line makes one model request. Walking, inspecting, trading at posted prices and passing time make none. A turn sends the words you type, the speaker’s recent exchanges, known evidence, contacts and relevant trade state to OpenAI with storage disabled for the response. Avoid personal information. The browser keeps recent conversations and private notes in local storage. Dialogue and reports can be mistaken. The game validates structured actions and only transfers your goods or silver when you accept. A standalone HTML copy has local trade and examination only.

`npm run test:parley` uses simulated responses for repeatable desktop and touch checks. `npm run test:live` uses the configured key for up to four paid requests with imaginary characters in isolated sessions. Merchants can refuse an offer or choose to keep quiet.

## Controls

| Action | Keyboard and mouse | Standard controller |
|---|---|---|
| Move or steer | WASD | Left stick |
| Look | Drag or arrows | Right stick |
| Face the objective, align at sea | Q | LB |
| Jump or catch a gust. Hold at sea to ease the sheet | Space | A |
| Sprint on foot | Hold Shift | Hold the left stick button |
| Roll or creep. In the air over water, tuck and open out | X or hold C | B or hold LT |
| Swing staff or change sail trim | F | X |
| Give the first or second order to the crew, under sail | 1 or 2 | D-pad left or right |
| Sailing orders and shipwright | V or the ship button | — |
| Catch a cargo hoist | R | Y |
| Interact, trade, land or board | E | RB |
| Chart | M | View |
| House book | J | Pause menu |
| Enter a house or talk | E | RB |
| Leave a house or surface | R | Y |
| Cabinet | B | Pause menu |
| Outfit | G | Pause menu |
| Sit and rest | T, or stand still for ten seconds | Stand still for ten seconds |
| Answer a buyer | 1, 2 or 3 | D-pad and A |
| Pause | Escape | Menu |

On touch screens tap Run to toggle sprinting. Use the stick, drag the view, and tap the action buttons. On the character screen use the arrows to change travelers. With a controller use the directional pad, A to continue and Y to start fresh.

## Old Goa

Open [Old Goa from the Mandovi](http://127.0.0.1:5178/?practice=goa) or choose **Explore the wilds → Old Goa**. The outing uses a temporary copy of the world and leaves both voyage saves alone. The same waterfront and streets are in the trading and campaign modes.

- Press **Z** or choose **Menu → Lookout** in Windrose to pull back or return. In Classic, tap the landscape icon. Scroll the wheel, pinch with two fingers or use **−** and **+** for intermediate views. Drag to turn the camera.
- Tap a building label to inspect it. Use the arrows to visit the other sites. During a close inspection the voyage clock stops. **Overview** or Escape returns to the skyline.
- At the helm, press Q to align with the channel, W to sail, and E when you reach the quay. Walk through the arch to the market and follow the paved street south. The new buildings have solid exteriors. The original households still have playable interiors.
- Run `npm run test:goa` for the route, save migration, camera, landmark and touch tests. Browser captures are in `playtests/goa` and `playtests/goa-phone`. Each phone view also checks draw calls and triangle counts. Measure frame rates separately on the target device.

The seven church sites use [UNESCO's recorded coordinates](https://whc.unesco.org/document/164616#page=1) at roughly one quarter of the real spacing. I shifted St Cajetan inland to clear the existing hill path. The [river approach and Rua Direita](https://whc.unesco.org/document/126549#page=18) and the [two towers of the Sé before 1776](https://www.goa.gov.in/places/se-cathedral-churche/) inform the design. The river bends, island outlines, building dimensions, house plots and street details are artistic interpretations. The generator uses a fixed seed so a player can return to the same street. The local chart points north up. In the engine's Goa coordinate system, west is positive X and north is positive Z.

## Expeditions

Choose **Expeditions** on the title screen for practice or open [the three commissions](http://127.0.0.1:5178/?practice=expeditions) on the local server. During a voyage, press **M → Expeditions** to join at your port or mark another agent’s striped awning. The dispatch book shows a plan of the working district, with the route to your destination marked in red.

- **M** or **J** opens the book. Select a stop to walk there. **Q** starts or stops the guide. Steer with **WASD**, turn by dragging or using the arrows and press **Space** for a short run. **E** starts work and **R** returns to port.
- At Mannar, salvage parcels in a series of breath-hold dives. In Goa, split samples of pepper and weigh the evidence for adulteration. At Lahari Bandar, use bearings and depth soundings to plot a course. Each commission includes all three assignments. **H** offers help and **R** retries the current activity.
- Take the three results to the counting house. Negotiate a packing fee or go straight to the market. The local agent can consign chank shells, black pepper or Thatta cloth. Loading costs nothing up front. The shipper collects the agreed sum at the foreign sale. A lot returned at its home market restores the order.
- Local requests include a missing possession, a dispatch due before the boat leaves and a disputed bill. Read both documents before settling the account. Complete all three requests to earn a pilot’s help on an express passage. Open **Quayside talk** to compare the night watch’s story with accounts from the stores and clerks.
- Leaving keeps your finished work. Pick up a fresh dispatch if you left during a timed run. Taking another commission replaces that district’s unfinished requests. Older saved expeditions retain their station progress and silver. A previously earned ray becomes a pilot introduction.

### Historical setting

The three districts are fictional reconstructions for play. The people, stories, sample classifications, cargo quantities, prices, routes, agreements and sailing times are invented. Local experts helped assess oyster beds in the [Gulf of Mannar](https://www.academia.edu/42825971/Noble_Harvest_from_the_Sea_Managing_the_Pearl_Fishery_of_Mannar_1500_1925). The Mannar story concerns preparations for an inspection and makes no assumption about the size of a fishery in 1679. The [Goa archives](https://www.tamildigitallibrary.in/admin/assets/book/TVA_BOK_0013666_Fourth_centenary_volume_of_Goa_Archives.pdf#page=39) describe the customs records that inspired the disputes. A [seventeenth-century account of Lahari Bandar](https://library-sindhi-sp-2020.s3.us-east-2.amazonaws.com/files/Sind_Through_The_Centuries-Hamida_Khuhro-1981-cs.pdf#page=139) describes transferring cargo from visiting ships to smaller boats for Thatta.

Run `npm test` for the game rules. With Vite on port 5178, run `node tests/caverns.mjs` and add `--phone` for touch. The test uses the controls for each assignment and stages the walks. `node tests/cave-requests.mjs` runs the guide through the three side jobs. `node tests/expedition-trade.mjs` checks the awnings, freight orders and sale controls using staged arrivals at each port.

## Sailing off Mannar

Open [the boat off Mannar](http://127.0.0.1:5178/?practice=sail) for an outing that leaves your saved voyage alone. Hold W to sail and use A and D to steer, or push the touch stick forward and to either side. Keep the sandy spit to starboard as you pass the reef.

The Light preset keeps the moving swells, foam, spray and shadows from buildings and trees. Balanced and Fine add reflections of the scene in the water, contact shadows and a soft glow around highlights.

## Shell beach

Walk into the surf from any of the three coasts. Your pace slows as the water rises, then you start swimming. Stop moving to tread water. Hold Shift to swim faster, tap Space for a kick, or press Q to face the nearest shore. On touch, keep the stick down as you enter the sea. The buttons change to Fast, Kick, Shore and Board. Use E alongside your own boat to climb aboard.

Swimming stays within the coastal shallows, up to about 18 paces beyond the waterline. Use your boat for crossings. The oyster bank still has its own dive controls and air supply.

For a quick try, choose **Explore the wilds → Mannar · Shell beach** from the title or open [Shell beach](http://127.0.0.1:5178/?practice=beach). This outing leaves your saved voyage untouched. Walk over five shells to earn a pearl.

## Merchant voyage

Choose a traveler and **Merchant voyage** at the title, or open [Mannar market](http://127.0.0.1:5178/?practice=trade). You start with 96 silver. The same trade routes and settlements are open in the main adventure. There you can take a lot on consignment when you lack the silver to buy it. The buyer deducts its cost plus five silver when you sell.

1. Try one lot of seed pearls and two of coir for 78 silver. A bid is the price for the **next** lot. Repeats fetch less and goods recently sold in volume can be cheaper on the next visit. Return the last purchase at the same stall to change the mix.
2. Choose **Walk to the pier** and follow the diamond. Press E to board, Q to line up and W to sail. Steer with A and D. Catch the drifting striped casks for provisions, speed and silver. Collect all three for 18 silver total. They reset on a new passage.
3. In deep water compare the two offers on the chart. The convoy takes longer and deducts a fee from freight sales. Express lets you race for a premium, take shelter or spend a local pilot's favor. The line on the chart shows the crossing. Skip the animation at any time. The game saves your choice before it spends provisions.
4. Steer between the flags. Each clean pass earns three silver at the pier and refreshes Gust. An express race needs two marks and a landing within 22 seconds. A missed race still lets you sell the cargo. A squall, illness or pursuer changes the approach and which stores you risk.
5. Press E near the harbor and visit the striped stall. Sell your imports and take printed cotton or cordials back to Mannar. The first return sale expands your hold to four lots. Restock at the market or call at a repair yard before heading out again.

Open M or tap the chart to mark a side trip. Follow the channel, land with E, find the keeper by the tall pennant, then return to your boat at the beach. Mannar has a diving camp, a shell workshop and a salt landing. At the camp you can gather baskets or dive for five oysters and surface with R. Goa has a ferry chapel, a rice embankment with tidal gates, and a boatyard. Each keeper pays once per passage. A diver or ferryman can supply a pilot. The fish curer and boatbuilder can restore your hull and provisions.

The outposts, prices, hazards and travel times are fictional. The regional charts use local distances. The ocean chart uses a simplified Natural Earth coastline from the Spice Voyager atlas. Old saves on shore move to the new chart. A ship stranded by the revised Goa shoreline resumes in the channel with its cargo. An older save at sea resumes near the departure pier and drops any unfinished timed charter.

### Testing the route

Run `npm run test:trade` with Chrome installed. The movement tests steer from the piers to six settlements, do the work and sail back to open water. The seeded merchant pilot completes both legs, including landings and sales. The two browser passes check desktop and touch interactions, save recovery at sea, the main save slot and the optional dive. They write screenshots to `playtests/market` and `playtests/market-phone`. Browser movement uses simulated input through the normal game tick. The six visual inspections at the end of each browser run position the player directly in front of the keeper.

## A season at sea

Choose **Sailing practice** at the title to borrow a boat and 90 silver. The practice session ends when you return to the title. For a permanent voyage choose **Begin voyage** or **Continue**, then press V outdoors or tap the ship. Your ship, supplies, log, unclaimed cargo, charters and records belong to the current save.

The charter circuit runs from Mannar to Goa, Goa to Sindh and Sindh to Mannar. Each departure offers a five-flag coastal run for 44 silver and a nine-flag offshore run for 114. Picking a charter takes you straight to sea. Use the ordinary piers for free navigation. The charter clock runs at sea. Passing the deadline costs the 25 silver time bonus. You still get paid when you finish. Aim through the middle of successive gates to stack clean passes and recharge Gust. Q or Look aligns you with the next flag. Land at the destination after the last flag to collect payment.

Each watch lasts part of a compressed day. Watch the water, food and hull bars. Full sail suits cruising. Reef for tighter turns, to catch rain, or to fish with the stern net. Press for more speed at a higher cost in water and hull damage in a squall. Above four knots under full or pressed sail, time Gust for the green end of the crest meter. Consecutive catches extend the burst and can add up to 25 silver per charter. Halfway through, decide whether to spend five seconds filling the hold, repair and take a little water, or give up 20 food and 20 water for extra freight.

If food, water or hull reaches zero you die at sea. You restart at the last departure port with full stores and lose the current charter and 22% of your silver rounded up. Equipment and discoveries survive. Stocking up ashore costs 12 silver. The shipwright offers two sail upgrades, a tiller, water jars, a fishing net and hull braces. Dyes and pennants are free.

## Inland houses

Choose **Explore the wilds → Hinterland houses** at the title to try a village. Use the same list from the voyage chart to track a house and keep your rewards. Each lies on the road between the lookout and the outer route. Speak to the keeper under the striped shade. Rest for free, take a job, carry panniers to another keeper, or ride back to the port. The well refills water. Local work pays 18 silver plus food once per house between successful charters. A consignment pays 65 silver. Deliver to all three keepers to unlock free port provisioning.

The places and people are fictional. Mannar’s nets and shell mound draw on [archaeology of pearl fishing on the Gulf of Mannar](https://link.springer.com/article/10.1007/s10761-024-00739-5). The Goan sluice and bunds draw on the [University of Goa account of khazan management](https://irgu.unigoa.ac.in/drs/bitstream/handle/unigoa/3292/Seminar_Hist_Agricult_Goa_Dept_History_Goa_Univ_2004.pdf#page=4). The caravanserai combines a fictional roadside courtyard with the [documented caravan traffic from Lahori Bandar](https://library-sindhi-sp-2020.s3.us-east-2.amazonaws.com/files/Sindh_Studies_Educational_and_Archeological-Dr_N_A_Baloch-2012-cs.pdf#page=364). The landscape compresses lowland farms and delta trade routes into walking distance of high ground. The charter flags, course lengths, time, rewards and survival rules are game inventions.

## Rooftops and outfits

Choose **Explore the wilds → Mannar · Roof run** at the title to practice outside the bookkeeper’s house. This is a temporary outing. To keep the silver and gear, start or continue a voyage and approach a house.

- Hold Shift as you move to sprint. Jump at speed for a longer leap. Push back or steer to change your landing. Running shoes make both gaits faster.
- Press F again during the recovery to chain a return swing and a stronger third hit. Running strikes also hit harder. Clay jars shatter on the first hit, wooden crates take two ordinary hits and casks take three. A chain of three breaks pays 15 silver once per port. Each break gives you four seconds to find the next.
- Lift a loose jar or fruit with E, turn to aim and press E again. A thrown jar breaks on impact. The ball and the stack of three pots have their own rules.
- Nearby pedestrians recoil and scatter. Wild pigs and goats lose health, flee and recover after 14 seconds. Depleting their health can replace five points of missing provisions. The tracked goat in Sindh can yield a bezoar after you have followed its trail.
- Look at a wall and press Space to climb. Let go of W to hang. Move along the eave with A and D, pull up with W or Space, or drop with X. Turn the camera away from the house and press Space to spring off. Press X just before landing to roll. Timing it in the last 0.15 seconds gives you a short burst of speed, including after a vault or roof leap.
- For a race, choose **Explore the wilds → Mannar · Kite chase** on the title screen or in the chart at Mannar. Hold W or push the stick forward, then jump between the pennants. Amber is safe. Green gives you a faster leap and a burst on landing. Race the turquoise kite to beat your best time. In a voyage your first finish pays three pearls and a faster run pays one. Title practice leaves the saved voyage untouched.
- On a roof, move toward a neighboring building. Press Q to line up a jump when a roof is in reach, then Space to cross. Two different roofs unlock runner’s shoes. The original six homes in Mannar, four in Goa and three in Sindh still pay 12 silver each on the first visit. Generated houses in Goa and the nine additional ports count toward the shoes and jump chains. Bespoke monuments and towers are outside the route.
- Let go at a sprint, or turn back sharply, and the captain skids to a stop. Wet ground and a longer run make a longer slide. Nobody skids near a drop.
- Run into a large field boulder to see the impact response. Face the boulder and press Space when the vault prompt appears. Small stones are scenery.
- Press G to preview clothes, headwear, footwear and equipment. Turn the model with the arrows. Only **Wear** or **Buy** changes your kit. Each tab equips one piece. The angarkha speeds up climbs. The pilot’s coat shortens the wait between gusts. The waistcoat raises selling prices. Footwear changes running, jumping or roll recovery.
- Ask a host about a longer line to get the coir rope. Equipping it extends grapple reach by four paces. For the oyster beds, switch to the diver’s kit before the dive to raise air time from 24 to 34 seconds. Try the lantern outside with Moon indigo in Settings.

The portable lamp, rewards and clothing bonuses are game inventions. Conversations use animated gestures and expressions with written dialogue.

### Falls and dives

You can jump off any roof or cliff. A prompt at the edge gives the height and says whether there is water below and whether it is deep enough to dive.

- A drop of up to 5 metres does no harm. Beyond that each metre costs about 17 health, so a fall of 11 metres kills. Press X just before landing to roll. A roll is safe to about 6 metres and costs 11 health a metre after that.
- Losing 8 health or more in a fall leaves a limp for up to 45 seconds. You cannot sprint and your jumps are lower.
- Over deep water, move and jump to dive head first, or jump from a stand to go in feet first. A clean dive is safe to about 13 metres and a feet-first jump to about 16. Landing flat hurts from under 3 metres.
- In the air, press X to tuck and turn over, and X again to open out. Open out late and you land flat.
- Shallow water does not stop a dive. Striking the bottom hurts more head first than feet first.
- A high, clean dive counts as a kind of help towards your name in that port. The game keeps your best dive in each port.

A long fall is shown from the side. A fatal one ends on the game over page, and you resume at the last landing.

## Explore the wilds

From the title choose **Explore the wilds** to start a temporary outing. Leaving the outing discards progress and preserves your voyage. On a regular voyage choose **M → Explore the wilds** to track a trail and keep your finds. Q turns the camera toward the goal. Follow the dirt road around obstacles. Turn toward a timber hoist and press R to swing up. A timed jump in midair can earn a pearl once per region, shared with the port tower.

- In Mannar follow the track through the palms to the fire. Beyond the cart, turn toward the sea on the right to find the flamingos. Walk over shells on the wet sand. Every fifth shell earns a pearl.
- In Goa the opening view faces the lower falls. Approach the water and use R to reach the shelf above it. Q points back to the shepherd. A second cascade lies beyond the cave.
- In Sindh follow the ibex up the ledges, or take the winding track through the rocks. The shepherd is behind the starting point of the outing.

Press E near the shepherd and pursue the bandit carrying the wool. Press E again when you catch up to challenge the gang. Each coast has two rounds with a different lineup. Win 35 silver, return the wool for another 30 and use the key at the chest. Reach the red pennant to finish. On remote beaches press E to land, then reboard at the same spot marked in cyan or use the town pier. Hover over a modeled tree or tap it to see its name and field note. Ground cover is decorative.

### Beyond the lookouts

There are three longer routes past the red pennants. Walk the salt pans in Mannar, cross the flooded terraces in Goa, or pass through the sandstone arches in Sindh. Look for a chest at the far end of each route. On a regular voyage each pays 45 silver and a pearl once. Choose **Explore the wilds → Beyond the lookouts** from the title to sample these places without changing a save. The paths and landmarks are invented for the game.

## The square

Choose Begin voyage. At the starting position, press E to pick up the woven ball, Q to line up with the red pots, then E to throw. The arc shows the flight before any bounce. Try different distances and jump before throwing. The first clean sweep at each port wins a pearl. Your longest successful throw at that port is saved. This challenge is invented.

Push through the crates to the left, run into a passerby, or nudge the glazed jars beside a household rug. Loose objects roll, bounce, topple and make impact sounds. The physics simulation covers the current street or room. Props return to their starting positions when the area is rebuilt or the game is loaded. Furniture, buildings and goods on display stay fixed. Trees and decorative details are scenery.

## Households and deliveries

On a fresh start choose **Visit the diving family** for a shortcut to Mari's house. On an existing voyage, use J and choose a household. The diamond guides you to its door. Walk over and use E. Each port has a shared workshop tradition. Residents have their own dialogue, interiors and notes. Walk to the left table for work or the book on the right for a piece of local history. Use R to step outside. The house book keeps every discovery. Three, seven and fourteen notes each earn 50 silver.

- At Mannar swim with WASD, turn by dragging, dash with Space and use Q to face the closest remaining oyster. Four catches less than 2.2 seconds apart win a pearl and refresh the dash. Surface with R before 24 seconds elapse to keep the basket. A twelve-shell haul doubles the wage.
- In Goa move the white marks to the top of the pierced case. Each ring also turns its immediate larger neighbour. Use the controls or the arrow keys. Eight moves or fewer earn double.
- In Sindh press the printed blocks to match the sample. Each impression flips the selected square and its horizontal and vertical neighbours. Use the pointer or arrows and Space. Seven moves or fewer earn double. A hint works from the current pattern, even after a wrong move.
- Completing work pays for labour and assigns a delivery if you have none. Follow the route from the receipt, chart or house book. You can work again without losing a parcel. Speak to the recipient in the destination house. Delivery within 55 seconds earns 40 extra silver. A late parcel still pays. The arrow at sea points downwind. When a squall strikes, use a gust while running downwind for a faster recharge and an extra 20 on your current delivery, once per parcel.

The save stores the room, notes, parcel, completed work and time. Reloading during a dive or puzzle puts you back in the house before that attempt. This avoids losing a timed challenge while the game is closed. Departure and arrival times count only during play. The best dive belongs to the current voyage.

## First crossing

1. At the scales in Mannar use F to slide the weight until the beam is level. Press E to lock it. Use R to swing up to the tower and take the cinnamon. Press Jump when the pointer is in the green band to catch a bonus pearl. Each tower has one. At the striped awning, sell it or keep it for the premium market. Spend 55 silver on a sail upgrade. Kit's fare counts cumulative sales, so upgrades do not set him back.
2. Use F by the chequered flag on the western beach for a 22-second pearl run. Jump to each illuminated pillar. Use E to leave or use F at the flag again after a miss.
3. Board at the pier. Hold forward, steer, and cross the chevrons for a gust. Follow the whale through four stretches, then pick up the floating ambergris. The chart lets you change course whenever you want.
4. Ask Bento in Goa about a letter. Use the staff to turn the western mirror east and the other north. Grapple the tower, then return the letter for bark.
5. In Sindh follow three sets of tracks. The third is on high ground. Approach slowly or stand still until the wild goat returns. The hunt resolves offscreen.
6. Finish the character's goal or keep trading. Sell cinnamon, ambergris, bark and bezoar to record a crossing time. Time pauses in menus.

## Evidence and invention

The real Robert Knox escaped in 1679 after prolonged captivity in the kingdom of Kandy. Kit Ward is a fictional English sailor who has already reached Mannar. The game begins with his attempt to pay for passage. See the [account of Knox and his escape](https://ignca.gov.in/Asi_data/24880.pdf#page=30). Dewi, a pilot from Makassar, Inês, a Goan apothecary of Portuguese descent, and Father Bento are invented.

The three regions compress distant coasts and inland journeys. Their outlines, caves and waterfalls are invented. The hills stand for a trip inland in what is now Pakistan. The [Gazetteer of Sind](https://drpathan.com/wp-content/uploads/2025/03/TheGazetteerofWestPakistan-SIND_01.pdf#page=83) places wild goats in the Kirthar range. Treat the hunt's guaranteed bezoar as a game reward. The in-game cabinet draws on the entry for Garcia da Orta, dialogue 45, in the local `EarlyModernDrugExplorer/data_src/voices/bezoar.json` and its [source reference](https://archive.org/details/coloquiosdossimp02ortauoft/page/n239/mode/1up).

Ambergris can drift for long periods. The [Natural History Museum](https://www.nhm.ac.uk/discover/what-is-ambergris.html) explains its relation to sperm whales. Following the whale straight to a find is fictional. The Jesuit is from Bahia. The bark is Andean. For the uncertainties around its history see [What Historical Records Teach Us about the Discovery of Quinine](https://pubmed.ncbi.nlm.nih.gov/36410328/). Prices, buildings, tools, incentives and puzzle machinery are designed for play.

The buildings, boats and districts are interpretations. The stake nets draw on a [Sri Lankan coastal assessment](https://fisheries.gov.lk/web/images/NewsAlert/Final-SEA-Report-_SEA-for-Coastal-Aquaculture-NP_compressed-compressed.pdf#page=153). For the college façade see the [monuments of Old Goa](https://www.nma.gov.in/showfile.php?lang=2&level=2&lid=2012&ls_id=1624&nma_type=0#page=31). The dry scrub and thorn trees reflect a [Kirthar habitat study](https://pakbs.org/pjbot/papers/1767766703.pdf#page=7). Modern ecological reports give context for a landscape. They cannot establish what an individual port looked like in 1679.

### Squalls and the ship's company

At sea a squall is a place. Watch for the dark cloud and its rain, the mark on the round chart and the lookout's call. The gust front ahead of the rain gives a fast run if you take it from astern and lays the ship over if it catches her on the beam under full sail. Reef under the cloud to fill the water jars. Behind the squall the air is light for a while. Crew aboard on a Merchant voyage each take one order for a short spell: keys 1 and 2, the buttons at the lower right, or the D-pad. **Settings → Shake on impact** sets the camera shake and the brief pause on a heavy blow to Full, Gentle or Off. It starts Off when the system asks for reduced motion.

A gust on the beam heels the ship, and a heel gauge appears with the first weight of wind. There are three answers. Hold Space, the Gust button or the A button on a gamepad to let the sheet fly: the sail shakes, the wind spills and she slows to half speed. Bear away so the wind comes from astern. Or reef before the cloud arrives, since a reefed ship is not laid over. Pressing on makes the heel half as bad again, and a topman tending the sheet takes about a fifth off it. If the gauge fills she capsizes and is lost with her cargo. You go into the water with a spar and swim for the nearest land. Strength starts lower if you are hurt or the ship was short of food or water, and the game ends if it runs out before you reach the shore. If you land, the wreck is towed to the landing with 20 hull and little food or water left. With the sun behind you a rainbow stands in the rain.

Squalls are rain cells that drift across the sea. Each has a gust front ahead of the rain, wind that blows out of the cloud the way it is travelling, and light airs behind it. They cross the sea at about 13 units a second, and at a sixth of that pace while you are ashore. They travel about 30 degrees to the right of the surface wind north of the equator and to the left south of it. This follows modern accounts of tropical squalls for sailors: [Practical Sailor](https://www.practical-sailor.com/blog/squall-tactics-for-sailors), [Yachting World](https://www.yachtingworld.com/cruising/squalls-and-gusts-how-to-predict-and-cope-with-them-131625) and [Sail Magazine](https://www.sailmagazine.com/cruising/squall-strategies). William Dampier's _Discourse of Trade-Winds_ (1699) describes wind coming "fresh out of the Clouds" ([scan](https://archive.org/details/cihm_34673)). Thunder is delayed by the distance to the stroke at 343 metres a second, taking one world unit as 2.5 metres. The cells are far smaller and shorter-lived than real ones, and the ship makes way to windward more easily than a real lateen-rigged trader would.

Each order to the crew is a duty recorded for that post. The A'in-i Akbari (c. 1595), book 2, a'in 26, lists twelve classes in a ship's company. The wording used here is the translation quoted in Radhakumud Mookerji, [_Indian Shipping_](https://archive.org/details/indianshippinghi00mookrich) (1912), pp. 207–208: the mu'allim who knew the soundings and guided the ship, the lookout who gave notice from the masthead of land, a ship or a rising storm, the clerk who kept the accounts and served out water, the storekeeper, the gunners, and seamen who set and furled the sails and stopped leaks. John Smith's [_A Sea Grammar_](https://archive.org/details/bim_early-english-books-1475-1640_a-sea-grammar-_smith-john-governor-of_1627) (1627), chapter 8, gives the English counterparts. The crew speak in plain English with "larboard" for the left side. Durations, rest times and the size of each effect are invented for play.

Capsizing follows Smith's chapters 9 and 11. Chapter 9 gives the order: "when we say, let fly the sheats, then they let go amaine, which commonly is in some gust". Chapter 11 defines the danger: "To overset or overthrow a ship, is by bearing too much saile you bring her Keele upwards". Chapter 9 also has "Beare up is to bring the ship to goe large or before the wind". These are read from the archive.org text of the 1627 edition, which is machine-read and garbled in places, with the long s and u/v modernised. Check them against the page images before quoting them elsewhere. How fast the ship goes over, the spar and how long a swimmer lasts are invented for play.

The rainbow is placed by its geometry. The primary bow is about 42 degrees from the point opposite the sun with red on the outside. A fainter second bow is at about 51 degrees with the colours reversed. Both show only by day and only along lines of sight that pass through rain below the cloud base. Where the sun is high, as on the Goa coast, the bow is at or below the horizon.

### Plants and wildlife

The [Mannar vegetation survey](https://www.asesg.org/PDFfiles/Gajah/24-19-Wijeyamohan.pdf#page=3) informed the palmyra and coconut stands. The [Mannar development plan](https://www.uda.gov.lk/attachments/dev-plans-2021-2030/Mannar%20Development%20Plan%20-%20English.pdf#page=59) describes the Vankalai wetlands and visiting greater flamingos. The story about mariners releasing pigs, the shepherds and the thefts are fictional.

The [Goa Forest Department](https://www.forest.goa.gov.in/forest-types) lists mango and screw pine. The [Sindh Forest Department](https://sindhforests.gov.pk/page-funna-and-flora) describes the habitat of the Sindh ibex and lists babul and kandi. The game places the western hills within walking distance of the delta. These are modern ecological references.

### Households and objects

The Dutch administration of the [Mannar pearl fishery](https://files.core.ac.uk/download/pdf/219377928.pdf#page=118) and [accounts of divers and boat crews](https://www.tnhc.org.in/docs/proceedings/Thirunelveli-1998.pdf#page=145) inform Mari's household. The game invents an accessible oyster bank. It makes no claim that a commercial harvest took place there in 1679. The timer, visible pearls and rewards are arcade rules.

The Metropolitan Museum holds a [seventeenth-century Goa stone in a pierced case](https://www.metmuseum.org/art/collection/search/452963). Its [acquisition bulletin](https://resources.metmuseum.org/resources/metpublications/pdf/Recent_Acquisitions_A_Selection_2004_2005_The_Metropolitan_Museum_of_Art_Bulletin_v_63_no_2_Fall_2005.pdf#page=11) describes the Jesuit manufacture of artificial bezoars. Players can ship one separately from the natural stone. The rotating mechanism is invented.

The rules for single pieces follow two books. [Garcia da Orta’s *Colóquios*](https://archive.org/details/coloquiosdossimp02ortauoft/page/n239/mode/1up) (Goa, 1563; Ficalho’s edition, vol. 2, pp. 232–233) says that great lords prize the very large bezoars. It reports the test of squeezing a stone in the hand and blowing on it, which Orta credits to Muslim merchants. On [ambergris](https://archive.org/details/coloquiosdossimp01ortauoft/page/n81/mode/1up) (vol. 1, pp. 50–52) he says the best is greyish or veined and light in weight, that a pin pushed into a good piece brings out oil, that black is poor, that a very white piece must be mixed with gypsum, and that an ounce is worth more in a larger piece, as with precious stones. [Tavernier’s *Six Voyages*](https://archive.org/details/sixvoyagesofjohn00tave/page/n481/mode/1up) (Phillips’s translation, London, 1678, Part II, Travels in India, Book II, p. 154) describes bezoars enlarged with a paste of gum, the trial by the balance and warm water and the trial by a red-hot bodkin. He says bezoar rises in price as diamonds do. His rule for diamonds multiplies the square of the carats by the price of one carat ([Ball’s translation](https://archive.org/details/travelsinindia02tave), 1889, vol. 2, pp. 95–97). His prices for a bezoar of one ounce and for one of four and a half ounces fit that rule closely (pp. 147–148). He prints the table by which the Portuguese in India sold pearls by *chegos* (p. 122), and the game prices pearls from it. He also says the pearls of Manar are the best for water and roundness and seldom pass three or four carats (pp. 111, 115), and that the kings and great nobles of Asia pay more for pearls than Europe does (p. 113).

The difference between a seller’s word and a warranty follows the English case of [Chandelor v Lopus](https://en.wikipedia.org/wiki/Chandelor_v_Lopus) (1603). A goldsmith sold a stone as a bezoar for £100. It was not one, and the buyer had no remedy because the seller had affirmed it without warranting it. The game uses that distinction in Goa as its own rule. The case was read from modern summaries, which differ on its later history. The report itself was not read.

Orta’s own large bezoar was sold for him in Portugal by an agent, which is the model for sending a piece to be sold. The three destinations come from Orta’s great lords, Tavernier’s courts of Asia and the catty of ambergris that Orta says was sold in China. The agent’s share and the six days are the game’s. The game also adds the odds of each fraud, the silver prices, the ten silver to the chego, the day that steeping takes, the tenth of its price a stone loses to a scorch, how much a buyer takes off for an untried stone, how soon a buyer steeps one, the terms of a warranty, the share of sound stones a practised dealer has already steeped, how often new stock arrives and how often a find is large. Orta gives no figure for ambergris, so its price rises by the power of one and a half. The heaviest bezoar is Tavernier’s stone of four and a half ounces. The heaviest pearl is twelve carats, the weight Tavernier gives for the Prince of Muscat’s. Ambergris stops at twenty ounces, the catty that Orta prices. Both authors report far larger masses. No hot-needle test for ambergris was found in a source of this period, so the game has none. Holding a pearl to the light is the game’s way of showing its water and shape. Tavernier describes judging stones by daylight in Europe and by lamplight in India (p. 75). The measures shown under **Examine** give weights and prices as the two books print them, in francs from Ball’s translation and livres from Phillips’s. The page references to Ball’s translation were read from machine-read text and should be checked against the scan.

The Sindh landing represents Lahari Bandar. The [history of Sindh in the Mughal Empire](https://sanipanhwar.com/reproducedby/sindh_in_the_mughal_empire_1591_1740-amita_paliwal-2010.pdf#page=100) describes transshipment to Thatta. The [Asiatic Society journal](https://www.asiaticsociety.culture.gov.in/sites/default/files/2026-04/JAS_LXVII_4_2025.pdf#page=52) discusses seventeenth-century Sindh textiles and the Indus trade. The workshop draws on earlier [western Indian block prints](https://www.metmuseum.org/art/collection/search/448530) for colour and technique. No individual home, print or trade route is a documented reconstruction. The pattern changes are puzzle rules.

## Art and sound

Tap the title or press a key to hear the music. Open **Settings** to change the master volume or balance music, effects and ambience. **Follow the voyage** changes the score as you play. Choose a title to keep that piece playing across locations. **The Western Sea · Original** plays the original 32-step theme. The music checkbox silences the score while leaving the world audible. Audio settings carry over to the next session.

| Setting | Music |
|---|---|
| Title | The Western Sea · Original |
| Mannar, Goa and Sindh | The Pearl Fishers, Bells of Goa and The Indigo Road |
| At sea and in a squall | Beyond the Breakers and Black Rain |
| Households and the oyster bank | By Lamplight and Glass Tide |
| Inland trails, then rooftops and pursuits | The Inland Path and Over the Eaves |
| Voyage endings | Homeward |

The new compositions use individual notes and percussion hits from [VS Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) and the [Versilian Community Sample Library](https://github.com/sgossner/VCSL). Both are CC0. The trimmed and tuned samples share one local file, `public/art/instruments.mp3`. The recording credits and source paths are in `public/art/instruments.txt`. The music is an original score for the fictional voyage.

Settings change the interface and the world separately. The five skins are Lacquer & gold, Silk & coral, Vellum & ink, Jade & pearl, and Woodcut. Only Woodcut uses Jacquard 24 for the wordmark and place titles. Choose Cel print for stepped lighting and dark edges or Light graphics to skip reflections and shadow maps. Archivo, Averia Serif Libre, Bodoni Moda, IBM Plex Mono, Jacquard 24 and Teko came from Fontsource. EB Garamond and Bricolage Grotesque serve the Helm interface. Licenses accompany the fonts in `public/art`.


Sand is generated from seeded grain and shell fragments in `sand.js`. The terrain shader adds dampness, ripples and footprints. The old sand image remains in the source art folder and is excluded from the offline build. Imagegen supplied material sheets and a transparent foliage image for other surfaces, including teak, plaster, tile, masonry, grass, clay, rock, cane, linen, madder, ajrak and leaves. The textile patterns are interpretations for this fictional setting. Surface texture coordinates are baked into batched geometry. A shared set of material maps supplies colour and relief. The game makes no calls to an image service.

The people, animation rigs, vessels, animals, port architecture, props, skies, waves and shaders are generated locally from the meshes and functions in `src`. The cinnamon, pearl, cinchona and bezoar illustrations came from `SpiceVoyager/public/wares`. The surf, sand step and goat call came from `YoungDarwin/public/assets/audio`. The step and bleat were transcoded to mono MP3. Libre Caslon Text and its license came from `Jamesiana-principles/assets/static/fonts`. Web Audio plays the instruments and synthesizes the original theme and chimes. Young Darwin's audio ledger credits [the_toilet_guy](https://freesound.org/people/the_toilet_guy/sounds/255153/) for the surf, [launemax](https://freesound.org/people/launemax/sounds/249933/) for the footsteps and [TheKingOfGeeks360](https://freesound.org/people/TheKingOfGeeks360/sounds/825613/) for the goat. Spice Voyager has no top-level license file. The four icons were supplied through the local project and their separate provenance has not been verified.

## Phone graphics

Touch devices with a coarse primary pointer start on Light. If a previous visit saved another preset, select Light in settings. Light adjusts the render resolution during play and simplifies distant people, buildings, foliage and water. It skips the extra reflection and shadow passes. The water and boat still follow the same swells. Turn the phone sideways for more room around the controls.

## Bandit road

Choose **Bandit road** on the title screen for three practice rounds, or open [practice directly](http://127.0.0.1:5178/?practice=bandits). Move or use an action to start. Your practice score is stored separately from the voyage. During the shepherd’s quest, losing lets you retry or retreat. Reloading mid-fight returns you to the trail.

## Controls

| Action | Keyboard | Controller | Touch |
|---|---|---|---|
| Lock on or release | Q | LB | Lock |
| Switch opponent | E | RB | Next |
| Strike or counter | F | X | Hit |
| Guard | Hold R | Hold Y | Hold Guard |
| Dodge | Space or X | A or B | Dodge |
| Circle or sidestep | A and D | Left stick | Stick |

### Mouse controls

With lock-on active, move the mouse over the opponent. Point high to crack a raised shield and land a second high hit while it is cracked. A low sweep can stagger an opponent in the open. Aim at the center for the usual combo. Move off center to choose a side or flick as you release.

Left click to swing. Hold until the ring turns green and release for a charged swing. The two small markers follow your selected height as the opponent moves. Right click to parry or hold to guard. Middle click toggles lock-on. Scroll to switch opponents. With lock-on off, drag to look around. Outside combat, click a nearby loose object to swing at it, or drag as usual to look around.

Choose **Mouse attacks → Assisted** in Settings or the fight pause menu for automatic swings. F, controller and touch attacks keep their original timing and automatic aim.

A runner darts in and retreats. The shield carrier can turn aside a light strike from the front. Chain three hits or dodge the rush and counter. The captain alternates a double attack with a delayed heavy one.

The amber cue warns of a blockable attack. Tap guard as the border flashes to parry. Holding guard drains the green meter on contact. Three consecutive blocks can break your guard. Red attacks break through it. Dodge sideways or dodge backward with no direction held. A well-timed dodge or parry briefly slows time and opens a counter for triple damage. Press strike during the opening.

The next round restores one health point up to eight. Score comes from hits, chains, counters, opponents beaten, remaining health and time. The practice seed changes the bandits’ timing and circling. A retry keeps the seed.

## Replay a voyage

Start the Vite dev server with `npm run dev -- --host 127.0.0.1 --port 5178` and open [the replay panel](http://127.0.0.1:5178/?lab=0&seed=5). This mode ignores the normal voyage and suppresses storage writes. It is excluded from the production and offline builds. Exit returns to the game.

Select a coastal or offshore crossing, inland trail or lighting study. Change the seed to repeat specific weather. Use `story0`, `story1` or `story2` for a complete voyage as Kit, Dewi or Inês. Each follows the whale, solves the port puzzles and sells the four goods. Use `roofs` for a climb and leap or `kite` for the race. Other routes start with Dewi. The route and seed stay in the URL across reloads. The Squall scene always uses seed 27 to put the storm over the boat. The three lighting studies begin at sea, while the trails start on foot for manual play.

- **Take helm** gives you control mid-run. **Autopilot** resumes steering on a charter and picks fresh provisions halfway through. The pilot uses normal steering, throttle, gust and landing actions. It aims to complete the route and can miss time bonuses.
- **Pause** holds the simulation. **+1** advances one 60 Hz physics tick. Choose quarter, normal, double or quadruple speed. Use normal speed when comparing performance.
- The graph shows the last 120 display intervals. The 95th percentile is in milliseconds. Red bars exceed 33.5 ms. **JSON** exports the seed, settings, flag times and recent samples. Each sample contains display interval in milliseconds, simulation time in seconds, x, z and main-pass draw calls. Fold the panel to see the normal controls.
- The live panel follows browser frame times. The repeatable checks below use a controlled clock for motion and a separate live clock for performance.

## Rapid checks

Run these from the project directory. The browser scripts start a local Vite server on a free port and use installed Chrome unless you specify WebKit.

| Command | What it checks |
|---|---|
| `npm run test:journey -- 5` | Five seeds per character through the last market sale |
| `npm run test:director -- review roofs kite story0 story1 story2 0` | Run the replay panel in Chrome and save screenshots, framing and camera motion in `playtests/review` |
| `npm run test:beach` | Check surface swimming, boarding, jumps, sound and leaving the water on desktop and touch. Run `node tests/beach.mjs --film` for a clip with the effects replayed on the simulation clock. |
| `npm run test:aim` | Test mouse gestures, attack height, guard, aim settings and a complete practice circuit with browser inputs. Use `node tests/mouse-run.mjs --film` to record it. |
| `npm run test:combat` | Compare five strategies in seeded fights, replay in desktop and mobile layouts, check controls, retry and save isolation |
| `node tests/fight-check.mjs reel --film` | Record the [fight replay](http://127.0.0.1:5178/?lab=fight&seed=9) with the HUD at 30 fps in `screenshots/bandit-road.mp4` |
| `npm run test:action` | Check sprint and jump input, then render action sequences in `playtests/action`. Append `-- --film` for a 60 fps video. |
| `npm run test:race` | Check a miss, win, rematch, ghost and saves with desktop and mobile controls |
| `npm run test:sea` | Motion, survival, contracts, a batch of crossings and a short browser timing check |
| `npm run test:crossings -- 8` | Eight seeds per route, with sector times, lowest water and payouts in `playtests/crossings.json` |
| `node tests/tides.mjs` | Fixed views of the three coasts, room and portrait. Add `--phone` to check the Light rendering budgets or `--only=storm,beach` to select outdoor shots. |
| `node tests/tides.mjs --film` | Record three sailing runs with Chrome and ffmpeg. The second and third runs stage rain and sunset. The silent clip goes to `playtests/tides/Monsoon.mp4`. |
| `npm run test:water -- --name=before --frames=96` | Live frame intervals, simulated 120 Hz cadence and five fixed views |
| `npm run test:water -- --name=after --frames=96 --compare=before` | Same test with a side-by-side timing table for the same adapter, viewport and preset |
| `npm run test:water -- --phone --webkit --name=phone` | Touch layout and Light in Playwright WebKit. Set `WEBKIT_PATH` if the executable is outside the default installation. |
| `npm run test:lab` | Live replay controls, a complete crossing and save isolation |

The water check saves `playtests/<name>/timing.json` and PNGs of the harbor, open water, sunset, moonlight and rain. Use `--quick` to skip the PNGs and `--frames=0` to skip live timing. Only use `--baseline` to capture known broken motion before a fix. It skips the movement assertions. Browser errors still fail the run. The report counts calls across render passes. Compare `idleMedianMs` with the median live interval to check browser pacing. Add `--work` to time separate batches of ten frames with a GPU readback after each batch. Frame intervals reflect local workload and display cadence. JS times include rendering submission. They do not measure GPU time. Compare several runs under similar load.

The 60 Hz simulation stores the previous outdoor pose in `presentation.js`. Rendering interpolates the boat, camera, water time and on-foot movement between samples, adding one tick of visual delay. Cuts and room transitions bypass interpolation. `wake.js` records the hull path by distance. `scripts/clouds.mjs` bakes the panoramic cloud light and density texture once with cwebp. The included WebP is ready to use. With the dev server on 5178, `node tests/reel.mjs --swell` records a silent three-shot preview using staged starting points and a fixed 60 fps clock.

## Code and checks

The ship simulation and contracts live in `src/passage.js`. `src/ledger.js` draws the menus, `src/shipyard.js` fits the player’s boat and `src/hamlets.js` loads the inland houses. `tests/passage.test.js` steers each route from dock to dock using game inputs. Run `node tests/captain.mjs` against the dev server to stage shipwright, halfway, death and keeper interactions. Add `--phone --webkit` for a phone-sized WebKit check. Run `node tests/reel.mjs --charter` to capture the silent gameplay preview with scripted starts and camera movements.

With the dev server on port 5178, run `node tests/phone.mjs` to exercise the touch layout in Chrome. Add `--webkit` to use Playwright WebKit. `node tests/budget.mjs` checks resolution, triangles and draw calls for four phone views. These checks do not measure frame rate or heat on an iPhone. `node tests/coves.mjs` captures scenes for visual checks. `node tests/reel.mjs --coasts` records the coastal preview.


- `parkour.js` uses the building plans and rock positions in `field.js` for contact points. `gesture.js` adds arm reach, footing, landing and facial movement to the animation in `people.js`. `kit.js` handles purchases and unlocks. `costume.js` builds garments on demand. `studio.js` frames the fitting room and conversations.
- `tests/parkour.test.js` checks climbing, landing, roof progress, vaulting and equipment. Run `node tests/acrobats.mjs` with the dev server on port 5178 for the browser checks. Run `node tests/reel.mjs --movement` to record a silent 15-second demonstration with staged camera positions, inputs and outfits.

- `coasts.js` supplies terrain heights, shoreline queries and the sea mask. Physics and terrain tiles use the same triangle split. `field.js` handles vegetation, landing sites, shell beds and the trails. `landscape.js` draws terrain and groups plants by species and location. `ranges.js` animates the wildlife and trail encounters.
- `tests/coasts.test.js` checks building clearance, routes, rewards, swinging and remote beach landings. `node tests/wild.mjs` uses the local development server on port 5178 to check the outing, field labels, bookkeeper's doorway and save isolation.

- `world.js` owns the chart, geometry queries, items, goals and saved voyage. `game.js` runs movement, tool actions, quests and trade at 60 simulation steps per second. Game rules can run in Node without WebGL.
- `physics.js` runs the current Cannon rigid-body world, pedestrian routes and throwing challenge. The player has a kinematic body driven by movement inputs. Walkers use upright dynamic bodies. `cargo.js` renders the shared prop models, ground shadows and aiming arc.
- `node tests/square.mjs` verifies the opening throw in Chrome. `node tests/reel.mjs` uses the development server, Chrome and ffmpeg to render a silent 12-second preview at 30 frames per second with staged starting positions. Add `--trails` to record the four outdoor shots in `screenshots/wilds.mp4`.
- `view.js` owns the camera, lighting and animation. `people.js` creates the faces, clothing, joints and procedural movement. `mesh.js` batches static geometry. `land.js`, `ground.js`, `districts.js` and `places.js` create the towns. `vessels.js` samples the waves in `tide.js` at four points on each hull. The same wave parameters drive the sea surface in `ocean.js` and `surf.js`. `finish.js` handles contact shadows, highlights and color on Balanced and Fine.
- `drop.js` works out falls, dives and injuries. `footwork.js` handles skids and balance at an edge. `gait.js` holds the paths of the feet for walking, running and sprinting, and `moves.js` the poses for jumps, dives, rolls, skids and landings. `fallView.js` places the camera for a long fall.
- `solids.js` keeps the drawn shapes of cliffs, rocks and arches, so that walkers and the camera stop at what is on screen. `proud.js` keeps overlapping surfaces apart so that they do not flicker. `dustArt.js` draws dust and froth.
- `households.js` holds residents, objects and indoor collision rules. `work.js` handles tasks, deliveries and puzzle generation. `rooms.js` builds interiors on demand and retains four scenes. `reef.js` supplies the dive environment. `journal.js` draws the house book and puzzle controls. `weather.js` draws rain.
- `score.js` holds the melodies, chords, rhythms and scene choices. `music.js` schedules bars against the Web Audio clock and `instruments.js` plays the notes. `soundscape.js` reads the terrain and game state for `foley.js` and `ambience.js`.
- With the dev server on port 5178, `node tests/audio.mjs` renders each piece in Chrome and checks its levels. `node tests/mix.mjs` checks playback, transitions, mute and suspension in the game. Add `--record` to the mix check to save a short game recording in `/private/tmp/monsoon-mix.webm`.
- `main.js` handles menus, input, frame scheduling, saves and feedback. `chart.js`, `pad.js` and `audio.js` handle the chart, controllers and sound.
- `npm test` drives all three voyages from the starting point with movement inputs, verifies the jumping course, and checks seed consistency, pricing and input behavior.
- `node tests/houses.mjs` and `node tests/firstVisit.mjs` exercise the new areas against the development server on port 5178. The first uses staged positions between gameplay segments. The second starts at Mari’s, walks to the workbench, starts a dive and reloads the room.
- `node tests/production.mjs` starts a temporary preview of the built site. `node tests/portable.mjs` checks the single file with networking disabled. These scripts use Playwright and an installed Chrome.
- `node tests/browser.mjs` expects the development server on port 5178. It uses the development-only scene handle to place a character near encounters, then tests actions through browser input. `inspect.mjs` and `scenes.mjs` capture views for visual review. Chrome screenshots and emulated touch tests do not establish hardware performance, Safari compatibility or physical controller feel.

## Development references

The [Astra example gallery](https://explore.atoms.dev/gallery/gpt-6-3-astra) and [Gemini spaceship demonstration](https://www.youtube.com/watch?v=Edol3PGrQQE) were leads for visual experiments. They do not provide a reproducible performance comparison. More useful practices came from [Codex Modeling Studio](https://developers.openai.com/showcase/codex-modeling-studio) and [OpenAI's frontend testing guide](https://github.com/openai/plugins/blob/main/plugins/build-web-apps/skills/frontend-testing-debugging/SKILL.md). Keep the scene inspectable in development, check changes at real camera angles, and verify gameplay state separately from screenshots.

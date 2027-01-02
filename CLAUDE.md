# Al Muhtarif Taekwondo game

A 3D taekwondo sparring game for a club, played in the browser, mostly on iPhones. The people directing the work are coaches, not programmers: reply in simple Arabic (Gulf dialect if they use it) and do the technical steps for them.

## How it runs
- Plain ES modules and Three.js r170 (`three.module.min.js`). There is no build step: these files are the site.
- The repository is public, and GitHub Pages serves `main` at https://hjh4gjmnrb-debug.github.io/almuhtarif-taekwondo/ : whatever is merged is live for everyone within minutes, so merge only what the coach has approved. A try-out link is a copy of these files on the coach’s own Cloudflare account, open to him only.
- To run it locally, serve this folder over HTTP and open `index.html`. Adding `?test` keeps `window.game` handy for scripted checks.

## Files
| File | What it holds |
| --- | --- |
| `index.html`, `style.css` | Screens, buttons, scoreboard |
| `screen.js` | Keeps the page sideways: turns it by 90 degrees on a phone held upright, loading bar, sizes for the menus (`--H`, `--m`, `--y`) |
| `look.css` | The look of the menus, the scoreboard and the strike buttons, on top of `style.css` |
| `menus.js`, `m_*.webp` | The four menu cards, name cards for athletes and coaches, details, tips. The card pictures are still lifes made in Blender, without people |
| `ph_*.webp` | Faces beside the names of athletes and coaches: drawn portraits given for the game |
| `draw.js` | The renderer: skin, cloth, hair and floor surfaces, light, shadow, the bodies’ meshes. `R.problems` lists what could not be drawn |
| `ink.js` | The anime look: two-tone shade, black lines round people (`line`, `plainFace`), drawn folds from `tex/drawn.webp`, the light on the edges of people (`TK_RIM`), gloss on helmet and vest (`TK_SHINE`, `TK_GLOSS`) and the look of the mats |
| `build.js` | Proportions of the drawn bodies, one set for men and one for women (`buildOf`) |
| `models/`, `tex/`, `*_head.webp`, `cloth*.webp`, `club/` | Generated meshes and pictures for `draw.js` and `arena.js`. Do not edit by hand |
| `career.js`, `made.js`, `heads/` | The career from white belt on, and the player’s own athlete: heads, hair, skin colours |
| `tour.js` | Tournament against the computer |
| `gait.js` | Walking and steps recorded from real people, feet that stay on the floor |
| `app.webmanifest` | Name, icon and sideways full screen when added to the Home Screen |
| `game.js` | Match flow, referee, controls, computer opponent, camera, online play between host and guest |
| `moves.js` | Every kick, punch and combo: timing, reach, points and pose tracks |
| `anim.js`, `mocap.js` | Pose interpolation and recorded human motion |
| `fighter.js` | Bodies, uniforms, protectors, pose solver |
| `corner.js` | The three coaches, coach boxes, water break, head guard scenes |
| `arena.js` | The club hall, the only venue: walls, floor, lights |
| `rules.js` | World Taekwondo rounds, points, fouls |
| `net.js` | Rooms with a 5-digit number: public MQTT relays, then a direct WebRTC line |
| `cup.js`, `cupgame.js` | Online tournament: the draw and shared state (`cup.js`), waiting room, bracket, watching and podium (`cupgame.js`) |
| `medals.js`, `club/medal*.webp` | The club’s medal in gold, silver and bronze on a red ribbon, for the podium |
| `port_*.webp`, `k_*.webp` | Small heads on the scoreboard and the strike buttons: pictures of the game's own 3D models, not photos. Make them again if a likeness changes |
| `sound.js`, `samples.js` | Sounds: music in the menus and between rounds, only the crowd while a round is on |
| `music.mp3`, `crowd.mp3`, `cheer*.mp3` | Longer sounds. `SOUNDS.md` lists their sources; add only original or public domain sound |
| `athlete.js` | Generated body data. Do not edit by hand |

## Rules for changes
- `git pull` before starting: more than one person changes this game.
- Make small commits on a branch, test, then merge to `main` when the coach says it is ready.
- The game is in landscape and in English only. The scoreboard stands at the top in the middle, the stick at the bottom left, and on the right two plates of six kicks, each in the coach's order of 2 January 2027, from top to bottom: HEAD left Dolgae, Ap hurigi, Naeryo, right Hoechuk, Bakkeso, Dollyo front; BODY left Dolgae, Dwi chagi, Dollyo front, right Push, Shovel dollyo, Dollyo back. Below them Punch, Double kick and one Block; Cancel stands beside the plates.
- Read touch positions through `SCREEN.at(event)`, so they stay right on the turned page.
- Test on 844x340, on 390x700 (held upright, with touch) and on a laptop size: a full match against the computer, and an online match in two tabs after touching `game.js`, `moves.js`, `corner.js` or `net.js`.
- Scoring is what the eye sees: `judge()` in `game.js` gives points only when the foot reaches an open body or head. An arm or a block in the way means no points, and luck plays no part.
- From far mostly the push kick reaches, and it opens the fight; a quick front leg dollyo with a run seldom gets through. Dwi chagi and hoechuk land only as counters to a back leg dollyo, and only in open stance (`openTo()` in `game.js`: opposite feet in front). A push kick that meets a turning kick always spoils it: the turner falls with a penalty 6 times in 10, otherwise hops back on their feet.
- A push kick that meets a cancel (`SPOIL` in `game.js`, the coach's own numbers): 6% the pusher falls, otherwise mostly both are back at the distance they had, 20% the legs catch on each other for a second and a half with the push on top (`tangle`, `holdLegs`). The one above can throw naeryo from there without putting the leg down, after one second the one below a dollyo; their buttons light up and such a kick scores about 3 times in 10.
- Shovel dollyo (`SCOOP` in `game.js`): the back leg from below, the body sinks and leans away, so a push kick goes past over it. A kick for the end of a round: after one it rests 20 seconds, 9 in the last 30, and its button is dim. The answer is naeryo twice: the first takes the arms, the second scores about 1 time in 3.
- A punch counts when it surprises somebody who stands still without a block (`FIST`), when it comes after a run from a distance, and from the leg on top when a push and a cancel are caught (`closePunch`); never from chest to chest. At most two punches of each athlete count in a round (`RULES.punches`). After a push the second or the third kick sometimes scores, never every kick (`reactCover`). In a clinch a bakkeso (back leg, from outside to inside onto the head) is the best way to score, and a dollyo can score under the arms or to the head, then the referee parts them. Spinning head kick is 6 points.
- The game is for teaching as well as fun: it copies real taekwondo, not an arcade fighter. Pressing buttons at random should lose, through falls and penalties. Do not soften this.
- Counter, push and cancel buttons light up at the right moment (`LIT` in `game.js`); online the host sends it as a bitmask.
- Points are hard to get: about 2 to 10 for each side in a minute, also when both press quickly. The athletes defend by themselves (`reactCover` in `game.js`), also during their own kick. Block is one button: the arms go by themselves to where the kick comes and stop 8 kicks in 10 (`BLOCK`). Openings are a turning kick that catches a back leg dollyo, sometimes the second or third kick after a push, the head of someone who stands still, and sometimes someone out of breath. After a point the defence is closed for 8 seconds.
- Penalties give the opponent 1 point, or 2 in the last 10 seconds: avoiding (going back again and again without trying to kick, `avoid` in `rules.js`; steps back alone are no penalty), no attack, holding on while the other backs away, a low kick (at most one penalty for it in 40 seconds), going out, falling. Out of breath, 3 kicks in 10 go low and the others go slowly and lightly to the body and give no points (`TIRED` in `game.js`). Both holding is no penalty.
- At the line only the foot may push. Whoever presses the opponent out with the body or hands gets the penalty and the opponent comes back inside; if a push kick sends them out, even after pressing them to the line, the one who went out gets it (`outside()` in `game.js`). If both only hold on, the referee parts them without a penalty.
- After kal-yeo nobody controls the athletes: the referee sends them to their places, one metre inside if someone went out, and control returns at kye-sok.
- During the fight the referee stays at the side and goes round the end of the athletes, never between them (`moveRef` in `game.js`). At kal-yeo he may step in between to stop them, and at kye-sok he steps back facing them before the fight goes on.
- The water bottle must reach the mouth at every height (`K.lip` in `fighter.js`). The coach claps for points and stands with a raised fist for 3 or more (`joy()` in `corner.js`).
- The host's phone decides positions, hits and score. The guest only predicts its own athlete. Keep new scenes and messages working on both.
- The look is anime, chosen by the coach out of ten: black outlines, hard two-tone shade, strong colours. Heads of athletes and coaches carry the drawn portrait itself (`<id>_head.webp`, `tex/<id>_c.webp`). Everything new follows this look, without copying another game’s characters or screens.
- No sweat on hits. Words stand small under the names on the scoreboard, never over the fight. After every hit the protector that was hit, trunk or head guard, or a fist for a punch, stands under the portrait with the power inside, and shines if it counted (`reading()` in `game.js`, symbols `hit-...` in `index.html`); weight, technique and energy make the power.
- Double kick (`HOOK` in `game.js`): after a bakkeso that gets there, scored or not, the leg stays on the opponent's shoulder 15 times in 100; then the button lights up and the athlete jumps and kicks the head with the other leg.
- Nobody kicks three times in a row every time: a third kick comes 4 times in 10 at most (`THIRD`).
- A knock-down with the referee's count comes only from hoechuk, dolgae to the head and the double kick (`KNOCK`).
- The referee's signals follow the WT hand signal guide: poses `ref...` in `game.js`, one list per foul in `ACT`, fingers from `pt` (`digits` in `fighter.js`).
- HDR look (`ink.js`): deep darks, bright lights, full colours but natural skin, and the wide P3 colours of a phone where it has them. Phones draw up to 3 dots per point, and `pace()` lowers that when needed.
- Opened from the Home Screen icon, the page must keep a height of 100vh (`.icon` in `style.css`, set by `screen.js`), or a black strip flickers at the bottom of an iPhone.
- Keep it light enough for an iPhone. The picture is drawn as sharp as the screen allows, up to 4K, and `pace()` in `game.js` lowers that when a device is slow.
- The fight camera stands a fifth further away than what just fits the two athletes (`far` in `camera()`, `game.js`): the coach asked for that. The podium keeps its own distance.
- The heads of the nine people come from the coach's own drawings, which show each head from every side: shape, hair or hijab, ears, beard and the back of the head must match them, and the head sits on the neck without an edge or a second skin colour. Hair pictures are 2048x1024; the women's head picture is 2048x2048 with the hijab as its own cloth in the upper half. `SHEET` in `build.js` moves these heads less than the career's.
- Under the head guard the part `capped` is drawn instead of `head` (`worn()` in `fighter.js`): the hijab lies closer there, so nothing comes through the guard.
- Heads are a little larger than in life and the bodies small and neat under them (`BODY`, `LEAN` for light men and `SLIM` for women in `build.js`): the coach found the heads too small for the bodies before.
- Names on the scoreboard are always whole: `board()` in `game.js` makes the letters smaller until they fit.
- Women have a slim build (`SLIM` in `build.js`) and let their arms hang close to the body (`rest` in `fighter.js`), in the same loose dobok: they should never look like bodybuilders.
- People walk facing the way they go (`steerOn` and `runWalk` in `game.js`); do not slide them sideways over long ways.
- Playable athletes: Ahmed Moosa (-87 kg), Mohamed Abdulhameed (-58 kg), Mohamed Alhooti (-74 kg, 187 cm), Mohamed Saleh (-58 kg, 173 cm), Noor Abdulhameed (-46 kg, 162 cm) and Fatima Kalawadh (-49 kg, 175 cm), and since January 2027 Moayyed Alrahma, Fahad, Salman, Yousif Haji, Abdulrazaq, Abdulla and Isa Alawadhi with the details in `BIO`, who all agreed to be in the game. Fatima's look stays as it is: the coach saw another one and kept this. Noor always wears a dark grey hijab and Fatima a black one, also under the head guard (part `capped`): never draw either without it. The coach wants every one of them spelled MOHAMED; three share that first name, so always show full names. Weight sets size, power and speed. Coaches to choose from, not playable: Grandmaster Abdulhameed, Sabumnim Abdulraheem, Sabumnim Ebrahim, always in this order. Against the computer the player also picks the opponent and the opponent's coach; online each player picks their own. The same athlete may stand on both sides.
- Matches are only in the club hall; the coach took out the two big arenas. The contest line of the hall is one white line on the mats, without a coloured band or a darker outside beside it: the coach asked for that.
- No chairs on the mat. The coach boxes stand about 1 m outside the contest line. Each athlete's chair is next to the coach box on its outer side, and the coach comes round to talk. No club logo on the protectors. In a fight athletes wear white and grey foot sensors and open-finger gloves without a brand name; shin and forearm guards are under the uniform and not drawn. The uniform is plain and loose with a black V collar, the club logo on the wearer’s left chest and BRN on the back below the belt. The referee wears white shoes. The three coaches wear the club jacket (no sports brand marks). Ahmed Moosa's glasses come off before the head guard and wait on the chair during the fight.
- The game is open to everyone, without a password: the coach asked for that on 28 December 2026, after the athletes and coaches agreed that their names and drawn faces are public.
- This repository is public, its history too. Do not add photos, personal details, passwords or keys. Do not add anyone's face or name without their consent.
- Do not add logos of sports brands or federations. The club logo is fine.
- The main menu has four cards, in this order: Match, Online, Tournament, Career. No pictures of people on these cards: the coach asked for that.
- Selection screen: cards with face and name on the left, the chosen one standing in the middle in 3D, details on the right, one step at a time (you, opponent, coaches, computer level) with Confirm. Details and dan come from `BIO` in `fighter.js`; coaches show name and title only. Show only details the person gave for the game. Athletes stand in age groups (`GROUPS`), SENIORS on top, then JUNIORS, CADETS, CHILDREN, PEE WEE and ALL at the bottom; no numbers on them, and a group without athletes stays locked until somebody joins. The list follows the finger by our own code (`slide` in `menus.js`), because the page may be turned. Inside a group first men by weight, then women; ALL goes from the youngest boys to the men, then from the youngest girls to the women.
- Belts carry one gold stripe per dan, the name in gold on one end and ALMUHTARIF TAEKWONDO on the other, in English capitals only. A poom belt is red and black (`poom` in `BIO`), its uniform collar too; coloured belts are plain, without any writing. Under the chest protector the waist and knot are hidden and only the ends show.
- Career: step by step. A belt opens only after the test of the belt before it, a day after the day before it, the career's tournaments one after the other with a medal (`S.top` and `S.far` in `career.js`). What was passed stays open for practice. No waiting for the next real day.
- Tournament: 3 to 16 players in one sitting, numbers from 90000 (rooms use 10000 to 89999). An odd number gets one beginner computer athlete. 5 or 6 players have two byes; 9 to 16 play a round of 16 (`r1` to `r8`) with byes filling it up to 16, the same number in each half and never for the computer. Each player first writes their own name, which stands in the draw, on the scoreboard and on the podium instead of the athlete's. Each player has 30 seconds of absence in total per match, then loses it. One phone keeps the bracket, and if it leaves the next player's phone takes over; whoever made it gets it back while people are still joining. After touching `cup.js`, `cupgame.js` or `net.js`, try it with 4, 8 and 16 pages, and with a page closed and reopened in the middle of a match.

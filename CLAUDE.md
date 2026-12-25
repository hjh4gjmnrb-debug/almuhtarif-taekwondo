# Al Muhtarif Taekwondo game

A 3D taekwondo sparring game for a club, played in the browser, mostly on iPhones. The people directing the work are coaches, not programmers: reply in simple Arabic (Gulf dialect if they use it) and do the technical steps for them.

## How it runs
- Plain ES modules and Three.js r170 (`three.module.min.js`). There is no build step: these files are the site.
- GitHub Pages serves the `main` branch. Whatever reaches `main` is live a few minutes later, for everyone.
- To run it locally, serve this folder over HTTP and open `index.html`. Adding `?test` keeps `window.game` handy for scripted checks.

## Files
| File | What it holds |
| --- | --- |
| `index.html`, `style.css` | Screens, buttons, scoreboard |
| `game.js` | Match flow, referee, controls, computer opponent, camera, online play between host and guest |
| `moves.js` | Every kick, punch and combo: timing, reach, points and pose tracks |
| `anim.js`, `mocap.js` | Pose interpolation and recorded human motion |
| `fighter.js` | Bodies, uniforms, protectors, pose solver |
| `corner.js` | The two corner coaches, water break, head guard scenes |
| `arena.js` | Hall and championship arena, lights, floor |
| `rules.js` | World Taekwondo rounds, points, fouls |
| `net.js` | Rooms with a 5-digit number: public MQTT relays, then a direct WebRTC line |
| `sound.js`, `samples.js` | Sounds |
| `athlete.js`, `m_*.jpg` | Generated 3D models and textures. Do not edit by hand |

## Rules for changes
- `git pull` before starting: more than one person changes this game.
- Make small commits on a branch, test, then merge to `main` when the coach says it is ready.
- Test on a 390x760 screen: a full match against the computer, and an online match in two tabs after touching `game.js`, `moves.js`, `corner.js` or `net.js`.
- The host's phone decides positions, hits and score. The guest only predicts its own athlete. Keep new scenes and messages working on both.
- Keep it light enough for an iPhone.
- Playable athletes: Ahmed Moosa (85 kg), Mohammed Abdulhameed (63 kg), Ebrahim Abdulhameed (60 kg). Weight sets size, power and speed. Corner coaches: Abdulhameed (blue) and Abdulraheem (red), not playable.
- This repository is public. Do not add photos, personal details, passwords or keys. Do not add anyone's face or name without their consent.
- Do not add logos of sports brands or federations. The club logo is fine.

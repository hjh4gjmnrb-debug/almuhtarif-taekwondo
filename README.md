# Al Muhtarif Taekwondo

A 3D taekwondo sparring game for Al Muhtarif club, played in the browser on phones and laptops, always in landscape.

- Play against the computer, or online with a 5-digit room number. No account needed.
- The site is static files: serve this folder over HTTP and open `index.html`.
- Online play: `net.js` connects the two devices through free public message relays (EMQX and HiveMQ), then directly when their networks allow it.

Figures adapted from Microsoft Rocketbox (MIT, see `models-license.txt`). Recorded motion from the CMU Motion Capture Database. Library: three.js (MIT).

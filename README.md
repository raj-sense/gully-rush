# Gully Rush

**[Play in the browser](https://raj-sense.github.io/gully-rush/) · [How I vibe coded the games with Astra](https://medium.com/@the_Bong_one/i-vibe-coded-three-browser-games-with-astra-why-did-227-km-h-feel-so-slow-4b081705b307)**

Take an auto through Cooke Town, jump an unfinished flyover and see if a friend can beat your time. Gully Rush is an arcade racer across Bengaluru, Kolkata, Delhi and Mumbai. Try the [City Cup](https://raj-sense.github.io/gully-rush/race/) to hear each city’s opening line and chase a 60-second finish.

![A green and yellow auto hits nitro beneath a Bengaluru Metro train in Cooke Town](docs/gameplay.jpg)

**Build notes** · [The four words that gave Gully Rush a finish line](docs/build-notes.md)

## Why I built it

I wanted to settle a very Bengaluru question. Can a delivery bike doing 227 km/h still feel slow? I vibe coded this game with Astra. I chose the routes and mechanics, played the builds and gave feedback on steering, traffic and the sense of speed. Astra wrote and revised the JavaScript.

Quick Play gives everyone the same three sprints each day, with a fixed vehicle, route, weather and traffic pattern. Upgrades stay out of the competition. The courses rotate at midnight in India, and personal bests stay on the device.

## Can you score 100 for style?

Choose **Race** and pick up four stamps in any order. Each is worth 25 once per run. Pause to see what’s missing. The style score is separate from your finish time, leaderboard and credits.

| Stamp | How to earn it |
| --- | --- |
| Pass | Overtake close to another vehicle. |
| Drift | Brake while steering, hold the slide, then release the brake and straighten out. |
| Spin | Tap Jump just after a flyover ramp launches you. Complete the 360° to bank the stamp. |
| Land | Touch down on the green strip. A good spin can earn both stamps. |

The idea came from the [auto fashion show in No Meter, No Mercy](https://medium.com/@the_Bong_one/how-i-got-an-mh-10-auto-to-the-swiss-alps-with-claude-opus-5-6-c228040f4cf3). The [race test](tests/style-run.cjs) drives an auto through Cooke Town in the rain at two simulation rates and compares full race results with and without style scoring.

### Try the cockpit view

Start a solo race in the rain. Press **C** just before a bend, or open **Pause** and choose **Cockpit**. Watch the wipers and steering wheel as you turn, then switch back to see the same road from behind the car. On a bike you get handlebars instead.

The [cockpit test](tests/cockpit.cjs) checks that the camera follows your lane, the dashboard leaves room for the timer and the view preference survives a reload. It also exercises the Canvas fallback and browsers that block local storage.

## Hear the local slang

Try the North Kolkata Food Run for “Allen-er chop, ke khabi?” or the Silk Board flyover for “Silk Board khaali? Nijava?” All 30 tracks have an opening call. Each city has three lines per race moment, from a close pass to a win. You’ll see captions even if your device has no matching voice.

Open **Voice Booth → City slang** and tap a selected moment again to cycle through its lines and English meanings. Choose **Match track** or pick Kannada, Bengali, Marathi or Hindi. Press **V** or tap the mic during a race to play a line. You can still choose the recorded announcer, use personal clips or switch the booth off. Existing choices carry over.

## Run a local race

Use Node.js 22 and Python 3. The solo build and tests use Node’s built-in modules.

```sh
node build.mjs
node tests/quick-play.cjs
node tests/cockpit.cjs
node tests/style-run.cjs
node tests/city-slang.cjs
mkdir -p out
ln -sfn ../public out/gully-rush
python3 -m http.server 8080 --bind 127.0.0.1 --directory out
```

Open [local game](http://localhost:8080/gully-rush/) and choose **Quick Play**. Hold **W** for speed, steer with **A/D**, brake with **S** while turning to drift, jump with **J**, and hit **Space** for nitro. Touch controls appear on phones.

The Pages build supports solo races without a server. The five online functions stay on Netlify. Run `npm ci` for their dependencies and `node tests/online.cjs` to check CORS and offline behavior. Private reports require the existing server-side configuration.

The old landing pages offer to copy progress from the same browser. A player can also download a save there and choose **Driver profile → Import old save** here. Existing records require confirmation before replacement. Local recordings, sign-in details and private cloud keys stay on the old origin.

## Publish a release

Run `node build.mjs` and `node --test tests/*.cjs`. Copy the contents of `public/` including `.nojekyll` into `docs/` without removing the build notes or gameplay image. GitHub Pages serves `main` from `/docs` at `/gully-rush/`. Netlify runs `node scripts/legacy.mjs` to publish only the transfer pages, retirement worker and functions. Deploy that only after verifying Pages.

## Inside the game

Look for PG Tycoon and Highway Rush on roadside boards. The game draws both signs locally, with no ad network, tracking or links to tap while driving.

- [Route geometry](src/routes.js) feeds the map and [race simulation](src/race.js) from the same road points, sampled by distance.
- [Quick Play](src/quick.js) cuts 2.5, 3 and 3.5 km segments from mapped routes. The [regression test](tests/quick-play.cjs) checks 360 sprint selections, simulates three finishes and verifies streaks across midnight.
- [Three.js racing](src/three-race.js) and [Web Audio](src/audio.js) turn steering, drift and throttle inputs into visible and audible feedback.
- [The build](build.mjs) bundles the startup scripts, computes content security hashes and prepares the [offline cache](src/sw.js). Rebuild after changing files in `src/`. Copy the contents of `public/` into `docs/` for GitHub Pages. The project path is `/gully-rush/`.

Mapped routes use data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), routed with [OSRM](https://project-osrm.org/). Some courses are fictional. Engine, drift and boost samples come from [ElevenLabs](https://elevenlabs.io/). [Three.js license](src/three-license.txt).

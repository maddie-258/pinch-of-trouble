# A Pinch of Trouble

A two-player online co-op game. You are the salt, your friend is the pepper, and you have to get out of the house together.

Press **Play with a friend**, then **Get a code** and send it to your friend. They type it in and you are in the same game. No accounts. On your own, **Play solo** gives you a computer partner that takes whichever half of a puzzle you leave open (F calls it over, Tab swaps shakers). C switches between first and third person. It needs a computer with a keyboard and a mouse or trackpad.

The kitchen, the dining room, the living room and the bathroom with the laundry are finished. The rest of the house and the palace come next.

## Working on it

    npm install
    npm run dev      # play locally
    npm test         # physics, puzzles, the solo partner, connection
    ROOM=dining npm test                         # the same checks in the dining room
    ROOM=living npm test                         # and in the living room
    ROOM=laundry npm test                        # and in the bathroom and laundry
    npm run build && node tests/online.e2e.cjs   # two real browsers joining by code (also: relay, blocked, rooms)

`npm run build` writes the finished website into `docs/`, which GitHub Pages serves from the `main` branch.

The rooms are modelled and lit by the scripts in `tools/` (Blender), and the results are in `public/assets/`.

Players connect browser to browser. The free PeerJS service only introduces them. When a network blocks the direct link, the relay in `src/net/relay.js` passes the game along. Voice goes to your friend live and is never recorded.

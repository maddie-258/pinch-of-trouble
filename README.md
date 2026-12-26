# A Pinch of Trouble

A two-player online co-op game. You are the salt, your friend is the pepper, and you have to get out of the house together.

Press **Play with a friend**, then **Get a code** and send it to your friend. They type it in and you are in the same game. No accounts. It needs a computer with a keyboard and a mouse or trackpad.

The kitchen is finished. The rest of the house and the palace come next.

## Working on it

    npm install
    npm run dev      # play locally
    npm test         # physics, puzzles, connection
    npm run build && node tests/online.e2e.cjs   # two real browsers joining by code

`npm run build` writes the finished website into `docs/`, which GitHub Pages serves from the `main` branch.

The kitchen is modelled and lit by the scripts in `tools/` (Blender), and the results are in `public/assets/`.

Players connect browser to browser. The free PeerJS service only introduces them (and relays when a network blocks direct connections). Voice goes to your friend live and is never recorded.

# Hack Kit

Change the colours and a few numbers in RetroVerse **Atari 2600** games, watch the result in your browser, and save your own cartridge.

**[Open Hack Kit](https://hack-kit.retroverse.studio/)**. The first game is [*Last Spur*](https://last-spur.retroverse.studio/).

![The ride in Last Spur five times: as shipped, sepia, moonlit, with its hues turned, and grey](site/assets/last-spur-looks.png)

## What you can change

- **Colours**, one part of the game at a time: a tint, the hues turned round the console's palette, brighter or darker. There are ready-made looks too.
- **Numbers** a game starts with, inside a safe range. In *Last Spur*, the starting money.
- **Things that can be held still.** In *Last Spur*, the time of day on the ride.

The page draws each scene of the game as you change things, plays the cartridge, and saves it. Each hack has a link that holds the choices, and a button that opens an issue on the game's GitHub page to suggest it.

Map sizes, the number of towns and the story's words are built into the code, so they are not here. For changes like those, fork the game.

## How it works

One page serves every game. What makes each game different is its list.

1. `games/<game>/game.json` names the tables and lines that are safe to change: colour tables by their labels in the source, a number by the line it is in.
2. `tools/list.mjs` reads the assembler's listing of the game, finds each one, checks the bytes there against the ROM, and writes `site/games/<game>/hacks.json` with where each byte is and what it held.
3. The page changes only the bytes on the list, and only if they still hold what the list says. A list made for another version of a game cannot change the wrong thing.

A table is only on the list if the game uses it for nothing but colours: each one was checked in the source.

## Building it

You need Node, and the game built beside this repo (`../last-spur/rom/build/`), because the lists come from its listing.

```
make             # the page's scripts and each game's list, in site/
make test        # plays every ready-made look beside the shipped game
make serve       # http://localhost:8610
make test-page   # with `make serve` running: tries the page in a Chrome with no window
```

| | |
| --- | --- |
| [`games/last-spur/game.json`](games/last-spur/game.json) | What may change in *Last Spur* |
| [`tools/list.mjs`](tools/list.mjs) | Turns that into the list the page reads |
| [`src/hack.js`](src/hack.js) | What a hack is, and how it changes a ROM |
| [`src/page.js`](src/page.js) | The page |
| [`src/scenes.js`](src/scenes.js) | Draws each scene as it will look |
| [`tools/test.mjs`](tools/test.mjs) | Plays each hack beside the shipped game, frame for frame |
| [`JOURNAL.md`](JOURNAL.md) | What was asked, tried and decided |

## Adding a game

Build the game so that its listing exists, write `games/<game>/game.json` like *Last Spur*'s, add the game to `GAMES` in the `Makefile`, and add a card to `site/index.html`. Check in the source that every table you list is used only as colours, and give the game's scenes a route: the presses that get there from power on.

## Who made this, and how

I have followed the Atari 2600 scene for years and I am not an expert on this machine. The people who worked out the hardware, wrote the emulators and shared what they knew are.

The code, the page and the words here were written by generative AI models under my direction. [`AI-USE.md`](AI-USE.md) has the details.

## Licence

[MIT](LICENSE). Each game keeps its own licence.

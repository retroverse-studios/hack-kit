# Hack Kit

Change the colours and a few numbers in RetroVerse **Atari 2600** games, watch the result in your browser, and save your own cartridge.

**[Open Hack Kit](https://hack-kit.retroverse.studio/)**. The games so far are [*Last Spur*](https://last-spur.retroverse.studio/) and the arcade game of [*Dot & Dash*](https://dot-and-dash.retroverse.studio/).

![The ride in Last Spur five times: as shipped, sepia, moonlit, with its hues turned, and grey](site/assets/last-spur-looks.png)

## What you can change

- **Colours**, one part of the game at a time: a tint, the hues turned round the console's palette, brighter or darker. There are ready-made looks too.
- **Numbers** a game starts with, inside a safe range. In *Last Spur*, the starting money; in *Dot & Dash*, how long the clock gives you for each parcel.
- **Things that can be held still.** In *Last Spur*, the time of day on the ride; in *Dot & Dash*, whether the clock speeds up.

The page draws each scene of the game as you change things, plays the cartridge, and saves it. Each hack has a link that holds the choices, and a button that opens an issue on the game's GitHub page to suggest it.

Map sizes, the number of towns and the story's words are built into the code, so they are not here. For changes like those, fork the game.

## How it works

One page serves every game. What makes each game different is its list.

1. `games/<game>/game.json` names the tables and lines that are safe to change: colour tables by their labels in the source, a colour or a number by the line it is in. A number kept in two places changes in both.
2. `tools/list.mjs` reads the assembler's listing of the game, finds each one, checks the bytes there against the ROM, and writes `site/games/<game>/hacks.json` with where each byte is and what it held.
3. The page changes only the bytes on the list, and only if they still hold what the list says. A list made for another version of a game cannot change the wrong thing.

A table is only on the list if the game uses it for nothing but colours: each one was checked in the source.

## Building it

You need Node, and the games built beside this repo (`../last-spur/rom/build/`, `../dot-and-dash/arcade/build/`), because the lists come from their listings.

```
make             # the page's scripts and each game's list, in site/
make test        # plays every ready-made look beside the shipped game
make serve       # http://localhost:8610
make test-page   # with `make serve` running: tries the page in a Chrome with no window
```

| | |
| --- | --- |
| [`games/last-spur/game.json`](games/last-spur/game.json) | What may change in *Last Spur* |
| [`games/dot-and-dash/game.json`](games/dot-and-dash/game.json) | What may change in *Dot & Dash* |
| [`tools/list.mjs`](tools/list.mjs) | Turns that into the list the page reads |
| [`src/hack.js`](src/hack.js) | What a hack is, and how it changes a ROM |
| [`src/page.js`](src/page.js) | The page |
| [`src/scenes.js`](src/scenes.js) | Draws each scene as it will look |
| [`tools/test.mjs`](tools/test.mjs) | Plays each hack beside the shipped game, frame for frame |
| [`JOURNAL.md`](JOURNAL.md) | What was asked, tried and decided |

## Adding a game

Build the game so that its listing exists, write `games/<game>/game.json` like *Last Spur*'s or *Dot & Dash*'s, add the game to `GAMES` in the `Makefile`, and add a card to `site/index.html`. Check in the source that every table and line you list is used only as colours, and give the game's scenes a route: the presses that get there from power on (`U D L R F` for the stick, `S` SELECT, `T` RESET, `B` the B&W switch).

The kit knows 3E and F8 cartridges. Other things a `game.json` can say:

- `origin`: where the listing starts counting, when it is not 0. An F8 game assembled at `$E000` says `"$E000"`.
- A colour group's `tables` may hold `{ "label", "line", "byte" }` for a colour set inside an instruction, such as the `#$1E` of `lda #$1E`. The label must be on a line of its own, once in the source, and the line the first after it that reads that way.
- A number may give `places`, a list of such lines, when the game keeps the same value in more than one.
- A lock's option holds a table at one of its entries (`at`) or fills it with one value (`fill`).
- `switches: ["colour"]` shows the Colour/B&W switch beside SELECT and RESET; `looks` renames ready-made looks; `picture` says which scene, and which lines of it, the landing page shows.

## Who made this, and how

I have followed the Atari 2600 scene for years and I am not an expert on this machine. The people who worked out the hardware, wrote the emulators and shared what they knew are.

The code, the page and the words here were written by generative AI models under my direction. [`AI-USE.md`](AI-USE.md) has the details.

## Licence

[MIT](LICENSE). Each game keeps its own licence.

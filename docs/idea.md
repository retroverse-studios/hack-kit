# Hack Kit: let players change our games

Written 2026-12-18. An idea to think over, not a plan. It came from Title Cart and the *Combat* and *Berzerk* patch pages: those change other people's cartridges, so why not offer the same for our own?

## What it is

A "Hack now" link next to "Play now" on a game's landing page. It opens a page with a few sliders and colour pickers. The player changes them, watches the game run with the changes on the same page, and saves a ROM.

Only the easy things. Each one is a value the game already reads from a table. The kit changes values in the finished ROM. It does not add code, move code or rebuild anything. People who want bigger changes can fork the repo, which the MIT licence already allows.

## Why one kit and not a page per game

Each game is different, but the page does the same job for every game: read a list of the values you may change, show a control for each one, write the bytes, run the result. What is different lives in the list. So one page serves every game, and each game ships its own list.

The kit only knows the games that ship a list. In practice that means ours. The *Combat* and *Berzerk* patches could also be described by a list someone writes by hand, but they don't need to be.

## The list each game ships

The build writes it, so it can never be wrong about where things are. dasm already writes a symbol file (Last Spur: `rom/build/lastspur.sym`). A small script reads it and writes `hacks.json`:

| Field | Example |
| --- | --- |
| Name shown to the player | Dusk sky colour |
| Where it is | the symbol, turned into a place in the ROM by the script |
| What kind | colour, number, on/off |
| Safe range | 1 to 9 |
| What it was | the shipped value, for "put it back" |

If a value is not in the list, the page can't touch it. That is what keeps it safe.

## Easy things to offer

For Last Spur, as a first game. These are candidates and have not been checked against the code yet.

- **Colours.** Sky through the day, ground, towns, the title. A few ready-made sets: the shipped one, a colour-blind set, a night set.
- **Starting supplies.** Money, bullets, whatever the game starts you with.
- **Pace.** How fast the sky cycles, how long a showdown waits.
- **Sound.** Music tempo, or the theme turned off.

Nothing that changes the size of the map, the number of towns, or story text. Those need code changes, so they don't belong in this kit.

## Small things to get right

- **Saves.** A changed Last Spur could read a Trail Log password or a SaveKey save differently. A changed ROM should carry a marker, so it does not load saves made by a different version without saying so.
- **Sharing.** Put the settings in the page link, so a hack can be shared as a link and not as a ROM file.
- **Ideas for Michael.** A "Suggest this" button that opens a GitHub issue already filled in with the settings. That is how players could try out tuning ideas for the real game.
- **Running it on the page.** The *Mind the Walls* patch page already runs the game in the page (`mind-the-walls/patch/page/player.js`). Reuse that.
- **The AI-use statement.** The kit is a repo with a page, so it needs its README section, `AI-USE.md` and a footer line, like every other project here. Hacks people send in come under the same honour system as everything else: we can ask, but we don't check.

## Where it would live

A repo of its own, `retroverse/hack-kit`, set up the way `landing-kit` is: one shared page, and each game adds its list and a link. Its first job is Last Spur.

## A first test

Last Spur, colours only. Make the list from the symbol file, change the sky to a night set, play the result in Stella, and check it still draws 262 lines every frame. If that works, add the numbers.

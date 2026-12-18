# How AI is used to make Hack Kit

Some people in the Atari 2600 scene would rather not use or support things made with AI. This page is here so they can decide with the facts in front of them. It will be updated as the work goes on.

## What generative AI models did

- **Design.** Proposed one shared page in place of a page per game, the list each game ships, and which values are safe to change.
- **Code.** Wrote all of it: the page, the tool that makes each game's list from the assembler's listing, and the tests.
- **Text.** Wrote the page, this file and the other documents.
- **Tests.** Ran the changed cartridges in an emulator with no window, beside the unchanged ones, and checked the results.

There is no new art or sound. The colours you can pick are the console's own.

## What I did

I had the idea of letting players change my games, after the *Combat* and *Berzerk* pages and Title Cart did something like it for old cartridges. I asked which changes would be easy, risky or fun, and kept it to the easy ones. I asked for a "Hack now" link beside "Play now" on the game pages, and chose *Dot & Dash* as the second game. [`JOURNAL.md`](JOURNAL.md) records it as it happened.

## What AI did not make

The tools: the [dasm](https://dasm-assembler.github.io/) assembler, the [Stella](https://stella-emu.github.io/) emulator, and [6502.ts](https://github.com/6502ts/6502.ts) by Christian Speckner, which is also the emulator inside the page. The licences of the packages the page uses are at its foot.

The knowledge: how the 2600 makes its colours, and the 3E and F8 ways of switching banks, come from people who worked them out and wrote them down.

The games the kit changes are my own, made the same way, and each one has its own statement.

## How the work is checked

I check the work by playing it. I play every game in Stella, in the browser, and from a Harmony cartridge on a real Atari 2600, early in the build and again when it is finished. I also have an UnoCart and a Wi-Fi cartridge and plan to test on those next. I do not review the code line by line; the automated checks below do that job.

`make test` plays each game's changed cartridges beside the unchanged one, with the same presses of the joystick, and checks that every frame still has the right number of lines and that nothing crashes. Before the page changes a byte, it checks that the byte is the one the list expects, so a list made for another version of a game cannot change the wrong thing.

Mistakes may remain. If you find one, please [open an issue](https://github.com/retroverse-studios/hack-kit/issues) or send a pull request.

## The project history

The folder has been under git since the first day. Commits a model helped with carry a co-author line. Treat the whole project as made with AI help.

More of this kind of work is at [2600.retroverse.studio](https://2600.retroverse.studio/) and [worlds.retroverse.studio](https://worlds.retroverse.studio/), and the way of working is the subject of the book [*Design the Game, Direct the AI*](https://michael-borck.github.io/design-the-game-direct-ai/).

# Journal

What was asked, what came back, what was turned down and why, in the order it happened. Newest at the bottom. Michael's words are shortened and tidied; where they are in quotation marks, only spelling and slips are changed. "The model" is the generative AI model in the session. This is the raw material for a `MAKING-OF.md` later.

The full record of each session is kept on Michael's machine in `journal-raw/`, which is not in git.

## 2026-12-18, session 1: from an idea to a page

### 1. The idea

Michael, thinking aloud with nothing to be changed yet: Title Cart adds a title to old ROMs, and the *Combat* and *Berzerk* pages add a title and some well-known hacks. "What about for some of my games, we give them a way to customise or hack my game, say for Last Spur, build a custom ROM, perhaps change the colour palette, or map size or something else?" He asked which parts would be easy, risky or fun, whether to point people at Cartwright instead, whether players could prototype ideas for him, and whether a "Hack now" link could sit beside "Play now" on a landing page.

The model said there are two ways to change a game: change bytes in the built ROM, or rebuild from the source. The first is safe only if the game says which bytes may change and within what range. It sorted the ideas:

- **Easy:** colours, starting supplies, pace, sound.
- **Risky:** map size and the number of towns, because in Last Spur these are built into the code, the memory map and the 64K bank layout. Story text too, since longer words overflow.
- **Fun:** a hack shared as a link, and a "Suggest this" button that opens a GitHub issue with the settings filled in.

It did not think Cartwright fitted, because Cartwright makes new games and Last Spur is hand-written assembly. It said it had only read the start of Cartwright's README, so this was worth checking. It suggested one shared tool, like the landing kit, in place of a page per game.

### 2. One kit, not a page per game

Michael asked for the idea to be written up, easy things only, and asked: "So the kit is aware of my games, or games in general? I hadn't thought of abstracting it into a kit, I thought because each game is unique, it would need one page per game."

The model's answer: the page does the same job for every game (read a list of what may change, show a control for each, write the bytes, run the result). What makes each game different goes in its list. So the kit knows only the games that ship a list, which in practice means his. The brief went into `retroverse/ideas/hack-kit.md`.

### 3. Build it

"Okay, can we build the hack-kit, same process, put under git control, keep a journal, push to GitHub, commit frequently, add a landing page. I just add a CNAME record hack-kit.retroverse.studio."

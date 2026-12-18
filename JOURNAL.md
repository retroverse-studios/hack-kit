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

### 4. The build

The model looked at how Title Cart and the *Mind the Walls* patch page were made and reused their emulator parts (6502.ts) for the page.

**Finding what is safe.** It read Last Spur's source for colour tables, and checked that each one it picked is only ever loaded as a colour, so changing it cannot change how the game plays. 68 tables made the list, in six groups: title, sky, land, horse and rider, town, showdown. None appears twice in the cartridge. Two easy numbers came out of the reading: the starting money (a `lda #35` in the new-game code) and the table that turns the hour into the ride's sky, which can be filled with one hour to hold the time of day still. It looked at horse stamina and canteen size too and left them out: the same tables set the bigger horses and canteens bought later, and a Trail Log rebuilds them from another table, so a change there would not hold.

**Where the bytes are.** Last Spur is a 64K 3E cartridge, where many banks share one address, so the symbol file cannot say which bank a label is in. The assembler's listing gives the place in the file instead. `tools/list.mjs` finds each label there, reads the bytes the source gives, and refuses unless the ROM holds exactly those. The list keeps those bytes, and the page checks them again before writing. This stands in for the brief's idea of marking a changed cartridge's saves: for these values a save means the same in a changed cartridge as in the shipped one, so no mark was needed.

**Checking it.** `make test` plays each ready-made look, each time of day and the extreme money values beside the shipped game for about 3,900 frames of the same presses (into the game, then 60 random moves with SELECT for the map now and then). Every frame had the same number of lines as the shipped game's, and nothing crashed. It also draws each scene and checks that it changed.

**What the model got wrong.** The first "always dusk" was picked by the hour and came out almost the same as night; seeing the pictures, it moved it to "always sunset", two hours earlier. The page first asked its picture worker for pictures before the worker had the game, and showed an error under them; the browser test caught it. The browser test itself first compared the saved file against a link read before the last change.

**The page.** One page for any game with a list: `hack.html?game=last-spur`. Ready-made looks; for each colour group a tint, a turn of the hues and a brightness; the money; the time of day. Pictures of the title, the ride and a town redraw as the sliders move (a console with no window for each, kept at that scene, takes the new bytes and draws a few frames). The cartridge plays in the page, saves as a file, and the choices go in the link. "Suggest it for the game" opens a new issue on the game's GitHub page with the choices filled in; nothing is sent unless the visitor sends it. A browser test checks that the page asks for nothing outside the site.

### 5. Published

The repo went up as `retroverse-studios/hack-kit`, public, with GitHub Pages publishing `site/` at `hack-kit.retroverse.studio`, the DNS record Michael had added. The browser test passed against the live site over HTTPS. Seeing a picture of the landing page, the model made the strip of looks full width, since it had been squeezed beside the text.

Michael then asked for the link on Last Spur's own page: "So now we can Play, Read (multiple), Download, Hack and Listen, lots of ways to interact." A **Hack It** button went beside **Download** at the top of last-spur.retroverse.studio, opening this page with Last Spur loaded.

## 2026-12-19, session 2: Dot & Dash joins

### 1. Which game next

Michael asked to add the next game. The model offered four with a finished ROM and a landing page (Dot & Dash, Wake Diver, County Seat, Stake & Claim) and recommended Dot & Dash, whose town of coloured blocks shows a change at once. He chose it. Only the arcade game: the 32K open-world cartridge is left for later.

### 2. What is safe in Dot & Dash

The model read `arcade/src/dotdash.asm`, all of it, and the room tables made by `tools/make_rooms.py`.

- **Colours.** Each room has a night table and a day table, one colour for each two-line step of the picture; the map has one table, which day and night share. The car's colour per room, the clock bar's colours and the title's rows are tables too. Other colours are set inside instructions: the yellow van (`lda #$1E`, once in play and once on the title), the grey day sky, the red of a short clock, the white of the score and of the parcel on the map. Each was checked to be stored only to a colour register. Seven groups: town at night, town by day, the map, the van, cars, clock and score, title. The people on the pavements are the van's and the car's missiles, so they take those colours.
- **The clock.** Each leg starts at 20 marks, set in two places (`Collect` and `Deliver`), so the kit learned to change a number in more than one place. The bar has room for 24, so that is the top; 5 is the bottom.
- **Speeding up.** Each delivery makes the clock faster down to a floor per level (`LevFloor`). Filled with 255, the floor is never reached and the clock keeps the level's starting speed. Locks learned `fill` for this.
- **Left out.** The number of lives shares its `lda #3` with the van's facing, so changing it would turn the van into garbage. The car's speed changes how it wraps and bumps. Neither is in.

### 3. What the kit had to learn

- **F8.** Dot & Dash is an 8K F8 cartridge. Its listing counts from `$E000`, so a game can now say where its listing starts (`origin`). The console with no window learned to change bytes in F8's two 4K banks while it runs.
- **Tables across lines.** `TitleCol: .byte …` has its first bytes on the label's line and more on the lines after. The list tool used to stop after the first line; now it reads on. Last Spur's list came out byte for byte the same.
- **The Colour/B&W switch.** Day is the B&W position. The scenes press it to draw the day town, and the page shows a COLOUR / B&W button for a game that reads the switch.
- **Look names.** "Sepia frontier" suits a Western, not a courier van, so a game may rename the ready-made looks: here "Old photograph" and "Bright morning".

### 4. Checks

`make test` played both games: Dot & Dash for about 3,500 frames with each look, the shortest clock, the clock that never speeds up and a mixed hack, beside the shipped cartridge. Every frame had the same number of lines as the shipped game's, and nothing crashed. The browser test now takes any game and passed for both. A picture of the page in play showed a pink van in the day town after pressing B&W. One thing the tests cannot show is "never speeds up": the random presses do not deliver parcels, so it rests on the reading of the source.

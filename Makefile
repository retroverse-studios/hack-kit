#   make           the page's scripts in site/, and each game's list
#   make test      plays every ready-made look beside the game as shipped
#   make serve     look at the site at http://localhost:8610
#   make test-page with `make serve` running, tries the page in a Chrome with no window
#
# You need Node, and each game's repo built beside this one (../last-spur/rom/build/, ../dot-and-dash/arcade/build/), since
# the lists are made from the assembler's listing.

GAMES := last-spur dot-and-dash

all: node_modules site/hack.js $(GAMES:%=site/games/%/hacks.json)

node_modules: package.json package-lock.json
	npm ci
	touch node_modules

site/hack.js: node_modules $(wildcard src/*.js) src/build.mjs
	node src/build.mjs

site/games/%/hacks.json: games/%/game.json tools/list.mjs
	node tools/list.mjs $*

build/rig.mjs build/hack.mjs: $(wildcard src/*.js) node_modules
	mkdir -p build
	tools/rig.sh rig.js build/rig.mjs
	tools/rig.sh hack.js build/hack.mjs

test: all build/rig.mjs build/hack.mjs
	for g in $(GAMES); do node tools/test.mjs $$g || exit 1; done

test-page: all build/hack.mjs
	for g in $(GAMES); do GAME=$$g node tools/test-page.mjs || exit 1; done

serve: all
	python3 -m http.server 8610 -d site

.PHONY: all test test-page serve

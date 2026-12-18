#!/bin/sh
# Bundles one of src/'s modules so that Node can run it: tools/rig.sh rig.js build/rig.mjs
exec node_modules/.bin/esbuild "src/$1" --bundle --platform=node --format=esm --outfile="$2" --log-level=warning --banner:js="import {createRequire} from 'module';const require=createRequire(import.meta.url);"

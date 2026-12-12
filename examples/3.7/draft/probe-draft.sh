#!/usr/bin/env bash
# file: examples/3.7/draft/probe-draft.sh
# Usage: bash examples/3.7/draft/probe-draft.sh
# Copies the draft-mode and after() routes into the handlers-app fixture, builds,
# serves and calls them, then builds twice more to compare the bypass cookie.
# Varying between runs: process ids, the cookie value shown in the build comparison
# when .next is deleted, and the millisecond figures.
set -u
here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../handlers-app"
source ../probe-lib.sh
export DRAFT_SECRET=demo-secret-not-real
echo '$ export DRAFT_SECRET=demo-secret-not-real   # a fixture value, not a secret'
PORT=3177
cleanup() {
  stop_next
  rm -rf app/api/draft app/api/cached app/api/after-static app/api/after-live
  rm -rf app/preview app/banner src server.log build.log .next tsconfig.tsbuildinfo
  rm -rf auth
}
trap cleanup EXIT
cleanup
mkdir -p app/api/draft app/preview app/banner src
for r in enable staff status disable; do
  cp -r "../draft/routes/$r" "app/api/draft/$r"
done
for r in cached after-static after-live; do cp -r "../draft/routes/$r" "app/api/$r"; done
cp ../draft/routes/preview/page.tsx app/preview/page.tsx
cp ../draft/routes/banner/page.tsx app/banner/page.tsx
cp ../draft/src/priced.ts ../draft/src/headline.ts src/
cp ../../../acme-orders/web-next/src/shop/session.ts src/session.ts
# session.ts imports ../auth/session since Section 3.8.11: copy that file beside src.
mkdir -p auth
cp ../../../acme-orders/web-next/src/auth/session.ts auth/session.ts

build_log() {  # build into build.log; exit with the last lines when it fails
  if ! timeout 600 npm run build >build.log 2>&1; then
    sed 's/\x1b\[[0-9;]*m//g' build.log | tail -30 >&2
    exit 1
  fi
  sed -i 's/\x1b\[[0-9;]*m//g' build.log
}
call() {  # call <command>: print it as typed, then run it (output folded to 88)
  echo "\$ $1"
  bash -c "$1" 2>&1 | fold -s -w 88 | sed 's/ *$//'
}
export API=localhost:$PORT/api
cookie_of() {  # cookie_of <url>: the __prerender_bypass=value pair the URL sets
  curl -si "$1" | tr -d '\r' | grep -io '__prerender_bypass=[0-9a-f]*'
}

echo '$ npm run build   # route table, then the lines the build itself logged'
build_log
sed -n '/^Route (app)/,$p' build.log
grep -E 'STATIC-' build.log
start_next $PORT
echo '$ API=localhost:3177/api'

echo "--- the guard"
call "curl -si \$API/draft/enable | tr -d '\\r' | grep -iE '^(HTTP|set-cookie)|^[{]'"
call "curl -si \"\$API/draft/enable?secret=wrong\" | tr -d '\\r' |
  grep -iE '^(HTTP|set-cookie)|^[{]'"
call "curl -si \"\$API/draft/enable?secret=\$DRAFT_SECRET\" | tr -d '\\r' |
  grep -iE '^(HTTP|set-cookie)|^[{]'"
echo '$ COOKIE=$(curl -si "$API/draft/enable?secret=$DRAFT_SECRET" |'
echo "    grep -io '__prerender_bypass=[0-9a-f]*')"
export COOKIE=$(cookie_of "$API/draft/enable?secret=$DRAFT_SECRET")
echo "--- the staff guard (the 3.6.7 session stub)"
call "curl -s -o /dev/null -w '%{http_code}\\n' \$API/draft/staff"
call "curl -s -o /dev/null -w '%{http_code}\\n' -H 'Cookie: session=tok-bo' \$API/draft/staff"
call "curl -sw '\\n' -H 'Cookie: session=tok-ana' \$API/draft/staff"

echo "--- reading the cookie back"
call "curl -sw '\\n' \$API/draft/status"
call "curl -sw '\\n' -H 'Cookie: __prerender_bypass=abc' \$API/draft/status"
call "curl -sw '\\n' -H \"Cookie: \$COOKIE\" \$API/draft/status"
call "curl -si -H \"Cookie: \$COOKIE\" \$API/draft/disable | tr -d '\\r' |
  grep -iE '^set-cookie'"

echo "--- a cached read, with and without the cookie"
call "curl -sw '\\n' \$API/cached; curl -sw '\\n' \$API/cached"
call "curl -sw '\\n' -H \"Cookie: \$COOKIE\" \$API/cached"
call "curl -sw '\\n' -H \"Cookie: \$COOKIE\" \$API/cached"
call "curl -sw '\\n' \$API/cached"
call "curl -sI \$API/cached | tr -d '\\r' | grep -iE '^(cache-control|x-nextjs-cache)'"
call "curl -sI -H \"Cookie: \$COOKIE\" \$API/cached | tr -d '\\r' |
  grep -iE '^(cache-control|x-nextjs-cache)'"
echo "--- a prerendered page"
export PAGE=localhost:$PORT/preview
echo '$ PAGE=localhost:3177/preview'
HL="grep -o 'pid [0-9]* run [0-9]*' | head -1"
call "curl -s \$PAGE | $HL"
call "curl -s -H \"Cookie: \$COOKIE\" \$PAGE | $HL"
call "curl -s -H \"Cookie: \$COOKIE\" \$PAGE | $HL"
call "curl -s \$PAGE | $HL"
call "curl -sI \$PAGE | tr -d '\\r' | grep -iE '^(cache-control|x-nextjs-cache)'"
call "curl -sI -H \"Cookie: \$COOKIE\" \$PAGE | tr -d '\\r' |
  grep -iE '^(cache-control|x-nextjs-cache)'"
echo "\$ grep -E 'EXECUTED' server.log"
grep -E 'EXECUTED' server.log | sed 's/pid [0-9]*/pid PID/'

echo "--- a page that reads draftMode()"
export BANNER=localhost:$PORT/banner
echo '$ BANNER=localhost:3177/banner'
DM="grep -o 'draft mode.*</p>'"
call "curl -s \$BANNER | $DM"
call "curl -s -H \"Cookie: \$COOKIE\" \$BANNER | $DM"

echo "--- after()"
call "curl -s -o /dev/null -w 'response in %{time_total} s\\n' \$API/after-live"
sleep 1
call "curl -s -o /dev/null \$API/after-static"
call "curl -s -o /dev/null \$API/after-static"
echo "\$ grep -E 'AFTER|HANDLER' server.log"
grep -E 'AFTER|HANDLER' server.log
stop_next

echo "--- the bypass cookie across builds"
echo "build A (above): ${COOKIE#*=}"
echo "\$ ls -a .next/cache | grep previewinfo"
ls -a .next/cache | grep previewinfo
build_log
start_next $PORT
echo "build B, .next kept:  $(cookie_of "$API/draft/enable?secret=$DRAFT_SECRET" | cut -d= -f2)"
stop_next
rm -rf .next
build_log
start_next $PORT
echo "build C, .next removed: $(cookie_of "$API/draft/enable?secret=$DRAFT_SECRET" | cut -d= -f2)"
stop_next

#!/usr/bin/env bash
# file: examples/3.7/clinic/probe-clinic.sh
# Usage: bash examples/3.7/clinic/probe-clinic.sh
# Copies the clinic routes and the broken routes of Sections 3.7.4 to 3.7.9 into the
# handlers-app fixture, builds once, serves and reproduces mistakes 1 to 6, then
# type-checks and builds the broken variants (mistakes 7 and 8, and a throwing static
# GET). Varying between runs: the four-character copy ids, the number of leaked ticks.
set -u
here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../handlers-app"
source ../probe-lib.sh
PORT=3181
export API=localhost:$PORT/api
cleanup() {
  stop_next
  for r in frozen live add plain shared boom-conn boom-fixed boom params leak watch \
    leak-fixed after-static after-fixed orders late noawait; do
    rm -rf "app/api/$r"
  done
  rm -rf app/plain app/shared app/direct app/selffetch src test
  rm -rf server.log build.log .next tsconfig.tsbuildinfo
}
trap cleanup EXIT
cleanup

mkdir -p src/api
cp ../get-caching/src/store.ts src/store.ts
cp ../clinic/src/counter.*.ts src/
cp ../idempotent/orders.ts src/api/orders.ts
cp ../idempotent/broken/late.ts src/api/late.ts
for r in frozen live; do cp -r "../get-caching/routes/$r" "app/api/$r"; done
cp -r ../get-caching/broken/boom-conn app/api/boom-conn
cp -r ../draft/routes/after-static app/api/after-static
for r in leak watch; do cp -r "../streams/routes/$r" "app/api/$r"; done
for r in add boom-fixed leak-fixed after-fixed params; do
  cp -r "../clinic/routes/$r" "app/api/$r"
done
cp -r ../idempotent/orders app/api/orders
cp -r ../idempotent/late app/api/late
for v in plain shared; do
  mkdir -p "app/api/$v" "app/$v"
  cp -r ../clinic/routes/counter-bump "app/api/$v/bump"
  cp -r ../clinic/routes/counter-count "app/api/$v/count"
  cp ../clinic/pages/counter/page.tsx "app/$v/page.tsx"
  sed -i "s#@/src/counter#@/src/counter.$v#" "app/api/$v/bump/route.ts" \
    "app/api/$v/count/route.ts" "app/$v/page.tsx"
done
cp -r ../clinic/pages/direct app/direct

root=$(cd ../../.. && pwd)
call() {  # call <command>: print it as typed, then run it from the repository root
  echo "\$ $1"
  (cd "$root" && bash -c "$1") 2>&1 | fold -s -w 88 | sed 's/ *$//'
}
here_call() {  # here_call <command>: the same, run in the fixture folder
  echo "\$ $1"
  bash -c "$1" 2>&1 | fold -s -w 88 | sed 's/ *$//'
}

echo '$ export API=localhost:3181/api'
echo '# serve the build'
here_call 'npm run build > build.log'
here_call "grep -E '/api/(frozen|live)\$' build.log"
start_next $PORT

echo '# 1. a frozen read'
here_call "curl -si \$API/frozen | tr -d '\\r' | grep -iE '^(x-nextjs-cache|cache-control)'"
here_call "curl -sw '\\n' -X POST \$API/add"
for r in frozen live; do
  here_call "curl -s \$API/$r | grep -o '\"sku\":\"[a-z0-9-]*\"' | tr '\\n' ' '; echo"
done

echo '# 2. two copies of one module'
for v in plain shared; do
  here_call "curl -sw '\\n' -X POST \$API/$v/bump"
  here_call "curl -sw '\\n' \$API/$v/count"
  here_call "curl -s localhost:$PORT/$v | grep -o 'page: count [0-9]*, copy [a-z0-9]*' |
  head -1"
  here_call "grep -E 'counter.$v loaded' server.log"
done

echo '# 3. a handler that throws'
here_call "curl -s -w ' %{http_code} bytes:%{size_download}\\n' \$API/boom-conn"
sleep 1
here_call "grep -E 'secret detail' server.log | head -1"
here_call "curl -s -w ' %{http_code}\\n' \$API/boom-fixed"
here_call "grep boom-fixed server.log"

echo '# 4. a stream that outlives its client'
S=examples/3.7/streams/stamp.sh
call "bash $S --max-time 1 \$API/leak"
sleep 3
here_call "grep -E 'leak tick|uncaught' server.log | head -6"
here_call "grep -c uncaught server.log"
call "bash $S --max-time 1 \$API/leak-fixed"
sleep 3
here_call "grep 'fixed tick' server.log"
here_call "grep -c uncaught server.log"

echo '# 5. an idempotency key recorded after an await'
TEA='{"sku":"tea-01","quantity":2}'
pair() {  # pair <route> <session> <key>: two overlapping posts, status codes only
  here_call "curl -s -o /dev/null -w '%{http_code}\\n' \$API/$1 -b session=$2 \\
  -H 'Idempotency-Key: $3' -d '$TEA' &
curl -s -o /dev/null -w '%{http_code}\\n' \$API/$1 -b session=$2 \\
  -H 'Idempotency-Key: $3' -d '$TEA' &
wait"
}
pair late tok-bo k-1
here_call "curl -s -b session=tok-bo \$API/orders | grep -o '\"id\":\"o-[0-9]*\"'"
pair orders tok-ana k-1
here_call "curl -s -b session=tok-ana \$API/orders | grep -o '\"id\":\"o-[0-9]*\"'"

echo '# 6. after() in a prerendered GET'
here_call "grep -E 'STATIC' build.log"
here_call "curl -s -o /dev/null \$API/after-static
curl -s -o /dev/null \$API/after-fixed"
sleep 1
here_call "grep -E 'STATIC|LIVE' server.log"

echo '# fixes that need no probe of their own'
here_call "curl -sw '\\n' \$API/params/7"
here_call "curl -s localhost:$PORT/direct | grep -o 'direct call: [0-9]* products' |
  head -1"
stop_next

echo '# 7. params used without await'
cp -r ../broken/noawait app/api/noawait
here_call 'npx tsc --noEmit'
rm -rf app/api/noawait

variant() {  # variant <label> <note> <grep pattern>: build with one broken route added
  rm -rf .next
  echo "\$ npm run build   # $2"
  npm run build >build.log 2>&1
  echo "exit: $?"
  sed 's/\x1b\[[0-9;]*m//g' build.log | grep -E "$3" | fold -s -w 88 | sed 's/ *$//'
}
echo '# 8. a Server Component that fetches its own route'
cp -r ../clinic/broken/selffetch app/selffetch
variant selffetch "with app/selffetch added; error lines only" 'Error|selffetch'
rm -rf app/selffetch

echo '# 3 (build). a throwing handler that reads nothing per request'
cp -r ../get-caching/broken/boom app/api/boom
variant boom "with app/api/boom added; error lines only" 'Error|secret|api/boom'
rm -rf app/api/boom
rm -f build.log

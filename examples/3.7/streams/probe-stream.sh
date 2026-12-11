#!/usr/bin/env bash
# file: examples/3.7/streams/probe-stream.sh
# Usage: bash examples/3.7/streams/probe-stream.sh
# Copies the routes into the handlers-app fixture, builds, serves and calls them.
# Timings vary between runs (steps of about 300 ms); the pull counts in the last
# step vary too; everything else is stable.
set -u
here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../handlers-app"
source ../probe-lib.sh
routes="export text whole watch leak boom pressure"
cleanup() {
  stop_next
  for r in $routes; do rm -rf "app/api/$r"; done
  rm -rf server.log .next tsconfig.tsbuildinfo
}
trap cleanup EXIT
cleanup
for r in $routes; do cp -r "../streams/routes/$r" "app/api/$r"; done

echo '$ npm run build   # route table only'
build_table
start_next 3176
root=$(cd ../../.. && pwd)
call() {  # call <command>: print it as typed, then run it from the repository root
  echo "\$ $1"
  (cd "$root" && bash -c "$1") 2>&1 | fold -s -w 88 | sed 's/ *$//'
}
logs() {  # logs <pattern>: print matching server-log lines (the log is in the app folder)
  echo "\$ grep -E '$1' server.log"
  grep -E "$1" server.log | fold -s -w 88 | sed 's/ *$//'
}
S=examples/3.7/streams/stamp.sh
H=localhost:3176/api
call "bash $S $H/export"
call "bash $S $H/whole"
call "curl -s -D - -o /dev/null -H 'Accept-Encoding: gzip' $H/export |
  tr -d '\\r' | grep -iE '^(content-type|content-encoding|transfer-encoding)'"
call "curl -s -D - -o /dev/null -H 'Accept-Encoding: gzip' $H/text |
  tr -d '\\r' | grep -iE '^(content-type|content-encoding|transfer-encoding)'"
call "bash $S --compressed $H/text"
call "bash $S --max-time 1 $H/watch"
sleep 1
logs 'tick|SIGNAL|CANCELLED'
call "bash $S --max-time 1 $H/leak"
sleep 3
logs 'leak tick|uncaught'
call "curl -sNi -w '\\ncurl exit code %{exitcode}\\n' $H/boom |
  tr -d '\\r' | grep -E '^(HTTP|[{]|curl)'"
sleep 1
logs 'secret|pipe'
call "curl -s --limit-rate 1m --max-time 2 $H/pressure -o /dev/null"
sleep 1
echo "\$ grep -E '^pull' server.log | tail -1"
grep -E '^pull' server.log | tail -1
call "curl -s $H/pressure -o /dev/null -w '%{size_download} bytes\\n'"
sleep 1
echo "\$ grep -E '^pull' server.log | tail -1"
grep -E '^pull' server.log | tail -1

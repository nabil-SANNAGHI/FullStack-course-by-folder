#!/usr/bin/env bash
# P1: registry facts of the packages Chapter 5.8 uses or names. `npm view` reads the
# registry; the tarballs of the typings are unpacked in a mktemp folder (removed on exit),
# read and never run. $1 is the scratch folder that run-probes.sh installed into (its
# node_modules is read for the versions that really resolved).
set -u
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
N=${1:?scratch folder with node_modules}
v() { node -p "require('$N/node_modules/$1/package.json').version"; }
echo "== versions that resolved in the scratch install (pinned, exact)"
for p in @nestjs/core @nestjs/schedule @nestjs/event-emitter @nestjs/bullmq bullmq ioredis cron cron-parser luxon eventemitter2; do
  echo "$p $(v $p)"
done
echo "== npm view: node engine of each pinned version"
for p in @nestjs/schedule@12.0.5 @nestjs/event-emitter@12.0.4 @nestjs/bullmq@12.1.0 bullmq@6.9.11 ioredis@6.2.0 cron@4.4.0; do
  echo "$p engines.node=$(npm view "$p" engines.node 2>/dev/null | head -1)"
done
echo "== bullmq@6.9.11 published (UTC date)"
npm view bullmq@6.9.11 time --json 2>/dev/null | grep -F '"6.9.11"' | cut -c1-40
echo "== latest on the registry now"
for p in @nestjs/schedule @nestjs/event-emitter @nestjs/bullmq bullmq ioredis cron; do echo "$p $(npm view $p version)"; done
echo "== peerDependencies and exact dependencies"
for p in @nestjs/schedule@12.0.5 @nestjs/event-emitter@12.0.4 @nestjs/bullmq@12.1.0; do
  echo "-- $p"; npm view "$p" peerDependencies dependencies --json | tr -d '\n ' ; echo
done
echo "-- bullmq@6.9.11 peerDependencies + meta (all optional?)"
npm view bullmq@6.9.11 peerDependenciesMeta --json | tr -d '\n '; echo
echo "== module type (ESM only?)"
for p in @nestjs/schedule @nestjs/event-emitter @nestjs/bullmq bullmq; do
  echo "$p type=$(node -p "require('$N/node_modules/$p/package.json').type ?? 'commonjs'") main=$(node -p "require('$N/node_modules/$p/package.json').main ?? ''")"
done
echo "== @nestjs/schedule typings: exports and option names"
D=$N/node_modules/@nestjs/schedule/dist
grep -hoE "export \* from '[^']+'|export \{[^}]+\}" $D/index.d.ts | tr '\n' ' '; echo
grep -hE "^\s+[a-zA-Z]+\??:" $D/decorators/cron.decorator.d.ts | tr -s ' ' | head -20
echo "-- CronExpression names containing EVERY_DAY_AT"
grep -ohE "EVERY_DAY_AT_[A-Z0-9_]+ =" $D/enums/cron-expression.enum.d.ts | head -4
echo "== Nest 12.8.0 typings: @Headers takes a property name only"
grep -hE "export declare const Headers" $N/node_modules/@nestjs/common/decorators/http/route-params.decorator.d.ts
echo "== @nestjs/event-emitter typings: OnEvent options"
E=$N/node_modules/@nestjs/event-emitter/dist
grep -hE "^\s+[a-zA-Z]+\??:" $E/interfaces/on-event-options.interface.d.ts 2>/dev/null | tr -s ' '
ls $E | tr '\n' ' '; echo
echo "== bullmq: names read from its typings"
B=$N/node_modules/bullmq/dist/esm/classes
ls $B 2>/dev/null | grep -E "^(queue|worker|job|queue-events|unrecoverable-error|job-scheduler)\.d\.ts$" | tr '\n' ' '; echo
echo "== bullmq: minimum Redis version checked at start"
grep -rhoE "(minimumVersion|recommendedMinimumVersion) = '[0-9.]+'" $N/node_modules/bullmq/dist | sort -u

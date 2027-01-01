#!/usr/bin/env bash
# P1: registry and typings facts of the packages Chapter 5.10 uses or names. `npm view`
# reads the registry; the installed typings are read, never run. $1 is the scratch folder
# that run-probes.sh installed into (its node_modules is read for what really resolved).
set -u
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
N=${1:?scratch folder with node_modules}
v() { node -p "require('$N/node_modules/$1/package.json').version"; }
C=$N/node_modules/@nestjs
echo "== versions that resolved in the scratch install (pinned, exact)"
for p in @nestjs/core @nestjs/platform-express @nestjs/platform-fastify @nestjs/terminus fastify express typescript @swc/core hono; do echo "$p $(v $p)"; done
echo "== latest on the registry now"
for p in @nestjs/core @nestjs/terminus @nestjs/platform-fastify fastify @swc/core @swc/cli @nestjs/cli hono; do echo "$p $(npm view $p version)"; done
echo "== @nestjs/terminus@12.2.1: type, engines, dependencies, peers, optional peers"
echo "type=$(node -p "require('$C/terminus/package.json').type") engines=$(npm view @nestjs/terminus@12.2.1 engines --json | tr -d '\n ')"
echo "dependencies: $(npm view @nestjs/terminus@12.2.1 dependencies --json | tr -d '\n ')"
echo "peers: $(npm view @nestjs/terminus@12.2.1 peerDependencies --json | tr -d '\n ')"
echo "peers marked optional: $(npm view @nestjs/terminus@12.2.1 peerDependenciesMeta --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(Object.keys(JSON.parse(s)).length+" of them"))')"
echo "== @nestjs/platform-fastify@12.8.0: dependencies and peers"
npm view @nestjs/platform-fastify@12.8.0 dependencies --json | tr -d '\n '; echo
npm view @nestjs/platform-fastify@12.8.0 peerDependencies --json | tr -d '\n '; echo
echo "== LoggerService (typings)"
awk '/^export interface LoggerService/,/^}/' $C/common/services/logger.service.d.ts | grep -oE "^    [a-zA-Z]+\??\(" | tr -d ' (' | tr '\n' ' '; echo
echo "== ConsoleLoggerOptions (typings)"
awk '/^export interface ConsoleLoggerOptions/,/^}/' $C/common/services/console-logger.service.d.ts | grep -oE "^    [a-zA-Z]+\??:" | tr -d ' :' | tr '\n' ' '; echo
echo "== NestApplicationOptions: the ones this chapter uses (typings)"
for o in logger bufferLogs abortOnError autoFlushLogs forceCloseConnections return503OnClosing bodyParser instrument preview snapshot; do
  printf "%s: %s\n" "$o" "$(grep -cE "^    $o\??:" $C/common/interfaces/nest-application-context-options.interface.d.ts $C/common/interfaces/nest-application-options.interface.d.ts | awk -F: '{s+=$2} END {print (s>0?"yes":"no")}')"
done
echo "== enableShutdownHooks() with no list listens to every ShutdownSignal (source line)"
grep -n "signals = Object.values(ShutdownSignal)" $C/core/nest-application-context.js | sed 's/^[0-9]*://' | tr -s ' '
echo "== ShutdownHooksOptions and ShutdownSignal (typings)"
grep -oE "^    [a-zA-Z]+\??:" $C/common/interfaces/shutdown-hooks-options.interface.d.ts | tr -d ' :' | tr '\n' ' '; echo
tr -d '\n ' < $C/common/enums/shutdown-signal.enum.d.ts | head -c 400; echo
echo "== enableShutdownHooks (typings)"
grep -hE "enableShutdownHooks" $C/common/interfaces/nest-application-context.interface.d.ts | tr -s ' '
echo "== TerminusModuleOptions (typings)"
awk '/^export interface TerminusModuleOptions/,/^}/' $C/terminus/dist/terminus-options.interface.d.ts | grep -oE "^    [a-zA-Z]+\??:" | tr -d ' :' | tr '\n' ' '; echo
echo "== HealthIndicatorSession and HealthCheckAttempt methods (typings)"
grep -oE "^    (up|down|degraded|attempt)[<(]" $C/terminus/dist/health-indicator/service/health-indicator-session.d.ts | tr -d ' <(' | sort -u | tr '\n' ' '; echo
grep -oE "^    (withTimeout|withData|withSuccessData|withFailureData|cacheFor|degradedAfter|degradedOnFailure)[<(]" $C/terminus/dist/health-indicator/service/health-check-attempt.d.ts | tr -d ' <(' | tr '\n' ' '; echo
echo "== HttpAdapter methods the neutral filter uses (typings)"
grep -hoE "^    abstract (reply|status|setHeader|getRequestUrl|getRequestMethod|isHeadersSent)\(" $C/core/adapters/http-adapter.d.ts | sed "s/abstract //" | tr -d ' (' | sort -u | tr '\n' ' '; echo
echo "== Logger.flush and attachBuffer exist as static methods (typings)"
grep -cE "static (flush|attachBuffer|detachBuffer)\(" $C/common/services/logger.service.d.ts

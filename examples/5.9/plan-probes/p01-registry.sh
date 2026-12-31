#!/usr/bin/env bash
# P1: registry and typings facts of the packages Chapter 5.9 uses or names. `npm view`
# reads the registry; the installed typings are read, never run. $1 is the scratch folder
# that run-probes.sh installed into (its node_modules is read for what really resolved).
set -u
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
N=${1:?scratch folder with node_modules}
v() { node -p "require('$N/node_modules/$1/package.json').version"; }
M=$N/node_modules/@nestjs/microservices
echo "== versions that resolved in the scratch install (pinned, exact)"
for p in @nestjs/core @nestjs/microservices ioredis rxjs tslib iterare; do echo "$p $(v $p)"; done
echo "== latest on the registry now"
for p in @nestjs/microservices ioredis kafkajs mqtt amqplib @nats-io/transport-node @grpc/grpc-js; do
  echo "$p $(npm view $p version)"
done
echo "== @nestjs/microservices@12.8.0: engines, type, dependencies, peers"
echo "engines.node=$(npm view @nestjs/microservices@12.8.0 engines.node | head -1) type=$(node -p "require('$M/package.json').type")"
npm view @nestjs/microservices@12.8.0 dependencies --json | tr -d '\n '; echo
npm view @nestjs/microservices@12.8.0 peerDependencies --json | tr -d '\n '; echo
echo "-- peers marked optional"
npm view @nestjs/microservices@12.8.0 peerDependenciesMeta --json | tr -d '\n '; echo
echo "== Transport enum (typings)"
tr -d '\n ' < $M/enums/transport.enum.d.ts; echo
echo "== TcpOptions: option names (typings)"
awk '/^export interface TcpOptions/,/^}/' $M/interfaces/microservice-configuration.interface.d.ts \
  | grep -oE "^        [a-zA-Z]+\??:" | tr -d ' ' | tr '\n' ' '; echo
echo "== ClientProxy members (typings)"
grep -oE "^    (abstract )?(protected )?(get )?[a-zA-Z$]+(<|\()" $M/client/client-proxy.d.ts \
  | tr -s ' ' | sed 's/[(<]$//' | tr '\n' ',' ; echo
echo "== decorators exported (typings)"
grep -hoE "export declare (const|function) [A-Za-z]+" $M/decorators/*.d.ts | awk '{print $4}' | tr '\n' ' '; echo
echo "== ClientsModule: register and registerAsync (typings)"
grep -E "static (register|registerAsync)\(" $M/module/clients.module.d.ts | tr -s ' '
echo "== hybrid options (typings)"
tr -d '\n' < $N/node_modules/@nestjs/common/interfaces/microservices/nest-hybrid-application-options.interface.d.ts | tr -s ' '; echo
echo "== hooks on a microservice (typings)"
grep -hE "registerPreRequestHook|useGlobalFilters|useGlobalGuards" $N/node_modules/@nestjs/common/interfaces/nest-microservice.interface.d.ts | tr -s ' '
grep -hE "setOnDispatchHook" $M/client/client-proxy.d.ts | tr -s ' '
echo "== PacketMetadata and ReadPacket (typings)"
grep -hE "type PacketMetadata|interface ReadPacket" -A 4 $M/interfaces/packet.interface.d.ts | tr -s ' ' | head -8
echo "== RpcException (typings)"
grep -v "^\s*\*\|/\*\*" $M/exceptions/rpc-exception.d.ts | tr -s ' '
echo "== the default of every transport: host and port constants"
grep -hE "TCP_DEFAULT_(HOST|PORT)|REDIS_DEFAULT_(HOST|PORT)" $M/constants.js
echo "== the TCP framing, read from the source: length, '#', JSON"
grep -hE "'#'|\"#\"|\`\\\$\{.*\}#" $M/helpers/json-socket.js $M/helpers/tcp-socket.js | head -4

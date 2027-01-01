#!/usr/bin/env bash
# P6: registry metadata of the ORM packages the chapter NAMES (nothing is installed in
# the repository or in a project: `npm view` reads the registry, `npm pack` downloads a
# tarball into a mktemp folder that is removed on exit and nothing in it is run).
set -u
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
view() { echo "== $1"; npm view "$1" "${@:2}" 2>&1 | head -14; }
view @nestjs/typeorm version time.modified peerDependencies
view typeorm version time.modified
view @nestjs/mongoose version time.modified peerDependencies
view mongoose version time.modified
view prisma version time.modified engines.node
view @prisma/client version time.modified peerDependencies
echo "== prisma dist-tags (latest, prev)"; npm view prisma dist-tags --json | tr -d '\n ' | grep -oE '"(latest|prev)":"[^"]+"'
echo "== @prisma/client dist-tags (latest)"; npm view @prisma/client dist-tags --json | tr -d '\n ' | grep -oE '"latest":"[^"]+"'
echo "== @prisma/client@8.0.1 exists?"; npm view @prisma/client@8.0.1 version 2>&1 | grep -oE "E404|^[0-9.]+" | head -1
view drizzle-orm version time.modified
cd "$T"
for p in @nestjs/typeorm@12.0.4 @nestjs/mongoose@12.0.3 drizzle-orm@0.45.4; do
  d="${p//[@\/]/_}"; mkdir "$d"; (cd "$d" && npm pack "$p" --silent >/dev/null 2>&1 && tar xzf ./*.tgz)
done
echo "== @nestjs/typeorm 12.0.4: static methods of TypeOrmModule"
grep -hoE "static [a-zA-Z]+" _nestjs_typeorm_12.0.4/package/dist/typeorm.module.d.ts
echo "== @nestjs/typeorm 12.0.4: exported helpers"
grep -hoE "export declare (const|function) (InjectRepository|InjectDataSource|getRepositoryToken|getDataSourceToken)" _nestjs_typeorm_12.0.4/package/dist/common/*.d.ts
echo "== @nestjs/mongoose 12.0.3: static methods of MongooseModule"
grep -hoE "static [a-zA-Z]+" _nestjs_mongoose_12.0.3/package/dist/mongoose.module.d.ts
echo "== @nestjs/mongoose 12.0.3: decorators"
grep -hoE "export declare const (InjectModel|InjectConnection)" _nestjs_mongoose_12.0.3/package/dist/common/mongoose.decorators.d.ts
echo "== drizzle-orm 0.45.4: export paths that name a SQLite driver"
node -e "const e=require('./drizzle-orm_0.45.4/package/package.json').exports; console.log(Object.keys(e).filter(k=>/^\.\/[a-z0-9-]+-?sqlite[a-z0-9-]*$|^\.\/(better-sqlite3|bun-sqlite|libsql|sqlite-proxy|node-sqlite)$/.test(k)).join(' '))"
echo "== drizzle-orm 0.45.4: a node-sqlite export?"
node -e "const e=require('./drizzle-orm_0.45.4/package/package.json').exports; console.log(Object.keys(e).some(k=>/node-sqlite/.test(k)))"

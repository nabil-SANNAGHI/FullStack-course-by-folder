#!/usr/bin/env bash
# Hand-written mutants of the lab prototype (a forecast, not the lab's mutation run).
# Usage: bash mutants.sh   (builds its own scratch copy through apply-and-run.sh KEEP=1 and
# removes it at the end). One mutant at a time, serial, `timeout 120` each; "killed" means
# the Nest test run failed (or hung, then "hang"), "SURVIVED" means every test passed.
# This script works on the scratch copy only (the live tree is not read after the copy).
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
LOG=$(mktemp); KEEP=1 bash "$HERE/apply-and-run.sh" > "$LOG" 2>&1
T=$(sed -n 's/^KEPT //p' "$LOG")
[ -d "$T" ] || { echo "no scratch copy"; exit 1; }
trap 'rm -rf "$T" "$LOG"' EXIT
cd "$T"
mutate() { # mutate ID FILE 'old' 'new'   (the first occurrence of old is replaced)
  local id=$1 file=$2 old=$3 new=$4
  cp "$file" "$file.orig"
  if ! OLD="$old" NEW="$new" python3 - "$file" <<'PY'
import os, sys
p = sys.argv[1]; s = open(p).read(); o = os.environ["OLD"]; n = os.environ["NEW"]
if o not in s: sys.exit(3)
open(p, "w").write(s.replace(o, n, 1))
PY
  then echo "$id: pattern not found"; mv "$file.orig" "$file"; return; fi
  node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck 2>/dev/null
  timeout 120 node --test "api-nest/dist/api-nest/**/*.test.mjs" > run.log 2>&1
  local code=$?
  local failed; failed=$(grep -E '^ℹ fail' run.log | grep -oE '[0-9]+')
  if [ $code -eq 124 ]; then echo "$id: hang"
  elif [ "${failed:-0}" != "0" ] || [ $code -ne 0 ]; then echo "$id: killed ($failed failing)"
  else echo "$id: SURVIVED"; fi
  mv "$file.orig" "$file"
}
S=api-nest/src
D=$S/data
mutate M01 $D/memory-adapter.mts 'const id = options.tenant();' 'const id = "x";'
mutate M02 $D/memory-adapter.mts 'else known.order = order;' 'else orders.set(order.ref, { position: orders.size + 1, order });'
mutate M03 $D/memory-adapter.mts '.filter((e) => e.position > afterPosition)' '.filter(() => true)'
mutate M04 $D/memory-adapter.mts 'more: items.length < rest.length' 'more: false'
mutate M05 $D/memory-adapter.mts 'const all = validated(input);' 'const all = [...input];'
mutate M06 $D/file-adapter.mts 'store.get(`${tenant()}:${ref}`)' 'store.get(ref)'
mutate M07 $D/file-adapter.mts 'ref: prefix + order.ref' 'ref: order.ref'
mutate M08 $D/file-adapter.mts 'const prefix = `${tenant()}:`; // read now' 'const prefix = `${tenant()}`; // read now'
mutate M09 $D/file-adapter.mts 'if (row.ref.startsWith(prefix))' 'if (true)'
mutate M10 $D/file-adapter.mts 'ref: row.ref.slice(prefix.length)' 'ref: row.ref'
mutate M11 $D/file-adapter.mts 'for (const order of validated(input))' 'for (const order of input)'
mutate M12 $D/sqlite-adapter.mts 'WHERE tenant = ? AND ref = ?' 'WHERE ? IS NOT NULL AND ref = ?'
mutate M13 $D/sqlite-adapter.mts 'WHERE tenant = ? AND seq > ?' 'WHERE ? IS NOT NULL AND seq > ?'
mutate M14 $D/sqlite-adapter.mts 'WHERE tenant = ? ORDER BY seq`' 'WHERE ? IS NOT NULL ORDER BY seq`'
mutate M15 $D/sqlite-adapter.mts '      db.exec("ROLLBACK");' '      /* no rollback */'
mutate M16 $D/sqlite-adapter.mts '        dropLines.run(seq);' '        /* lines kept */'
mutate M17 $D/sqlite-adapter.mts 'more: rows.length > limit' 'more: rows.length >= limit'
mutate M18 $D/sqlite-adapter.mts 'after.all(id, afterPosition, limit + 1)' 'after.all(id, afterPosition, limit)'
mutate M19 $D/sqlite-adapter.mts 'ORDER BY line_no`' 'ORDER BY line_no DESC`'
mutate M20 $D/sqlite-adapter.mts 'guarded(() => write(id, orders));' 'write(id, orders);'
mutate M21 $D/sqlite-adapter.mts 'seq > ? ORDER BY seq LIMIT ?' 'seq > ? LIMIT ?'
mutate M22 $D/sqlite-errors.mts '(error.errcode & 0xff) === 19' '(error.errcode & 0xff) === 0'
mutate M23 $D/order-rows.mts 'unitPrice: String(l["unit_price"])' 'unitPrice: String(Number(l["unit_price"]))'
mutate M24 $D/order-rows.mts 'CHECK (length(ref) BETWEEN 1 AND 64)' 'CHECK (length(ref) BETWEEN 1 AND 640)'
mutate M25 $D/order-lines.mts 'throw new AppError("INVALID_INPUT", "the order is not valid")' 'throw new AppError("SAVE_FAILED", "the order is not valid")'
mutate M26 $D/transaction.mts 'return this.current.get()?.writes.get(ref) ?? this.adapter.get(ref);' 'return this.adapter.get(ref);'
mutate M27 $D/transaction.mts '      await this.adapter.putAll([...unit.writes.values()]);' '      /* never committed */'
mutate M28 $D/transaction.mts 'const result = await this.current.storage.run(unit, work);' 'const result = await this.current.storage.run(unit, work).catch(() => undefined as never);'
mutate M29 $D/transaction.mts 'if (this.current.get()?.open === true) return work();' 'if (false) return work();'
mutate M30 $D/transaction.mts '    if (!unit.open) throw new UnitEndedError();' '    /* late write accepted */'
mutate M31 $D/transaction.mts '      unit.open = false; // a failure, or a handler that outlived its answer' '      /* unit left open */'
mutate M32 $D/transactional.mts 'if (marked !== true) return next.handle();' 'if (marked === true) return next.handle();'
mutate M33 $D/transactional.mts 'if (marked !== true) return next.handle();' 'if (false) return next.handle();'
mutate M34 $S/pipeline/pipeline.module.mts '    { provide: APP_INTERCEPTOR, useClass: TransactionInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },' '    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TransactionInterceptor },'
mutate M35 $S/pipeline/pipeline.module.mts '    { provide: APP_INTERCEPTOR, useClass: TransactionInterceptor },
' ''
mutate M36 $D/data.module.mts 'if (this.db.isOpen) this.db.close();' '/* never closed */'
mutate M37 $D/data.module.mts 'const tenantOf = (context: TenantContext) => () => context.current();' 'const tenantOf = (_context: TenantContext) => () => "t-acme";'
mutate M38 $S/app.module.mts '        { path: "orders/batch", method: RequestMethod.POST },
' ''
mutate M39 $S/orders/orders.controller.mts '  @All("batch")
  otherOnBatch(): never {
    throw new MethodNotAllowed("POST");
  }
' ''
mutate M40 $S/orders/orders.service.mts 'at.items[0]?.order.ref !== cursor.id' 'false'
mutate M41 $S/orders/orders.service.mts 'for (const order of orders) await this.repository.put(order);' 'for (const order of orders) await this.place(order);'
mutate M42 $S/orders/orders.dto.mts 'z.array(orderBody).min(1).max(100)' 'z.array(orderBody).min(0).max(100)'
mutate M43 $S/orders/orders.dto.mts 'z.array(orderBody).min(1).max(100)' 'z.array(orderBody).min(1).max(1000)'
mutate M44 $S/app.module.mts '...(adapter === "file" ? [StoreModule.forRoot({ store, exportLines })] : []),' 'StoreModule.forRoot({ store, exportLines }),'
mutate M45 $D/transaction.mts 'for (const callback of unit.afterCommit) callback(); // only after the commit' '/* callbacks dropped */'
mutate M46 $D/transaction.mts 'if (unit?.open === true) unit.afterCommit.push(callback);' 'if (false) unit.afterCommit.push(callback);'
mutate M47 $S/orders/orders.service.mts 'this.transactions.afterCommit(() => this.logger.info("order placed", { ref: order.ref }));' 'this.logger.info("order placed", { ref: order.ref });'
echo "leftover processes (must print nothing):"; pgrep -f "node .*$T" || true

#!/usr/bin/env bash
# file: examples/4.8/probe-lab-b-mutants.sh
# Mutants of the Lab B files (Section 4.8.12): one deliberate bug each. The four Lab B
# test files and the existing http-server.test.mts must fail, or the mutant is listed
# as a survivor. A mutant that hangs is ended by `timeout` (exit 124 or 137). Run from
# the repository root, never two at once; originals are copied aside and restored.
cd "$(dirname "$0")/../../acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
EH=server/src/http/error-handler.mts
HS=server/src/http/http-server.mts
PH=server/src/process-handlers.mts
SV=server/bin/serve.mts
BK=$(mktemp -d)
cp $EH $BK/eh && cp $HS $BK/hs && cp $PH $BK/ph && cp $SV $BK/sv
restore() { cp $BK/eh $EH; cp $BK/hs $HS; cp $BK/ph $PH; cp $BK/sv $SV; }
trap 'restore; rm -rf "$BK"' EXIT
total=0; survived=0
tests="server/test/error-handler.test.mts server/test/process-handlers.test.mts"
tests="$tests server/test/http-server-errors.test.mts server/test/http-server.test.mts"
tests="$tests server/test/serve.test.mts"

mutate() { # file, old text, new text: fail loudly when the old text is not there
  python3 - "$1" "$2" "$3" <<'PY'
import sys
path, old, new = sys.argv[1:4]
text = open(path).read()
if text.count(old) != 1:
    sys.exit(f"pattern not found exactly once: {old}")
open(path, "w").write(text.replace(old, new))
PY
}
run() { # label, then (file, old, new) triples
  local label=$1; shift
  restore
  while [ $# -ge 3 ]; do mutate "$1" "$2" "$3" || { echo "BAD PATTERN: $label"; return; }
    shift 3; done
  timeout -k 5 100 node --test $tests > $BK/out.txt 2>&1
  local code=$?
  local failed cancelled
  failed=$(grep -E '^ℹ fail ' $BK/out.txt | grep -oE '[0-9]+$')
  cancelled=$(grep -E '^ℹ cancelled ' $BK/out.txt | grep -oE '[0-9]+$')
  total=$((total + 1))
  if [ $code -eq 124 ] || [ $code -eq 137 ]; then
    echo "killed (hung, ended by timeout, exit $code): $label"
  elif [ "${failed:-0}" -gt 0 ] || [ "${cancelled:-0}" -gt 0 ]; then
    echo "killed (${failed:-0} failed, ${cancelled:-0} cancelled): $label"
  else
    survived=$((survived + 1)); echo "SURVIVED: $label"
  fi
}

echo '$ bash examples/4.8/probe-lab-b-mutants.sh'
echo "-- error-handler.mts"
run "INVALID_INPUT 422" $EH 'INVALID_INPUT: 400,' 'INVALID_INPUT: 422,'
run "SUPPLIER_UNAVAILABLE 500" $EH 'SUPPLIER_UNAVAILABLE: 503,' \
  'SUPPLIER_UNAVAILABLE: 500,'
run "SAVE_FAILED 503" $EH 'SAVE_FAILED: 500,' 'SAVE_FAILED: 503,'
run "IMPORT_STOPPED 503" $EH 'IMPORT_STOPPED: 500,' 'IMPORT_STOPPED: 503,'
run "message shown on a 5xx" $EH 'status < 500 ?' 'status < 600 ?'
run "message shown on a 500" $EH 'status < 500 ?' 'status <= 500 ?'
run "message hidden on a 4xx" $EH 'status < 500 ?' 'status < 400 ?'
BODY='const body = { error: message === undefined ? { code } : { code, message } };'
LEAK='Error.isError(error) ? error.message : message'
STACK='Error.isError(error) ? error.stack : 0'
run "bug message in the body" $EH "$BODY" \
  "const body = { error: { code, message: $LEAK } };"
run "bug stack in the body" $EH "$BODY" \
  "const body = { error: { code, message, stack: $STACK } };"
run "bug is operational" $EH 'return shape(500, "INTERNAL", "", false);' \
  'return shape(500, "INTERNAL", "", true);'
run "bug code not INTERNAL" $EH '"INTERNAL", "", false' '"UNKNOWN", "", false'
APP='return shape(STATUS_BY_CODE[code], code, error.message, true);'
run "AppError not operational" $EH "$APP" \
  'return shape(STATUS_BY_CODE[code], code, error.message, false);'
run "AppError code replaced" $EH "$APP" \
  'return shape(STATUS_BY_CODE[code], "ERROR", error.message, true);'
run "HttpError status ignored" $EH 'shape(error.status, error.code' \
  'shape(400, error.code'
run "HttpError code ignored" $EH 'shape(error.status, error.code' \
  'shape(error.status, "HTTP"'
run "URIError mapping removed" $EH \
  'if (error instanceof URIError) return shape(400, "BAD_URL", "bad %-escape", true);' ''
run "URIError code changed" $EH '"BAD_URL", "bad %-escape"' '"BAD_PATH", "bad %-escape"'
run "ECONNRESET not a leaving code" $EH '"ECONNRESET", "EPIPE"' '"EPIPES", "EPIPE"'
run "EPIPE not a leaving code" $EH '"EPIPE", "ERR_STREAM' '"EPIPES", "ERR_STREAM'
run "premature close not a leaving code" $EH '"ERR_STREAM_PREMATURE_CLOSE", "ABORT' \
  '"ERR_STREAM_PREMATURE", "ABORT'
run "ABORT_ERR not a leaving code" $EH '"ABORT_ERR"]' '"ABORTED"]'
run "client left not flagged" $EH \
  'code: raw, operational: true, clientGone: true' \
  'code: raw, operational: true, clientGone: false'
run "client left logged at error" $EH 'log.info("client left"' 'log.error("client left"'
run "client left logged at warn" $EH 'log.info("client left"' 'log.warn("client left"'
run "client left not logged" $EH 'log.info("client left", { code: mapped.code });' ''
run "client left: socket kept" $EH \
  'return void res.destroy(); // nobody is listening: write nothing' 'return;'
run "5xx logged at warn" $EH 'log.error("request failed"' 'log.warn("request failed"'
run "5xx not logged" $EH \
  'if (mapped.status >= 500) log.error("request failed", { code: mapped.code, error });' \
  'if (mapped.status >= 500) void 0;'
run "500 logged as a warning (> not >=)" $EH 'mapped.status >= 500) log.error' \
  'mapped.status > 500) log.error'
run "log without the error" $EH '{ code: mapped.code, error }' '{ code: mapped.code }'
run "4xx logged at error" $EH 'log.warn("request rejected"' 'log.error("request rejected"'
run "4xx not logged" $EH \
  'else log.warn("request rejected", { code: mapped.code, status: mapped.status });' ';'
run "4xx log without the status" $EH '{ code: mapped.code, status: mapped.status }' \
  '{ code: mapped.code }'
run "headers-sent check removed" $EH \
  'if (res.headersSent) return void res.destroy(); // too late for a status line' ''
run "headers-sent: end, not destroy" $EH \
  'if (res.headersSent) return void res.destroy();' \
  'if (res.headersSent) return void res.end();'
run "413 does not close the connection" $EH \
  'if (mapped.status === 413) headers["connection"] = "close";' ''
run "every 4xx closes the connection" $EH 'mapped.status === 413' 'mapped.status >= 400'
run "content type dropped" $EH '{ "content-type": "application/json" }' '{}'
echo "-- http-server.mts"
run "no access line" $HS \
  'log.info("access", { method: req.method, status: res.statusCode });' ''
run "access listener not bound" $HS 'res.on("close", bindContext(() => {' \
  'res.on("close", (() => {'
run "access line on finish, not close" $HS 'res.on("close", bindContext' \
  'res.on("finish", bindContext'
run "access line without status" $HS '{ method: req.method, status: res.statusCode }' \
  '{ method: req.method }'
run "tenant not on the lines" $HS 'const log = logger.child({ tenantId });' \
  'const log = logger;'
run "tenant default is none" $HS '?? "unknown"' '?? "none"'
run "tenant header not checked" $HS 'safe(req.headers["x-tenant-id"])' \
  '(req.headers["x-tenant-id"] as string | undefined)'
run "route errors dropped" $HS \
  '.catch((error: unknown) => handleError(res, error, log));' '.catch(() => {});'
run "handleError given the root logger" $HS 'handleError(res, error, log)' \
  'handleError(res, error, logger)'
run "logger option ignored" $HS 'const logger = options.logger ?? silentLogger;' \
  'const logger = silentLogger;'
run "default logger writes to stdout" $HS \
  'const logger = options.logger ?? silentLogger;' \
  'const logger = options.logger ?? createLogger({ sink: stdoutSink() });' \
  $HS 'import { silentLogger } from' \
  'import { createLogger, stdoutSink, silentLogger } from'
run "body limit default one over" $HS 'bodyLimit = 1_048_576' 'bodyLimit = 1_048_577'
run "request id bound 65" $HS '{1,64}' '{1,65}'
run "request id bound removed" $HS '/^[\w.-]{1,64}$/' '/^[\w.-]+$/'
run "request id bound 63" $HS '{1,64}' '{1,63}'
run "request id not echoed" $HS 'res.setHeader("x-request-id", requestId);' ''
run "request id always generated" $HS \
  'safe(req.headers["x-request-id"]) ?? randomUUID()' 'randomUUID()'
run "request id with a space allowed" $HS '/^[\w.-]{1,64}$/' '/^[\w. -]{1,64}$/'
echo "-- process-handlers.mts"
run "exit code 0" $PH 'EXIT_FAILURE = 1;' 'EXIT_FAILURE = 0;'
run "exit code 2" $PH 'EXIT_FAILURE = 1;' 'EXIT_FAILURE = 2;'
run "no double-log guard" $PH \
  'if (dying) return; // a second failure while dying logs nothing more' ''
run "dying never set" $PH '    dying = true;' ''
run "failure not logged" $PH 'log.error("process failing", { origin, error });' ''
run "exit before the log line" $PH \
  $'log.error("process failing", { origin, error });\n    exit(EXIT_FAILURE);' \
  $'exit(EXIT_FAILURE);\n    log.error("process failing", { origin, error });'
run "failure logged at warn" $PH 'log.error("process failing"' \
  'log.warn("process failing"'
run "failure logged without the error" $PH '{ origin, error }' '{ origin }'
run "origin not kept" $PH 'fatal(origin, error);' 'fatal("exception", error);'
run "uncaught exception does not exit" $PH \
  'const onException = (error: Error, origin: string): void => fatal(origin, error);' \
  'const onException = (error: Error, origin: string): void =>
    void log.error(origin, { error });'
run "rejection only logged" $PH \
  'const onRejection = (reason: unknown): void => fatal("unhandledRejection", reason);' \
  'const onRejection = (reason: unknown): void =>
    void log.error("rejection", { reason });'
WARN='const onWarning = (warning: Error): void =>'
WARN="$WARN log.warn(\"process warning\", { warning });"
run "warning exits" $PH "$WARN" \
  'const onWarning = (warning: Error): void => {
    log.warn("process warning", { warning }); exit(1); };'
run "warning logged at error" $PH 'log.warn("process warning"' \
  'log.error("process warning"'
run "warning not logged" $PH 'log.warn("process warning", { warning })' 'void warning'
run "dispose leaves the warning listener" $PH \
  '    target.off("warning", onWarning);' ''
run "dispose leaves the rejection listener" $PH \
  '    target.off("unhandledRejection", onRejection);' ''
run "dispose leaves the exception listener" $PH \
  '    target.off("uncaughtException", onException);' ''
run "warning listener not installed" $PH '  target.on("warning", onWarning);' ''
run "default exit does nothing" $PH 'exit = process.exit }' 'exit = () => {} }'
run "default target is a new emitter" $PH 'target = process,' \
  'target = new EventEmitter(),' \
  $PH 'import type { EventEmitter }' 'import { EventEmitter }'
run "EXIT_CONFIG 3" $PH 'EXIT_CONFIG = 2;' 'EXIT_CONFIG = 3;'
echo "-- serve.mts"
run "exit 1 on a bad configuration" $SV 'process.exit(EXIT_CONFIG);' 'process.exit(1);'
run "bad configuration: exit 0" $SV 'process.exit(EXIT_CONFIG);' 'process.exit(0);'
run "environment beats the flag" $SV 'env["PORT"] = values.port;' \
  'env["PORT"] ??= values.port;'
run "handlers not installed" $SV 'installProcessHandlers({ log: crashLog });' ''
run "crash logger writes asynchronously" $SV \
  'sink: (line) => void writeSync(1, `${line}\n`)' 'sink: stdoutSink()'
run "level from the configuration ignored" $SV 'level: config.LOG_LEVEL' \
  'level: "debug"'
run "port from the configuration ignored" $SV 'listen(server, config.PORT)' \
  'listen(server, 3661)'
echo "mutants: $total, survivors: $survived"

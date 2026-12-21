#!/usr/bin/env bash
# file: examples/4.7/exercises/probe-mutants.sh
# Usage (repository root): bash examples/4.7/exercises/probe-mutants.sh
# Section 4.7.14: one deliberate bug at a time in a solution; its check must fail. The
# solution files are copied aside and restored on exit.
cd "$(dirname "$0")/../../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
S=examples/4.7/solutions
BODY=$S/ex-body/body.mts
FETCH=$S/ex-fetch/fetch-json.mts
BK=$(mktemp -d)
cp $BODY $BK/body.mts && cp $FETCH $BK/fetch-json.mts
restore() { cp $BK/body.mts $BODY; cp $BK/fetch-json.mts $FETCH; }
trap 'restore; rm -rf "$BK"' EXIT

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
run() { # label, check name, file, old, new
  restore
  echo "== $1"
  mutate "$3" "$4" "$5" || return
  SOLUTION=1 timeout 60 node examples/4.7/exercises/ex-$2/check-$2.mjs > $BK/out.txt 2>&1
  echo "exit $?"
  grep '^FAIL ' $BK/out.txt | sed 's/^/   /'
}

echo '$ bash examples/4.7/exercises/probe-mutants.sh'
run "declared-length check removed" body $BODY \
  'if (declared > limit) throw new BodyTooLarge(limit);' ''
run "declared-length check as >=" body $BODY \
  'if (declared > limit)' 'if (declared >= limit)'
run "counted check as >=" body $BODY 'if (size > limit)' 'if (size >= limit)'
run "body read only for a 2xx reply" fetch $FETCH \
  'const text = await res.text(); // always read to the end (Section 4.7.7)' \
  'const text = res.ok ? await res.text() : "";'
restore
cmp -s $BK/body.mts $BODY && cmp -s $BK/fetch-json.mts $FETCH \
  && echo "after restore: both solution files equal the originals"

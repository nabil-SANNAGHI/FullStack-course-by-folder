#!/usr/bin/env bash
# file: examples/4.8/env-flags.sh
# Layering with --env-file: two files, the environment, a missing file, NODE_OPTIONS.
# Run from the repository root. The sandbox sets NODE_OPTIONS, so each child unsets it.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
root=$(pwd)
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
cd "$dir" || exit 1
printf 'PORT=4000\nA=file1\n' > a.env
printf 'A=file2\nB=file2\n' > b.env
printf 'NODE_OPTIONS=--max-old-space-size=64\n' > opts.env
show='console.log("PORT", process.env.PORT, "A", process.env.A, "B", process.env.B)'
heap='console.log("heap MiB", Math.round(v8.getHeapStatistics().heap_size_limit/2**20))'
echo '$ PORT=1 node --env-file=a.env --env-file=b.env -p ...'
env -u NODE_OPTIONS PORT=1 timeout 20 node --env-file=a.env --env-file=b.env -e "$show"
echo '$ node --env-file=nope.env -p 1'
env -u NODE_OPTIONS timeout 20 node --env-file=nope.env -p 1 > out.txt 2> err.txt
echo "exit $?, stdout bytes $(wc -c < out.txt), stderr: $(cat err.txt)"
echo '$ node --env-file-if-exists=nope.env -p 1'
env -u NODE_OPTIONS timeout 20 node --env-file-if-exists=nope.env -p 1 \
  > out.txt 2> err.txt
echo "exit $?, stdout: $(cat out.txt), stderr: $(cat err.txt)"
echo '$ NODE_OPTIONS=--max-old-space-size=64 in opts.env, three runs'
env -u NODE_OPTIONS timeout 20 node -e "$heap"
env -u NODE_OPTIONS timeout 20 node --env-file=opts.env -e "$heap"
env -u NODE_OPTIONS timeout 20 node -e "process.loadEnvFile('opts.env'); $heap"
cd "$root" || exit 1

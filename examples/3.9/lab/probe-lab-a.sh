#!/usr/bin/env bash
# file: examples/3.9/lab/probe-lab-a.sh
# Usage (repository root): bash examples/3.9/lab/probe-lab-a.sh
# Section 3.9.10 verification: build table, tags, search files, card, proxy effect.
# Builds first, every wait is bounded, only the server it started is killed.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/../probe-lib.sh"
cd "$here/../../../acme-orders"
PORT=3391
server=0
card="$(mktemp)"
trap '[ "$server" != 0 ] && kill -- -"$server" 2>/dev/null; rm -f "$card"; true' EXIT
show() { echo "\$ $1"; eval "$1"; }

echo '$ cd acme-orders'
echo '$ npm run build:web-next | sed -n "/^Route/,\$p"'
npm run build:web-next | sed 's/\x1b\[[0-9;]*m//g' | sed -n '/^Route/,$p'
if curl -s -o /dev/null --max-time 1 http://localhost:$PORT/; then
  echo "port $PORT is already in use; stop that server first" >&2
  exit 1
fi
setsid npm --prefix web-next run start -- -p $PORT >"$(mktemp)" 2>&1 &
server=$!
wait_for http://localhost:$PORT/catalog

U=localhost:$PORT
echo "\$ export U=localhost:$PORT"
export P=$U/catalog/tea-01
echo '$ export P=$U/catalog/tea-01'
show "curl -s \$P | grep -o '<title>[^<]*\|<meta name=\"description\"[^>]*>'"
show "curl -s \$P | grep -o '<link rel=\"canonical\"[^>]*>'"
show "curl -s \$U/catalog | grep -o '<title>[^<]*'"
show "curl -s \$U/catalog/nope | grep -o '<title>[^<]*'"
show "curl -s \$P | grep -o '<meta property=\"og:[^>]*>' | grep -v '\"og:image\"'"
show "curl -s \$P | grep -o '\"og:image\" content=\"[^\"]*' | sed 's/.*=\"//' | tr '?' '\\n'"
show "curl -s \$P | grep -o '{\"@context[^<]*'"
show "curl -s \$P | grep -o '</head>\|<title>' | tr '\n' ' '; echo"
show "curl -s -A facebookexternalhit/1.1 \$P | grep -o '</head>\|<title>' | tr '\n' ' '; echo"

h_def='h() { grep -i "^HTTP\|^content-type\|^cache-control\|^x-nextjs" | tr -d "\r"; }'
echo "\$ $h_def"
eval "$h_def"
show 'curl -si $U/robots.txt | h'
show 'curl -s $U/robots.txt'
show 'curl -si $U/sitemap.xml | h'
show "curl -s \$U/sitemap.xml | grep -o '<loc>[^<]*</loc>'"

echo '$ IMG=$(curl -s $P | grep -o "\"og:image\" content=\"[^\"]*" | sed "s#.*com##")'
IMG=$(curl -s $P | grep -o '"og:image" content="[^"]*' | sed 's#.*com##')
echo '$ echo $IMG | sed "s/?.*//"'
echo "$IMG" | sed 's/?.*//'
show 'curl -s -D - -o /dev/null $U$IMG | h'
echo '$ curl -s -o card.png $U$IMG; identify -format "%m %wx%h\n" card.png'
curl -s -o "$card" "$U$IMG"; identify -format '%m %wx%h\n' "$card"
echo '$ curl -s -o /dev/null -w "%{http_code}\n" $U${IMG/tea-01/nope}'
curl -s -o /dev/null -w '%{http_code}\n' "$U${IMG/tea-01/nope}"
echo '$ curl -s -o /dev/null -w "%{http_code}\n" $U/catalog/tea-01/opengraph-image'
curl -s -o /dev/null -w '%{http_code}\n' "$U/catalog/tea-01/opengraph-image"

echo '# Proxy: same bytes with a tenant cookie and a forged x-tenant-id (cmp is silent)'
echo "\$ X='-b tenant=globex -H x-tenant-id:evil'"
X='-b tenant=globex -H x-tenant-id:evil'
for f in /robots.txt /sitemap.xml '$IMG'; do
  g=$f; [ "$f" = '$IMG' ] && f=$IMG
  echo "\$ cmp <(curl -s \$U$g) <(curl -s \$X \$U$g) && echo identical"
  cmp <(curl -s "$U$f") <(curl -s $X "$U$f") && echo identical
done

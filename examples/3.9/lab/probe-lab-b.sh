#!/usr/bin/env bash
# file: examples/3.9/lab/probe-lab-b.sh
# Usage (repository root): bash examples/3.9/lab/probe-lab-b.sh
# Section 3.9.11 verification: build table, image HTML, optimizer, font, locale, proxy.
# Builds first, every wait is bounded, only the server it started is killed.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/../probe-lib.sh"
cd "$here/../../../acme-orders"
PORT=3392
server=0
log="$(mktemp)"
trap '[ "$server" != 0 ] && kill -- -"$server" 2>/dev/null; rm -f "$log"; true' EXIT
show() { echo "\$ $1"; eval "$1"; }

echo '$ cd acme-orders'
echo '$ npm run build:web-next | sed -n "/^Route/,\$p"'
npm run build:web-next | sed 's/\x1b\[[0-9;]*m//g' | sed -n '/^Route/,$p'
if curl -s -o /dev/null --max-time 1 http://localhost:$PORT/; then
  echo "port $PORT is already in use; stop that server first" >&2
  exit 1
fi
rm -rf web-next/.next/cache/images
setsid npm --prefix web-next run start -- -p $PORT >"$log" 2>&1 &
server=$!
wait_for http://localhost:$PORT/catalog

echo "\$ export U=localhost:$PORT"
U=localhost:$PORT
echo '$ export P=$U/catalog/tea-01'
P=$U/catalog/tea-01
echo '$ img() { curl -s $P | grep -o "<img[^>]*>"; }'
img() { curl -s $P | grep -o '<img[^>]*>'; }
show "img | grep -o 'sizes=\"[^\"]*\"'"
show "img | grep -o ' [0-9]*w[,\"]' | tr -d ',\" ' | tr '\n' ' '; echo"
show "img | grep -o 'src=\"[^\"]*\"'"
show "img | grep -c 'loading='"
show "curl -s \$P | grep -o '<link rel=\"preload\" as=\"image\"' | wc -l"

echo '# The optimizer'
echo '$ h() { grep -ai "^HTTP\|^content-type\|^cache-control\|^x-nextjs" | tr -d "\r"; }'
h() { grep -ai "^HTTP\|^content-type\|^cache-control\|^x-nextjs" | tr -d "\r"; }
echo '$ O="$U/_next/image?url=%2Fproducts%2Ftea-01.jpg"'
O="$U/_next/image?url=%2Fproducts%2Ftea-01.jpg"
show 'curl -s -D - -o /dev/null -H "Accept: image/webp" "$O&w=640&q=75" | h'
show 'curl -s -D - -o /dev/null -H "Accept: image/webp" "$O&w=640&q=75" | h | tail -1'
show 'curl -s -H "Accept: image/webp" "$O&w=640&q=75" | wc -c'
show 'curl -s $U/products/tea-01.jpg | wc -c'
echo '$ I="$U/_next/image?url="'
I="$U/_next/image?url="
for u in "$O&w=700&q=75" "$O&w=640&q=80" "${I}%2Fproducts%2Ftea-01.jpg%3Fv%3D2&w=640&q=75" "${I}%2Ffavicon.ico&w=640&q=75" "${I}%2Fproducts%2Fnope.jpg&w=640&q=75"; do
  p=${u/$O/\$O}; p=${p/$I/\${I\}}
  echo "\$ curl -s -w ' %{http_code}\n' \"$p\""
  curl -s -w ' %{http_code}\n' "$u"
done

echo '# The font'
echo '$ cd web-next'
cd web-next
show "curl -s \$P | grep -o '<html[^>]*>'"
show "curl -sI \$P | grep -i '^link:' | tr -d '\\r' | tr ';' '\\n'"
echo '$ css=$(ls .next/static/chunks/*.css)'
css=$(ls .next/static/chunks/*.css)
show "grep -o '@font-face{[^}]*}' \$css | tr ';' '\\n'"
echo '$ F=$(curl -sI $P | grep -io "</[^>]*woff2" | tr -d "<")'
F=$(curl -sI $P | grep -io '</[^>]*woff2' | tr -d '<')
show 'curl -s -D - -o /dev/null $U$F | h; curl -s $U$F | wc -c'
echo '$ cd ..'
cd ..

echo '# The locale'
echo '$ s() { sed "s/<!-- -->//g"; }'
s() { sed 's/<!-- -->//g'; }
echo '$ m() { s | grep -o "<p>[^<]*</p>\|ready\">[^<]*\|<html lang=\"[a-z]*\""; }'
m() { s | grep -o '<p>[^<]*</p>\|ready">[^<]*\|<html lang="[a-z]*"'; }
show 'curl -s $P | m'
show 'curl -s -H "Accept-Language: ja-JP,ja;q=0.9,en;q=0.8" $P | m'
show 'curl -s -b locale=ja $P | m'
show 'curl -s -b locale=en -H "Accept-Language: ja" $P | m'
show 'curl -s -b locale=fr -H "Accept-Language: ja" $P | m | tail -2'
show 'curl -s -b locale=ja $U/catalog/tea-02 | m | tail -2'

echo '# Proxy: same bytes with a tenant cookie and a forged x-tenant-id'
echo "\$ X='-b tenant=globex -H x-tenant-id:evil'"
X='-b tenant=globex -H x-tenant-id:evil'
echo '$ J=$U/products/tea-01.jpg'
J=$U/products/tea-01.jpg
echo '$ cmp <(curl -s $J) <(curl -s $X $J) && echo identical'
cmp <(curl -s "$J") <(curl -s $X "$J") && echo identical

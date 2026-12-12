# file: examples/3.9/image-app/ask.sh
# Source this file, then: ask 'url=%2Fproducts%2Ftea-01.jpg&w=640&q=75'
# Prints the status and content type; prints the body only when it is an error text.
ask() {
  curl -s -H 'Accept: image/webp' -o out.bin \
    -w '%{http_code} %{content_type}\n' "localhost:${ASK_PORT:-3386}/_next/image?$1"
  if [ "$(head -c1 out.bin)" = '"' ]; then cat out.bin; echo; fi
}

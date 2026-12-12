#!/usr/bin/env bash
# file: examples/3.9/image-app/make-images.sh
# Makes the three flat-gradient product images (ImageMagick 6.9.12-98, `convert`).
# The JPEGs are committed; run this only to recreate them.
set -eu
cd "$(dirname "$0")"
mkdir -p public/products
convert -size 1600x1000 gradient:'#2e7d32-#c8e6c9' public/products/tea-01.jpg
convert -size 1600x1000 gradient:'#6a1b9a-#e1bee7' public/products/tea-02.jpg
convert -size 1600x1000 gradient:'#e65100-#ffe0b2' public/products/cup-02.jpg

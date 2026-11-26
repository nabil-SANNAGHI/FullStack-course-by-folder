#!/usr/bin/env bash
# file: scripts/build-pdf.sh
# Builds build/book.pdf from book/**/*.md with Pandoc, in reading order, with a
# table of contents.
#
# Usage: bash scripts/build-pdf.sh            (run from the repository root)
#
# Requirements: Pandoc and a LaTeX engine (XeLaTeX by default). Override with
#   PDF_ENGINE=lualatex bash scripts/build-pdf.sh
#
# Section numbers: headings already carry their numbers ("## 1.1.3 ..."), so this
# script does not pass --number-sections; that would print every number twice.
#
# Mermaid: Pandoc does not render ```mermaid blocks by itself; they appear as code.
# To render them as images, install a filter such as mermaid-filter
# (npm install --global mermaid-filter) and run:
#   MERMAID_FILTER=mermaid-filter bash scripts/build-pdf.sh
#
# Code colors: scripts/pandoc/code-languages.lua maps the book's ts/tsx/js fence tags
# to Pandoc highlighter names. HIGHLIGHT_STYLE picks the color theme.
#
# Callouts (::: tip, ::: warning, ...) are Pandoc fenced divs. Without a custom Lua
# filter or LaTeX template they render as plain paragraphs in the PDF.
set -euo pipefail

cd "$(dirname "$0")/.."

BOOK_DIR="${BOOK_DIR:-book}"
OUT_DIR="${OUT_DIR:-build}"
OUT_FILE="${OUT_FILE:-$OUT_DIR/book.pdf}"
PDF_ENGINE="${PDF_ENGINE:-xelatex}"
MONO_FONT="${MONO_FONT:-Menlo}"

if ! command -v pandoc >/dev/null 2>&1; then
  echo "build-pdf: pandoc is not installed." >&2
  exit 1
fi
if [[ "$OUT_FILE" == *.pdf ]] && ! command -v "$PDF_ENGINE" >/dev/null 2>&1; then
  echo "build-pdf: PDF engine '$PDF_ENGINE' is not installed." >&2
  exit 1
fi

# Natural sort order (1.2 before 1.10), shared with check-book.mjs.
files=()
while IFS= read -r file; do
  files+=("$file")
done < <(node --input-type=module -e '
  import { listBookFiles } from "./scripts/lib/book.mjs";
  for (const file of await listBookFiles(process.argv[1])) console.log(file);
' "$BOOK_DIR")

if [[ ${#files[@]} -eq 0 ]]; then
  echo "build-pdf: no Markdown files under $BOOK_DIR/." >&2
  exit 1
fi

filters=()
if [[ -n "${MERMAID_FILTER:-}" ]]; then
  filters+=(--filter "$MERMAID_FILTER")
fi

mkdir -p "$(dirname "$OUT_FILE")"

# Pandoc concatenates the input files in the order given, with a blank line between.
pandoc "${files[@]}" \
  --from markdown \
  --standalone \
  --toc \
  --toc-depth=2 \
  --pdf-engine="$PDF_ENGINE" \
  --lua-filter scripts/pandoc/code-languages.lua \
  --syntax-highlighting "${HIGHLIGHT_STYLE:-pygments}" \
  ${filters[@]+"${filters[@]}"} \
  --metadata title="Senior Full-Stack Developer: The Complete Course" \
  --variable documentclass=book \
  --variable classoption=oneside \
  --variable geometry:margin=2cm \
  --variable fontsize=10pt \
  --variable monofont="$MONO_FONT" \
  --output "$OUT_FILE"

echo "build-pdf: wrote $OUT_FILE from ${#files[@]} file(s)."

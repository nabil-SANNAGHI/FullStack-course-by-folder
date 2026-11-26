-- file: scripts/pandoc/code-languages.lua
-- The book tags code fences ts, tsx and js (style guide section 8). Pandoc's
-- highlighter does not know those short names, so those blocks were printed
-- without colors. This filter maps them to highlighter names at build time only;
-- the Markdown sources keep their tags. TSX_LANG overrides the tsx mapping.
local map = {
  ts = "typescript",
  tsx = os.getenv("TSX_LANG") or "javascriptreact",
  js = "javascript",
  mjs = "javascript",
  mts = "typescript",
}

function CodeBlock(block)
  local lang = block.classes[1]
  if lang and map[lang] then
    block.classes[1] = map[lang]
  end
  return block
end

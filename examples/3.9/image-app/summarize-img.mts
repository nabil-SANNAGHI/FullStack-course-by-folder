// file: examples/3.9/image-app/summarize-img.mts
// Reads an HTML page on stdin and prints one line per <img>: the attributes that
// decide which file a browser asks for.
const html = await new Promise<string>((resolve) => {
  let text = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk: string) => (text += chunk));
  process.stdin.on("end", () => resolve(text));
});

function attr(tag: string, name: string): string {
  const match = tag.match(new RegExp(` ${name}="([^"]*)"`));
  return match?.[1] ?? "none";
}

for (const tag of html.match(/<img[^>]*>/g) ?? []) {
  const set = attr(tag, "srcSet").replaceAll("&amp;", "&");
  const entries = set.split(", ").map((e) => e.match(/w=(\d+)&q=\d+ (\w+)/));
  const widths = entries.map((e) => (e?.[2]?.endsWith("x") ? `${e[1]} ${e[2]}` : e?.[1]));
  const src = attr(tag, "src").replaceAll("&amp;", "&").match(/w=(\d+)&q=(\d+)/);
  const [w, h] = [attr(tag, "width"), attr(tag, "height")];
  const size = w === "none" ? "none" : `${w}x${h}`;
  console.log(`${attr(tag, "alt")}: sizes=${attr(tag, "sizes")} size=${size}`);
  console.log(`  srcSet widths (${widths.length}): ${widths.join(",")}`);
  console.log(`  src w=${src?.[1]} q=${src?.[2]} loading=${attr(tag, "loading")}`);
}

// file: examples/3.9/image-app/local-image-server.mjs
// Fixture only: serves one file, on the loopback address only, on port 3387.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const file = new URL("./public/products/tea-01.jpg", import.meta.url);

createServer(async (req, res) => {
  if (req.url !== "/tea.jpg") {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { "content-type": "image/jpeg" });
  res.end(await readFile(file));
}).listen(3387, "127.0.0.1");

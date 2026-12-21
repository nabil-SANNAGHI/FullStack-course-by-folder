// file: examples/4.7/tls.mts
// TLS: a self-signed certificate made in a temp dir (test only), four outcomes.
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import https from "node:https";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import tls from "node:tls";

const limit = () => AbortSignal.timeout(5000);
const dir = mkdtempSync(path.join(tmpdir(), "acme-tls-"));
let server: https.Server | undefined;
try {
  const keyFile = path.join(dir, "key.pem");
  const certFile = path.join(dir, "cert.pem");
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes",
    "-days", "1", "-keyout", keyFile, "-out", certFile, "-subj", "/CN=localhost",
    "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1"], { stdio: "ignore" });
  const cli = execFileSync("openssl", ["version"]).toString().split(" ");
  console.log("made by:", cli.slice(0, 2).join(" "), "| Node bundles OpenSSL",
    process.versions.openssl);
  const ca = readFileSync(certFile);
  server = https.createServer({ key: readFileSync(keyFile), cert: ca },
    (_req, res) => res.end("secure hello"));
  server.listen(0, "127.0.0.1");
  await once(server, "listening", { signal: limit() });
  const port = (server.address() as AddressInfo).port;
  const get = (options: https.RequestOptions) =>
    new Promise<string>((resolve) => {
      https.get(`https://localhost:${port}/`, { agent: false, ...options }, (res) => {
        res.resume().on("end", () => resolve(`status ${res.statusCode}`));
      }).on("error", (err: NodeJS.ErrnoException) => resolve(String(err.code)));
    });
  console.log("no ca:     ", await get({ signal: limit() }));
  console.log("with ca:   ", await get({ ca, signal: limit() }));
  const wrong = { ca, host: "127.0.0.1", servername: "wrong.example" };
  console.log("wrong name:", await get({ ...wrong, signal: limit() }));
  const socket = tls.connect({ port, host: "127.0.0.1", ca, servername: "localhost" });
  await once(socket, "secureConnect", { signal: limit() });
  console.log("handshake: ", socket.getProtocol(), "authorized", socket.authorized);
  socket.destroy();
} finally {
  server?.closeAllConnections();
  server?.close();
  rmSync(dir, { recursive: true, force: true });
}

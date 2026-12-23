// file: examples/4.11/image/check.mts
// The image's health check: exit 0 when /livez answers 2xx, else 1. No curl needed.
try {
  const res = await fetch("http://127.0.0.1:3000/livez");
  process.exit(res.ok ? 0 : 1);
} catch {
  process.exit(1);
}

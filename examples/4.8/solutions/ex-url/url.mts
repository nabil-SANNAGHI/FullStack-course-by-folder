// file: examples/4.8/solutions/ex-url/url.mts
// Solution to exercise 2 (Section 4.8.16): parse with `URL`, clear the
// credentials, rebuild the query with the secret values replaced.
export const REDACTED = "[redacted]";

// The same deny-list as the logger of Section 4.8.7.
export const SECRET_NAME = /authorization|cookie|password|secret|token|api[-_]?key/i;

export function redactUrl(text: string): string {
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return "[invalid url]"; // the message of the error would hold the input
  }
  url.username = "";
  url.password = "";
  const query = new URLSearchParams();
  for (const [name, value] of url.searchParams) {
    query.append(name, SECRET_NAME.test(name) ? REDACTED : value);
  }
  url.search = query.toString();
  return url.toString();
}

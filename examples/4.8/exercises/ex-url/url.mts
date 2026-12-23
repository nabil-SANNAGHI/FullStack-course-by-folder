// file: examples/4.8/exercises/ex-url/url.mts
// Exercise 2 (Section 4.8.7): make a URL safe to log. Remove `user:password@` and
// replace the value of each query parameter whose name looks like a secret with
// REDACTED. Keep the scheme, host, port, path, fragment and every other parameter. Text
// that is not a URL becomes "[invalid url]": never throw and never repeat the input.
// Today the URL is returned as it came. Fix it.
export const REDACTED = "[redacted]";

// The same deny-list as the logger of Section 4.8.7.
export const SECRET_NAME = /authorization|cookie|password|secret|token|api[-_]?key/i;

export function redactUrl(text: string): string {
  return text;
}

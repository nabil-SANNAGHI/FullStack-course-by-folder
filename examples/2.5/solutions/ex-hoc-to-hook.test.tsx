// file: examples/2.5/solutions/ex-hoc-to-hook.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToString } from "react-dom/server";
import { After, Before, CurrentUserProvider, type User } from "./ex-hoc-to-hook.tsx";

const clerk: User = { name: "Ada", role: "clerk" };

// The same test runs against both versions: the conversion must not change output.
for (const [name, { Greeting, Badge, Delete }] of Object.entries({ Before, After })) {
  test(`${name}: greets the user, shows the role, disables Delete for a clerk`, () => {
    const html = renderToString(
      <CurrentUserProvider user={clerk}>
        <Greeting />
        <Badge />
        <Delete orderId="A-1" />
      </CurrentUserProvider>,
    );
    assert.equal(html, "<p>Hi <!-- -->Ada</p><span>clerk</span>" +
      "<button disabled=\"\">Delete <!-- -->A-1</button>");
  });
}

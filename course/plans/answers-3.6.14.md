# Answers draft for 3.6.14 (copy into the Answer Key, Section 3.6.15)

Status: draft by the 3.6.14 writer. Every answer names the saved file or section it
rests on. Do not add claims beyond these (no other browsers, no `next dev`, no cause for
the blank no-JavaScript page, no cause for the `refresh()` and `partialPrefetching`
result). "Chrome" means Chrome 158.0.8127.36 through Playwright 1.63.0 against
`next start`, Next.js 16.4.6.

## Self-check quiz (definite answers)

1. `POST` only. The hidden field is named `$ACTION_ID_` followed by the build's hash
   (shown as `$ACTION_ID_...` in the output). Source: Section 3.6.2 (only `POST` can
   invoke an action); `examples/3.6/quiz/action-id-probe-output.txt` (re-run for this
   section; the hidden field name and the `POST`); `examples/3.6/forms-probe-output.txt`.
2. The build fails, with `Error: Only async functions are allowed to be exported in a
   "use server" file.` at the file and line of the constant. Fix: move the constant to an
   ordinary module. Source: Section 3.6.3; `examples/3.6/seam-probe-output.txt`;
   `examples/3.6/broken/sync-export.ts`.
3. `303` (See Other), and Chrome lands on `/outcomes/orders/o-5`, the order page.
   Source: `examples/3.6/outcomes-probe-output.txt`, "JavaScript off, typed form, SKU
   MUG-05: POST document 303 (/outcomes/orders/o-5)"; Section 3.6.9.
4. Right after the click: cached price 100 (read 1), live price 101. In the next two
   requests the cached price still read 100 (read 1) while the live price read 101: the
   data cache never heard of the write. Source:
   `examples/3.6/invalidate-probe-output.txt` ("refresh" block); Section 3.6.8.
5. The second. After the click the page kept 100; request 1 later still read 100 (read
   1); request 2 later read 101 (read 2). Source: same file, "revalidateTag max" block;
   Section 3.6.8.
6. `200 OK` with no `Location` header, and the server log holds `placeTrapped: catch
   block ran`. The order was stored anyway (`"orders":["o-1"]` in `/api/state`). With
   `redirect()` after the `try` the answer is `303` with `Location: /trap/done`.
   Source: `examples/3.6/clinic-silent-output.txt` (mistake 2); Section 3.6.12.
7. One order. Chrome sent one `POST` ("pending: 1 POST(s) sent; orders ["o-1"]"). Two
   overlapping `curl` posts with no request id made two orders (`"orders":["o-1",
   "o-2"]`). Source: `examples/3.6/clinic-double-output.txt`; Section 3.6.12.
8. No. 500 ms after the click the button still read "Add (hook in the form's
   component)" with `disabled false` (the log shows the action ran and stored `MUG-02`).
   The hook must sit in a component rendered inside the form. Source:
   `examples/3.6/pending-probe-output.txt` ("same:" lines); Section 3.6.6.
9. One of seven: "no holes" (`<html>` true, 178 visible characters). The other six,
   including "layout hole only" and "cart hole only", answered `200` without `<html>` and
   with 0 visible characters. Source: `examples/3.6/lab-publish-blank-output.txt`;
   Section 3.6.11.

## Interview model answers

1. The browser sends an HTTP `POST` to the page's own URL. Without JavaScript the form
   posts `multipart/form-data` with a hidden `$ACTION_ID_<hash>` field (the response is a
   whole document); with JavaScript React sends a `fetch` with a `Next-Action` header
   (the response carries the action result, and the document survives). The client
   bundle holds only a server reference: the ID and the function name, not the body
   (`grep` for the margin string found it only in `.next/server`). A made-up ID answered
   `400` (`quiz/action-id-probe-output.txt`). Sources: Sections 3.6.2 to 3.6.4;
   `seam-probe-output.txt`, `forms-probe-output.txt`. Not tested: other browsers.
2. An action is a separate public `POST` endpoint; the page check does not run on it.
   Clinic: `/admin` showed "Staff only", yet a request with no cookie to the unchecked
   action answered `200` and `products` lost `mug-01`; the action that called `isStaff()`
   first answered `500` and changed nothing. Authorise the caller and the record inside
   every action (session, tenant, owner), as `cancelChecked` does. Sources:
   `clinic-trust-output.txt` (mistake 5), `authz-probe-output.txt`; Sections 3.6.7,
   3.6.12.
3. A bound argument (`.bind(null, "o-1")`) is plain JSON in the hidden field
   `$ACTION_0:1`; replacing it cancelled another user's order with no cookie, so it is
   untrusted input. A captured variable did not appear as plain text in the served HTML
   (the grep for `WAREHOUSE-EAST-7` found 0). That the values are encrypted with a key
   made per build is from the installed docs and was not tested; do not rely on it for
   authorisation, and test by forging requests with `curl`. Sources:
   `authz-probe-output.txt`, `seam-probe-output.txt`; Sections 3.6.3, 3.6.7.
4. The form works as HTML before JavaScript: a Server Component form renders `action=""`,
   `method="POST"` and the hidden Action ID, so the browser's own submit reaches the
   action; hydration then upgrades it to a `fetch`. A form whose action is a local
   function in a Client Component has only a `javascript:` placeholder and sent 0
   `POST`s with JavaScript off. Source: `forms-probe-output.txt`; Section 3.6.4.
5. Observed: on a route whose prerendered shell has at least one `Suspense` hole, the
   no-JavaScript `POST` answered `200` with no `<html>` and 0 visible characters, although
   the write succeeded. With no holes the whole document came back (178 visible
   characters). The cached read, `instant = false` and `partialPrefetching` changed
   nothing. `redirect()` after the write fixes success (`303`, then a full `GET`, page
   shows "Saved"). Invalid input and refusals still answer blank without JavaScript, and
   no fix for that was found. The cause was not established; the "resumes the shell
   without it" idea is a guess and must be said as one. Sources:
   `lab-publish-blank-output.txt`, `clinic-blank-output.txt`; Sections 3.6.10 to 3.6.12.
6. `redirect()` works by throwing a signal. Inside `try` the `catch` swallows it: the
   answer was `200`, the order existed, the log shows `catch block ran`, and the user
   reads "Could not save", so retries. Keep only the write in `try` and call `redirect()`
   after it; `notFound()` has the same trap. Sources: `clinic-silent-output.txt`,
   `outcomes-probe-output.txt`; Sections 3.6.9, 3.6.12.
7. With JavaScript on (invalidate-app): `updateTag` and `revalidatePath` returned the
   route and both reads were fresh at once; `refresh()` returned the route (live read
   fresh) but left the `"use cache"` value stale for later requests; `revalidateTag` with
   `"max"` returned no route, so the writer kept the old value, the next request still
   read it and the one after was fresh. Follow-up: a publish action uses
   `updateTag("products")` because the tag names the data every reader uses; it was
   chosen from these runs (Section 3.6.11). With a redirect all three calls looked
   identical in Chrome; without it only `updateTag` showed the product on a second tab's
   first reload. Not tested: `revalidateTag` together with `refresh()`. Sources:
   `invalidate-probe-output.txt`; Sections 3.6.8, 3.6.11.
8. Return a typed result for anything a real user can reach (bad input, refusal); throw
   for bugs and forged requests. Returned errors answered `200` in both modes. A thrown
   error answered `500`: with JavaScript the error boundary showed a generic React
   message and a digest (the real text only in the server log); without JavaScript a
   bare plain-text `Internal Server Error`. `notFound()` answered `404` (segment
   `not-found.tsx` with JavaScript, Next.js's default 404 page without; the reason was
   not found). Source: `outcomes-probe-output.txt`; Section 3.6.9.
9. A disabled button is UI: in Chrome it held a double click to one `POST`, but two
   overlapping `curl` posts made two orders, and a second tab posts too. An idempotent
   action claims a client-minted request id before its first `await` and ignores a
   repeat (the log shows "duplicate request id, ignored"); with the id the double click
   sent 2 `POST`s and stored 1 order. A real system adds a database unique constraint,
   because the clinic's map lives in one process. Source: `clinic-double-output.txt`;
   Section 3.6.12.
10. React calls the action with `(previousState, formData)`; leaving out the first
    parameter makes `formData` receive the previous state, and TypeScript reports
    `Type 'LineState' is not assignable to type 'FormData'`. The previous state travels
    in the hidden field `$ACTION_1:1` as plain JSON, so the client controls it: validate
    `formData` again on every call and never decide authorisation from it. Source:
    `validate-probe-output.txt`; Section 3.6.5; `broken/no-previous-*`.
11. The hook runs in the component that renders the `<form>`, not in a child: the button
    stayed enabled with unchanged text 500 ms after the click, although the action ran.
    Move it into a child such as `SubmitButton`. Without JavaScript there is no pending
    UI, only the browser's loading indicator (the document arrived after about 1.7 s).
    Follow-up: `isPending` from `useActionState` serves the component that owns the
    form; `useFormStatus` serves shared buttons (Section 3.6.6, a statement, not run).
    Source: `pending-probe-output.txt`.
12. A `"use server"` file may export only async functions: a constant stopped the build
    with `Only async functions are allowed to be exported in a "use server" file.`
    A returned `Date` and `Set` arrived; a returned function and a class instance failed
    in the browser with `Minified React error #441` (the real text is in the server
    log), so return plain data. The generic code's meaning was not looked up. Sources:
    `seam-probe-output.txt`, `clinic-serial-output.txt`; Sections 3.6.3, 3.6.12.

## Check list for the 3.6.15 writer

- Quiz items 1 to 9 map to the quiz questions in the same order.
- Interview answers are model answers; keep the "not tested" notes where marked.

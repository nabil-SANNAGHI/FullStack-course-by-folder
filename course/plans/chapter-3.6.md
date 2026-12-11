# Chapter 3.6 — Server Actions: Mutations, Validation & Revalidation

Status: approved (automatic, 2026-12-04)

Part: 03. Prerequisites: 3.5 (`updateTag`, `revalidateTag`), 3.2 (server/client boundary).

## Scope

`"use server"` modules; form actions with progressive enhancement; `useActionState` for
validation results; `useFormStatus` for pending UI; authorisation inside the action; write →
invalidate in one request; the `web-next` adoption of Cache Components deferred from 3.5.

## Verified facts already in hand

- A form action that returns a value fails to type-check: `Type 'Promise<{ error: string }>'
  is not assignable to type 'void | Promise<void>'` — return values need `useActionState`.
- A `form action={serverAction}` renders a hidden `$ACTION_ID_<hash>` input, which is the
  progressive-enhancement contract.
- A no-JS POST to the action URL without the correct multipart encoding answered `400`;
  the lab must use the browser or the exact encoding, and the chapter should say so.

## Sections (15)

| # | Section | Words |
| --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 330 |
| 2 | What a Server Action is | 440 |
| 3 | `"use server"` and the client/server seam | 460 |
| 4 | Form actions and progressive enhancement | 480 |
| 5 | `useActionState`: validation results | 460 |
| 6 | `useFormStatus` and pending UI | 400 |
| 7 | Authorisation inside the action | 460 |
| 8 | Write, then invalidate | 440 |
| 9 | Errors, redirects and `notFound` in actions | 420 |
| 10 | Lab A: the cart action in `web-next` | 440 |
| 11 | Lab B: publishing a product and invalidating | 440 |
| 12 | Clinic: silent failures and double submits | 360 |
| 13 | Exercises (6) | 220 |
| 14 | Interview (12) and quiz (9) | 980 |
| 15 | Summary, cheat sheet, answer key | 710 |

Total ~6,950. Ceilings, +10%. Revised 2026-12-11 (review resolution): section 15 target
raised from 620 to 710 words (ceiling 781) for fuller interview answers; the measured
chapter total is 6,947 prose words, within the 6,950 limit set for the raise.

## Lab

`web-next`: `src/shop/actions.ts` with `addToCartAction`, a `"use cache"` catalog read
tagged `products`, and a form on `/catalog`. Adoption of Cache Components happens here,
with the tenant cookie wrapped in Suspense as 3.5.7 requires.

## Docs

https://nextjs.org/docs/app/getting-started/updating-data,
https://nextjs.org/docs/app/api-reference/functions/use-action-state,
https://nextjs.org/docs/app/api-reference/functions/use-form-status (fetch before writing 3.6.5).

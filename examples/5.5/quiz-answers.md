<!-- file: examples/5.5/quiz-answers.md
Notes for the writer of 5.5.16 (not in the book). Quiz answers are lines of the saved
file examples/5.5/quiz/quiz-output.txt (run twice, identical, quiz-output-run1.txt);
build the key from saved files only, no new run. Section 5.5.15 prints the questions and
quiz.mts only. Quiz numbers match the first token of each output line. Print
`@@text examples/5.5/quiz/quiz-output.txt@@` after the heading "Quiz answers", then the
nine explanations in your own words (sections in brackets); write the ten interview notes
under "Interview notes" (100 to 107 words each, D44 count). -->

## Quiz answers the key must give (all nine, each citing its section)

1. `middleware > guard > interceptor:in > pipe:query > handler > interceptor:out` (5.5.2).
2. `403` (5.5.4): `false` becomes a ForbiddenException.
3. `401` (5.5.4): the exception carries its own status.
4. `404` (5.5.4): guards run only on a matched route.
5. `merge ["staff","shopper"]` (5.5.5): method then class, concatenated.
6. `3` (5.5.7): the first run plus two retries.
7. `catch-all` (5.5.9): the last registered matching filter is checked first.
8. `403` (5.5.10): `overrideGuard` does not replace an `APP_GUARD` `useClass`.
9. `4 of 6` (5.5.8): the two `@Req()` are not piped; `id`, `q`, `@Query()` and the
   custom `@Verb()` (type `custom`, 5.5.5) are.

## Interview questions the key must answer (10, with the follow-up of each)

1 (5.5.2, 5.5.10), 2 (5.5.3, 5.5.4), 3 (5.5.4), 4 (5.5.4, 5.5.5, 5.5.13), 5 (5.5.5),
6 (5.5.6, 5.5.7), 7 (5.5.7, 5.5.2), 8 (5.5.9, 5.5.13), 9 (5.5.10, 5.5.2, 5.5.13),
10 (5.5.6, 5.5.7: stops waiting, not working; abort signal or idempotency key, D172).

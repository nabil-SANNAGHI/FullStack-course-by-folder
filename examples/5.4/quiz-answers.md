<!-- file: examples/5.4/quiz-answers.md
Notes for the writer of 5.4.16 (not in the book). Quiz answers are lines of the saved
file examples/5.4/quiz/quiz-output.txt (run twice, identical, quiz-output-run1.txt);
build the key from saved files only, no new run. Section 5.4.15 prints the questions and
quiz.mts only. Quiz numbers match the first token of each output line. Print
`@@text examples/5.4/quiz/quiz-output.txt@@` after the heading "Quiz answers", then the
nine explanations in your own words (sections in brackets); write the ten interview notes
under "Interview notes" (100 or more words each, D44 count). -->

## Quiz answers the key must give (all nine, each citing its section)

1. `201` (5.4.4): a `@Post` answers 201 and a `@Get` 200 unless `@HttpCode` says otherwise.
2. `text/html; charset=utf-8` (5.4.4): a returned number is sent as text, not JSON.
3. `one export` (5.4.2): the first matching route wins, so `:ref` takes `export`.
4. `string` (5.4.3): the annotation `number` is erased; nothing converts (5.4.9 does).
5. `201` (5.4.7): the schema is only a declaration; without the pipe nothing runs it.
6. `7` (5.4.9): `ParseIntPipe` converts a numeric string to a number, so `007` is 7.
7. `limit 101` (5.4.9): the pipe checks the type, not the range; the range is the schema's.
8. `ref,extra` (5.4.8): without `transform` and `whitelist` an unknown key is kept.
9. `{"id":"u1","passwordHash":"s3"}` (5.4.10): a plain object has no class metadata, so
   `@Exclude` never applies; the fix is an explicit output schema or a class instance.

## Interview questions the key must answer (10, with the follow-up of each)

1 (5.4.2), 2 (5.4.2, with item 3), 3 (5.4.3, 5.4.9), 4 (5.4.4, `@Res()` without a send
hangs, 5.4.13), 5 (5.4.5: `StreamableFile`, abort, failure halfway), 6 (5.4.6), 7 (5.4.7,
5.4.13: a schema with no pipe), 8 (5.4.8), 9 (5.4.9), 10 (5.4.10).

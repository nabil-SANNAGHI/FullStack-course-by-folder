<!-- file: examples/5.3/quiz-answers.md
Notes for the writer of 5.3.16 (not in the book). Quiz answers are lines of the saved
file examples/5.3/quiz/quiz-output.txt (run twice, identical, quiz-output-run1.txt);
build the key from saved files only, no new run. Section 5.3.15 prints the questions and
quiz.mts only. Quiz numbers match the `N` prefix of each output line. Print
`@@text examples/5.3/quiz/quiz-output.txt@@` after the heading "Quiz answers", then the
nine explanations in your own words (sections in brackets); write the ten interview notes
under "Interview notes" (100 or more words each, D44 count). -->

## Quiz answers the key must give (all nine, each citing its section)

1. `Object` (5.3.3): an interface is erased, so `design:paramtypes` records `Object`.
2. `useExisting true, useClass false` (5.3.5): an alias is the same instance; `useClass`
   builds a second one.
3. A boot error, `Needs needs Hidden at index [0] -> ClosedApp module.` (5.3.6): no export.
4. `2` (5.3.7): each `register` result is a separate module instance, even with equal options.
5. `3` (5.3.8): REQUEST scope bubbles up to the controller; each request builds one provider.
6. `2` (5.3.8): TRANSIENT builds one instance for each consumer.
7. `ReferenceError` (5.3.8): at class definition (a temporal dead zone), before Nest runs.
8. `onModuleDestroy` (5.3.9): then `beforeApplicationShutdown`, then `onApplicationShutdown`.
9. `false` (5.3.9): `init()` runs the init hooks; only `listen()` binds the port.

## Interview questions the key must answer (10, with the follow-up of each)

1 (5.3.2, 5.3.4), 2 (5.3.3, 5.3.5), 3 (5.3.3), 4 (5.3.5), 5 (5.3.6), 6 (5.3.7),
7 (5.3.8), 8 (5.3.8), 9 (5.3.9), 10 (5.3.10, with 5.3.9 for `init()` against `listen()`).

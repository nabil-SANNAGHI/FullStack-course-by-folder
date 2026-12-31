Chapter 5.8 plan probes (scratch; all `.txt`, `.sh`, `.py`, so no tsconfig picks them up).
Every probe ran twice with identical output (`NN-name-output.txt` and `-output-run1.txt`).

  run-probes.sh        P1-P8: registry, @nestjs/schedule, two real processes, @OnEvent,
                       BullMQ and @nestjs/bullmq against a throwaway redis-server, shutdown
                       order, which documentation hosts answered. Installs the pinned packages
                       in a mktemp folder; starts and stops its own redis-server by pid.
  lab-prototype/       the lab's first draft as overlay files (`*.mts.txt`) on a COPY of
    apply-and-run.sh   acme-orders (P10: type-check, all Nest tests, per-file counts, the
                       shared contract suites). KEEP=1 keeps the copy.
    variants.sh        P9: broken variants of the prototype (pump queue, claim after await,
                       two-counter drain, close in a late hook).
    mutants.sh/.py     P11: 62 hand-written mutants, serial, each under timeout (~25 minutes).
    copy-lib.sh        shared helpers of variants.sh and mutants.sh.
  redis-throwaway.sh   start_redis / stop_redis (kills only the pid it started).
  install-scratch.sh   the pinned install into a mktemp folder (prints the folder).
Nothing here touches acme-orders or the repository's node_modules.

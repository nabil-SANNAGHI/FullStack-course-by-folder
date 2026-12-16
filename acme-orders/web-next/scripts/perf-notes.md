# Performance ledger: acme-orders/web-next

m1 = 4 cores, Node.js v26.14.0, Chrome for Testing 158.0.8127.36, loopback, headless.
Numbers are copied by hand from the probe output. Rows `a, 1` are the first probe run
and rows `a` the second: the pair is the noise.

States: a0 = after Chapter 3.9, no reporter. a = a0 plus the reporter (this lab).

| state | date | next | mach | tool | n | median | spread |
| --- | --- | --- | --- | --- | --- | --- | --- |
| a0 | 2026-12-16 | 16.4.6 | m1 | script bytes, product | 1 | 595985 B | none |
| a | 2026-12-16 | 16.4.6 | m1 | script bytes, product | 1 | 606399 B | none |
| a | 2026-12-16 | 16.4.6 | m1 | Playwright LCP | 5 | 76 ms | 72 to 176 |
| a | 2026-12-16 | 16.4.6 | m1 | Playwright LCP slow | 5 | 500 ms | 484 to 508 |
| a | 2026-12-16 | 16.4.6 | m1 | Playwright CLS | 5 | 0.0021 | 0.0021 to 0.0021 |
| a | 2026-12-16 | 16.4.6 | m1 | Lighthouse simulate LCP | 3 | 998 ms | 916 to 1734 |
| a | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools LCP | 3 | 1348 ms | 1340 to 1375 |
| a, 1 | 2026-12-16 | 16.4.6 | m1 | Playwright LCP | 5 | 80 ms | 68 to 164 |
| a, 1 | 2026-12-16 | 16.4.6 | m1 | Playwright LCP slow | 5 | 496 ms | 484 to 500 |
| a, 1 | 2026-12-16 | 16.4.6 | m1 | Playwright CLS | 5 | 0.0021 | 0.0021 to 0.0251 |
| a, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse simulate LCP | 3 | 1394 ms | 914 to 1716 |
| a, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools LCP | 3 | 1360 ms | 1353 to 1395 |

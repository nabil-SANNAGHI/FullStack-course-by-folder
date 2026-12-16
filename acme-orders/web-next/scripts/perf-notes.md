# Performance ledger: acme-orders/web-next

m1 = 4 cores, Node.js v26.14.0, Chrome for Testing 158.0.8127.36, loopback, headless.
Numbers are copied by hand from the probe output. Rows `a, 1` are the first probe run
and rows `a` the second: the pair is the noise.

States: a0 = after Chapter 3.9, no reporter. a = a0 plus the reporter (Lab A).
b = a plus the three changes of Lab B. c = b without the image preload. d = b without
Cache Components, `getCatalog` caching and the `<Suspense>` on the product details.
e = b again, the control for noise. Rows `, 1` are again the first probe run.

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
| a | 2026-12-16 | 16.4.6 | m1 | script bytes, catalog | 1 | 706033 B | none |
| b | 2026-12-16 | 16.4.6 | m1 | script bytes, catalog | 1 | 594152 B | none |
| a | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools bytes, catalog | 5 | 248689 B | 248685 to 248690 |
| b | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools bytes, catalog | 5 | 216311 B | 216309 to 216313 |
| a | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools score, catalog | 5 | 0.93 | 0.92 to 0.94 |
| b | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools score, catalog | 5 | 0.94 | 0.93 to 0.95 |
| a | 2026-12-16 | 16.4.6 | m1 | requests after 3 clicks | 1 | 5 | none |
| b | 2026-12-16 | 16.4.6 | m1 | requests after 3 clicks | 1 | 1 | none |
| a | 2026-12-16 | 16.4.6 | m1 | Playwright CLS, product, 12 + 12 loads | 24 | 0.0021 | 0.0021 to 0.0021 |
| b | 2026-12-16 | 16.4.6 | m1 | Playwright CLS, product, 12 + 12 loads | 24 | 0 | 0 to 0 |
| a, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools bytes, catalog | 5 | 248684 B | 248682 to 248685 |
| b, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools bytes, catalog | 5 | 216307 B | 216303 to 216310 |
| a, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools score, catalog | 5 | 0.91 | 0.89 to 0.93 |
| b, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools score, catalog | 5 | 0.92 | 0.90 to 0.94 |
| b, 1 | 2026-12-16 | 16.4.6 | m1 | Playwright CLS, product, 12 + 12 loads | 24 | 0 | 0 to 0.0251 |
| b | 2026-12-16 | 16.4.6 | m1 | Playwright LCP slow, product | 5 | 492 ms | 480 to 504 |
| b | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools LCP, product | 3 | 1389 ms | 1352 to 1391 |
| b | 2026-12-16 | 16.4.6 | m1 | Lighthouse simulate LCP, product | 3 | 912 ms | 911 to 1066 |
| c | 2026-12-16 | 16.4.6 | m1 | Playwright LCP slow, product | 5 | 976 ms | 960 to 976 |
| c | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools LCP, product | 3 | 2656 ms | 2650 to 2689 |
| c | 2026-12-16 | 16.4.6 | m1 | Lighthouse simulate LCP, product | 3 | 1710 ms | 1708 to 1853 |
| d | 2026-12-16 | 16.4.6 | m1 | Playwright LCP slow, product | 5 | 972 ms | 968 to 992 |
| d | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools LCP, product | 3 | 1360 ms | 1352 to 1384 |
| d | 2026-12-16 | 16.4.6 | m1 | Lighthouse simulate LCP, product | 3 | 1853 ms | 1847 to 1869 |
| e | 2026-12-16 | 16.4.6 | m1 | Playwright LCP slow, product | 5 | 492 ms | 488 to 496 |
| e | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools LCP, product | 3 | 1355 ms | 1346 to 1381 |
| e | 2026-12-16 | 16.4.6 | m1 | Lighthouse simulate LCP, product | 3 | 912 ms | 910 to 1886 |
| b, 1 | 2026-12-16 | 16.4.6 | m1 | Playwright LCP slow, product | 5 | 500 ms | 496 to 512 |
| b, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools LCP, product | 3 | 1390 ms | 1361 to 1396 |
| b, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse simulate LCP, product | 3 | 923 ms | 912 to 1405 |
| c, 1 | 2026-12-16 | 16.4.6 | m1 | Playwright LCP slow, product | 5 | 996 ms | 980 to 1020 |
| c, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools LCP, product | 3 | 2646 ms | 2629 to 2701 |
| c, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse simulate LCP, product | 3 | 1672 ms | 1649 to 1872 |
| d, 1 | 2026-12-16 | 16.4.6 | m1 | Playwright LCP slow, product | 5 | 988 ms | 968 to 1004 |
| d, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools LCP, product | 3 | 1380 ms | 1367 to 1385 |
| d, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse simulate LCP, product | 3 | 1853 ms | 1804 to 1897 |
| e, 1 | 2026-12-16 | 16.4.6 | m1 | Playwright LCP slow, product | 5 | 496 ms | 484 to 500 |
| e, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse devtools LCP, product | 3 | 1384 ms | 1377 to 1405 |
| e, 1 | 2026-12-16 | 16.4.6 | m1 | Lighthouse simulate LCP, product | 3 | 909 ms | 908 to 912 |

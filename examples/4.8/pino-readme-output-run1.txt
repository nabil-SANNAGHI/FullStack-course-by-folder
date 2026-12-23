$ npm view pino version
10.4.0
$ npm view pino readme | grep -o -E ...  (matched parts only)
[Redaction ⇗]
[Child Loggers ⇗]
child({ a: 'property' })
"level":30,"time":1531171074631,"msg":"hello world","pid":657,"hostname"
"level":30,"time":1531171082399,"msg":"hello child!","pid":657,"hostname"
run in a worker thread
over 5x faster

import { performance } from 'perf_hooks';

// Measure five consecutive setTimeout callbacks
const results: number[] = [];

for (let i = 0; i < 5; i++) {
  performance.now(); // warm up
  setTimeout(() => {
    results.push(performance.now() - start);
    if (results.length === 5) {
      console.log('results:', JSON.stringify(results));
      process.exit(0);
    }
  }, 10);
}

const start = performance.now();

// Synchronous work that queues nextTick
for (let i = 0; i < 100; i++) {
  process.nextTick(() => {});
}

console.log('started');

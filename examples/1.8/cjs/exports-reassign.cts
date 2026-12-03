// file: examples/1.8/cjs/exports-reassign.cts
// Mistake: exports is only a variable that starts out pointing at module.exports.
// Reassigning it breaks that link; require() still returns module.exports.
exports = { vatBps: 2100 };

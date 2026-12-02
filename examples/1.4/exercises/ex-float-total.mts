// Starter for the exercise "Guided: one cent off" (Section 1.4.10). Copy this file to
// examples/1.4/solutions/ex-float-total.mts and fix it there.
const TAX_RATE = 0.0825; // 8.25% sales tax

// Prices as the cart form sends them: two shirts and a gift card envelope
const prices = ["24.95", "24.95", "0.10"];

// Bug: doubles all the way, and Math.round rounds every tie up
const subtotal = prices.reduce((sum, text) => sum + Number.parseFloat(text), 0);
const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
const total = subtotal + tax;
console.log(`subtotal ${subtotal.toFixed(2)} tax ${tax.toFixed(2)}`);
console.log(`total ${total.toFixed(2)}`); // finance's report says 54.12

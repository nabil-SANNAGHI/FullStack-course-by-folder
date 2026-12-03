// file: examples/1.8/money-kit/src/internal/round.mts
// Private helper: integer division rounded half to even (Section 1.4.8), for
// non-negative integers. Not listed in "exports", so only money-kit can import it.
export function divideHalfEven(numerator: number, denominator: number): number {
  const quotient = Math.trunc(numerator / denominator);
  const twiceRemainder = 2 * (numerator - quotient * denominator);
  if (twiceRemainder < denominator) return quotient;
  if (twiceRemainder > denominator) return quotient + 1;
  return quotient % 2 === 0 ? quotient : quotient + 1;
}

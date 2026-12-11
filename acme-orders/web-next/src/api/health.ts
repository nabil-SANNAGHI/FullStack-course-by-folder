export type Health = { status: "ok"; uptimeSeconds: number; at: string };

// Plain arguments in, plain data out: the route supplies the clock and the uptime.
export function health(uptimeSeconds: number, now: Date): Health {
  const whole = Math.floor(uptimeSeconds);
  return { status: "ok", uptimeSeconds: whole, at: now.toISOString() };
}

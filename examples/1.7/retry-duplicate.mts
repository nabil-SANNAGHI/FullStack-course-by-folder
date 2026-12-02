// file: examples/1.7/retry-duplicate.mts
import { sleep } from "./abortable.mts";

// A fake payment service: it records the charge at 20 ms, but answers at 60 ms.
class PaymentService {
  readonly charges: string[] = [];
  readonly #seenKeys = new Set<string>();

  charge(ref: string, key: string | undefined, signal: AbortSignal): Promise<void> {
    setTimeout(() => {
      if (key !== undefined && this.#seenKeys.has(key)) return; // a repeat: ignored
      if (key !== undefined) this.#seenKeys.add(key);
      this.charges.push(ref);
    }, 20);
    return sleep(60, signal); // the answer, unless the client stops waiting
  }
}

// The client waits 40 ms per try and tries twice.
async function checkout(service: PaymentService, key: string | undefined): Promise<void> {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 40);
    try {
      await service.charge("A-1001", key, controller.signal);
      return;
    } catch {
      console.log(`try ${attempt}: timed out`);
    } finally {
      clearTimeout(timer);
    }
  }
}

async function main(): Promise<void> {
  const broken = new PaymentService();
  await checkout(broken, undefined);
  console.log(`no key: charges recorded: ${broken.charges.length}`);

  const fixed = new PaymentService();
  await checkout(fixed, "checkout-A-1001"); // the same key on every try
  console.log(`idempotency key: charges recorded: ${fixed.charges.length}`);
}

main();

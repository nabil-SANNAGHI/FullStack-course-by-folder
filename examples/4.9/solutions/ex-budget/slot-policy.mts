// file: examples/4.9/solutions/ex-budget/slot-policy.mts
// Solution of exercise 5 (answer key: Section 4.9.16).
import {
  createRestartPolicy,
  type Decision,
  type RestartPolicy,
  type RestartPolicyOptions,
} from "../../../../acme-orders/server/src/cluster/restart-policy.mts";

export interface SlotPolicy {
  onExit(slot: number, nowMs: number, planned: boolean, code: number | null): Decision;
}

export function createSlotPolicy(options: RestartPolicyOptions): SlotPolicy {
  const policies = new Map<number, RestartPolicy>(); // one budget per slot
  const down = new Map<number, Decision>(); // slots that gave up stay down
  return {
    onExit(slot, nowMs, planned, code) {
      const finished = down.get(slot);
      if (finished !== undefined && !planned) return finished;
      let policy = policies.get(slot);
      if (policy === undefined) {
        policy = createRestartPolicy(options);
        policies.set(slot, policy);
      }
      const decision = policy.onExit(nowMs, planned, code);
      if (decision.action === "give-up") down.set(slot, decision);
      return decision;
    },
  };
}

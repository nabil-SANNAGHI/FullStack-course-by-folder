// file: examples/4.9/exercises/ex-budget/slot-policy.mts
// Exercise 5 (Sections 4.9.8, 4.9.12): Lab B's restart policy counts crashes for ALL
// workers together, so one crash-looping worker uses up the budget of the others.
// Give each worker slot its own budget. onExit(slot, nowMs, planned, code) answers as
// createRestartPolicy does (Decision), with these rules:
//  - a slot may crash `maxRestarts` times inside `windowMs`; the next crash is
//    give-up "crash loop"; other slots are not affected;
//  - a slot that gave up stays down: every later crash of that slot is the same
//    give-up, even after the window has passed;
//  - a planned exit is "leave"; exit code EXIT_CONFIG (2) is give-up for that slot.
// Time comes in through nowMs (a fake clock in the check). Today one policy serves all
// slots. Fix it.
import {
  createRestartPolicy,
  type Decision,
  type RestartPolicyOptions,
} from "../../../../acme-orders/server/src/cluster/restart-policy.mts";

export interface SlotPolicy {
  onExit(slot: number, nowMs: number, planned: boolean, code: number | null): Decision;
}

export function createSlotPolicy(options: RestartPolicyOptions): SlotPolicy {
  const shared = createRestartPolicy(options);
  return {
    onExit: (_slot, nowMs, planned, code) => shared.onExit(nowMs, planned, code),
  };
}

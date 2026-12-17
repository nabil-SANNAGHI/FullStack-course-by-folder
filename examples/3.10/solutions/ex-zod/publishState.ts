import type { PublishState } from "./publishSchema";

// A plain value with no Zod import, so a Client Component can import it (Section 3.10.9).
export const initialPublishState: PublishState = { status: "idle" };

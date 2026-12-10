type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Status = "draft" | "placed" | "shipped";
type Open = Exclude<Status, "shipped">;

// The claim is wrong: Open lacks "shipped".
export const check: Equal<Open, Status> = true;

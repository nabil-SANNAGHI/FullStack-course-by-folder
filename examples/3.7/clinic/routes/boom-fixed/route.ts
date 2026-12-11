// file: examples/3.7/clinic/routes/boom-fixed/route.ts
import { connection } from "next/server";

export async function GET(): Promise<Response> {
  await connection();
  try {
    throw new Error("secret detail");
  } catch (error) {
    console.error("boom-fixed: unexpected failure", error);
    return Response.json(
      { error: { code: "internal", message: "Something went wrong." } },
      { status: 500 },
    );
  }
}

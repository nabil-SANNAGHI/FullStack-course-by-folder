// file: examples/3.7/bodies/lines/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { addLine, fail, sessionFor, type Reply } from "@/src/api/core";

function send(reply: Reply): NextResponse {
  return NextResponse.json(reply.body, { status: reply.status });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = sessionFor(request.cookies.get("session")?.value);
  if (session === null) return send(fail(401, "unauthorized", "Sign in first."));
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return send(fail(400, "invalid_json", "The body is not valid JSON."));
  }
  try {
    return send(addLine(session, input));
  } catch (error) {
    console.error("lines: unexpected failure", error);
    return send(fail(500, "internal", "Something went wrong."));
  }
}

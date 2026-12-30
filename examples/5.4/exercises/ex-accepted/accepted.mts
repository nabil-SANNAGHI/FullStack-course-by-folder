// file: examples/5.4/exercises/ex-accepted/accepted.mts
// Exercise: 202 with a Location header, and a missing passthrough (Sections 5.4.4,
// 5.4.5).
import { Controller, Post, Res } from "@nestjs/common";
import type { Response } from "express";

// 1. POST /jobs must answer 202, header `Location: /jobs/J-1`, body {"id":"J-1"}.
@Controller("jobs")
export class Jobs {
  @Post() create(): { id: string } {
    return { id: "J-1" };
  }
}

@Controller("forgot")
export class Forgot {
  @Post() create(@Res() _res: Response): { id: string } {
    return { id: "J-2" };
  }
}

// 2. Predict, without running: does POST /forgot answer, or time out (400 ms)?
export const forgotOutcome: "answers" | "times out" = "answers";

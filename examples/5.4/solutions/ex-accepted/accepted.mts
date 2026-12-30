// file: examples/5.4/solutions/ex-accepted/accepted.mts
// Solution of examples/5.4/exercises/ex-accepted/accepted.mts.
import { Controller, HttpCode, HttpStatus, Post, Res } from "@nestjs/common";
import type { Response } from "express";

@Controller("jobs")
export class Jobs {
  @Post() @HttpCode(HttpStatus.ACCEPTED)
  create(@Res({ passthrough: true }) res: Response): { id: string } {
    res.location("/jobs/J-1");
    return { id: "J-1" };
  }
}

@Controller("forgot")
export class Forgot {
  @Post() create(@Res() _res: Response): { id: string } {
    return { id: "J-2" };
  }
}

export const forgotOutcome: "answers" | "times out" = "times out";

// file: examples/5.4/exercises/ex-routes/routes.mts
// Exercise: the order of `:ref` and `export` (Section 5.4.2).
import { Controller, Get, Param } from "@nestjs/common";

// 1. Predict, without running: the body of GET /swapped/export, as JSON text.
export const predictedBody = "TODO";

@Controller("swapped")
export class Swapped {
  @Get(":ref") one(@Param("ref") ref: string): { ref: string } {
    return { ref };
  }
  @Get("export") all(): { export: boolean } {
    return { export: true };
  }
}

// 2. Fix: GET /fixed/export must reach `all`, and GET /fixed/A-1 must reach `one`.
@Controller("fixed")
export class Fixed {
  @Get(":ref") one(@Param("ref") ref: string): { ref: string } {
    return { ref };
  }
  @Get("export") all(): { export: boolean } {
    return { export: true };
  }
}

// file: examples/5.4/solutions/ex-routes/routes.mts
// Solution of examples/5.4/exercises/ex-routes/routes.mts.
import { Controller, Get, Param } from "@nestjs/common";

export const predictedBody = '{"ref":"export"}';

@Controller("swapped")
export class Swapped {
  @Get(":ref") one(@Param("ref") ref: string): { ref: string } {
    return { ref };
  }
  @Get("export") all(): { export: boolean } {
    return { export: true };
  }
}

@Controller("fixed")
export class Fixed {
  @Get("export") all(): { export: boolean } {
    return { export: true };
  }
  @Get(":ref") one(@Param("ref") ref: string): { ref: string } {
    return { ref };
  }
}

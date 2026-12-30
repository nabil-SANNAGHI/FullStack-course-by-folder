// file: examples/5.5/solutions/ex-refpipe/ref-pipe.mts
// Solution of examples/5.5/exercises/ex-refpipe/ref-pipe.mts.
import { BadRequestException, Controller, Get, Injectable, Param } from "@nestjs/common";
import type { ArgumentMetadata, PipeTransform } from "@nestjs/common";

@Injectable()
export class RefPipe implements PipeTransform {
  transform(value: unknown, _metadata: ArgumentMetadata): string {
    const ref = typeof value === "string" ? value.trim().toUpperCase() : "";
    if (!/^PO-\d{1,6}$/.test(ref)) {
      throw new BadRequestException(
        { error: { code: "INVALID_REF", message: "ref looks like PO-123" } });
    }
    return ref;
  }
}

// Given: the route that uses it.
@Controller("orders")
export class Orders {
  @Get(":ref") one(@Param("ref", RefPipe) ref: string): unknown {
    return { ref };
  }
}

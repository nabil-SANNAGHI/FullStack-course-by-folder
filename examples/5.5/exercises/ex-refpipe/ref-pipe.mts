// file: examples/5.5/exercises/ex-refpipe/ref-pipe.mts
// Exercise: a custom pipe with a coded error (Section 5.5.8).
import { BadRequestException, Controller, Get, Injectable, Param } from "@nestjs/common";
import type { ArgumentMetadata, PipeTransform } from "@nestjs/common";

// 1. RefPipe trims a value, upper-cases it and returns it when it is "PO-" and one to
//    six digits (" po-7" becomes "PO-7"). Anything else, including a value that is
//    not a string, throws a BadRequestException whose body is
//    { error: { code: "INVALID_REF", message: ... } }.
@Injectable()
export class RefPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    void metadata;
    void BadRequestException;
    return value;
  }
}

// Given: the route that uses it.
@Controller("orders")
export class Orders {
  @Get(":ref") one(@Param("ref", RefPipe) ref: string): unknown {
    return { ref };
  }
}

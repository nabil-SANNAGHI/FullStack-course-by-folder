// file: acme-orders/api-nest/src/pipeline/contract-pipe.mts
// A custom pipe (Section 5.5.8), bound once for the whole app: a `schema` option on a
// parameter is then enough. It picks the contract's error code from where the value
// came from (ArgumentMetadata.type) and leaves the checking to the built-in pipe of
// Section 5.4.7. A custom parameter and a parameter without a schema pass through.
import {
  BadRequestException, Injectable, StandardSchemaValidationPipe,
} from "@nestjs/common";
import type { ArgumentMetadata, PipeTransform } from "@nestjs/common";

const coded = (code: string): StandardSchemaValidationPipe =>
  new StandardSchemaValidationPipe({
    exceptionFactory: (issues) => new BadRequestException(
      { error: { code, message: issues.map((issue) => issue.message).join("; ") } }),
  });

@Injectable()
export class ContractPipe implements PipeTransform {
  readonly byPlace: Readonly<Record<string, StandardSchemaValidationPipe>> = {
    body: coded("INVALID_ORDER"),
    query: coded("INVALID_QUERY"),
    param: coded("INVALID_PARAM"),
  };

  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    const pipe = this.byPlace[metadata.type];
    return pipe === undefined ? value : pipe.transform(value, metadata);
  }
}

// file: acme-orders/api-nest/src/jobs/imports.controller.mts
// The asynchronous API pattern (Section 5.8.8): POST answers 202 Accepted with the id
// of a job and a Location to poll; GET /imports/:id says what the job is now. A job id
// is made by the server (a UUID), so no id can equal a fixed route name, and there is
// no fixed route under /imports to shadow.
import {
  All, Body, Controller, Get, Headers, HttpCode, HttpStatus, NotFoundException, Param,
  Post, Res,
} from "@nestjs/common";
import { AppError } from "acme-orders";
import type { Response } from "express";
import { MethodNotAllowed } from "../pipeline/method-not-allowed.mts";
import { idempotencyKey, importBody } from "./imports.dto.mts";
import type { ImportBodyDto, ImportView } from "./imports.dto.mts";
import { ImportsService } from "./imports.service.mts";

@Controller("imports")
export class ImportsController {
  readonly imports: ImportsService;

  constructor(imports: ImportsService) {
    this.imports = imports;
  }

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  async submit(
    @Headers("idempotency-key") header: string | undefined,
    @Body({ schema: importBody }) body: ImportBodyDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ id: string; status: "queued" }> {
    // @Headers takes a name and no schema, so the key is checked here
    const key = idempotencyKey.safeParse(header);
    if (!key.success) {
      throw new AppError("INVALID_INPUT", key.error.issues[0]?.message ?? "bad key");
    }
    const { id, replayed } = await this.imports.submit(key.data, body);
    res.location(`/imports/${id}`);
    if (replayed) res.set("idempotent-replayed", "true");
    return { id, status: "queued" };
  }

  @All()
  otherOnRoot(): never {
    throw new MethodNotAllowed("POST");
  }

  @Get(":id")
  async one(@Param("id") id: string): Promise<ImportView> {
    const view = await this.imports.status(id);
    if (view === undefined) throw new NotFoundException({ error: { code: "NOT_FOUND" } });
    return view;
  }

  @All(":id")
  otherOnId(): never {
    throw new MethodNotAllowed("GET");
  }
}

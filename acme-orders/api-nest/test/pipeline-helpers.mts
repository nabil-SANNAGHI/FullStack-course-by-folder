// file: acme-orders/api-nest/test/pipeline-helpers.mts
// Shared by the tests of the request pipeline (Section 5.5.11): the stub token of a
// staff member, and an application built from the real PipelineModule plus the
// controllers a test brings. The same module list as production, or a bad body would
// answer 201 (no global pipe) and a refused request would be served (no global guard).
import type { Provider, Type } from "@nestjs/common";
import type { AddressInfo } from "node:net";
import type { TestContext } from "node:test";
import { Test } from "@nestjs/testing";
import { CoreModule } from "../src/core/core.module.mts";
import { DataModule } from "../src/data/data.module.mts";
import { PipelineModule } from "../src/pipeline/pipeline.module.mts";
import { HANDLER_TIMEOUT_MS } from "../src/tokens.mts";
import { TOKEN, rowsLogger } from "./helpers.mts";
import type { Row } from "./helpers.mts";

// A fixture, not a credential (Section 5.5.11).
export const bearer = { authorization: "Bearer tok-ana" } as const;
export const shopper = { authorization: "Bearer tok-bo" } as const;

export interface Started {
  readonly base: string;
  readonly rows: Row[];
}

export async function startPipeline(
  t: TestContext,
  controllers: Type[],
  deadlineMs = 10_000,
  env: Record<string, string> = {},
  providers: Provider[] = [],
): Promise<Started> {
  const { logger, rows } = rowsLogger();
  const moduleRef = await Test.createTestingModule({
    imports: [
      CoreModule.forRoot({ env: { API_TOKEN: TOKEN, ...env }, logger }),
      DataModule.register({ adapter: "memory" }),
      PipelineModule,
    ],
    controllers,
    providers,
  }).overrideProvider(HANDLER_TIMEOUT_MS).useValue(deadlineMs).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  t.after(() => app.close());
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  return { base: `http://127.0.0.1:${port}`, rows };
}

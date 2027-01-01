// file: acme-orders/api-nest/test/data-helpers.mts
// The real pipeline and DataModule over an adapter of the test's choice, with the
// controllers a test brings: for the tests of the unit of work through HTTP.
import type { Type } from "@nestjs/common";
import type { AddressInfo } from "node:net";
import type { TestContext } from "node:test";
import { Test } from "@nestjs/testing";
import { CoreModule } from "../src/core/core.module.mts";
import { DataModule } from "../src/data/data.module.mts";
import type { AdapterName } from "../src/data/data.module.mts";
import { OrdersModule } from "../src/orders/orders.module.mts";
import { PipelineModule } from "../src/pipeline/pipeline.module.mts";
import { HANDLER_TIMEOUT_MS } from "../src/tokens.mts";
import { TOKEN, rowsLogger } from "./helpers.mts";

interface DataOptions {
  readonly adapter?: AdapterName;
  readonly deadlineMs?: number;
}

export async function startData(
  t: TestContext,
  controllers: Type[],
  options: DataOptions = {},
) {
  const { adapter = "memory", deadlineMs = 10_000 } = options;
  const { logger, rows } = rowsLogger();
  const moduleRef = await Test.createTestingModule({
    imports: [
      CoreModule.forRoot({ env: { API_TOKEN: TOKEN }, logger }),
      DataModule.register({ adapter }),
      OrdersModule,
      PipelineModule,
    ],
    controllers,
  }).overrideProvider(HANDLER_TIMEOUT_MS).useValue(deadlineMs).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  t.after(() => app.close());
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  return { base: `http://127.0.0.1:${port}`, rows, moduleRef };
}

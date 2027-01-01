// file: acme-orders/api-nest/test/tenant-helpers.mts
// An application of the real orders feature, the real pipeline and the real tenant
// module over a store in memory, for the tests of tenancy: two stub tokens, one per
// tenant. The adapter is the file one unless a test names another (Section 5.7.11).
import type { AddressInfo } from "node:net";
import { Readable } from "node:stream";
import type { TestContext } from "node:test";
import { Test } from "@nestjs/testing";
import type { TestingModule } from "@nestjs/testing";
import type { OrderStore } from "../../server/src/store/file-store.mts";
import { CoreModule } from "../src/core/core.module.mts";
import { DataModule } from "../src/data/data.module.mts";
import type { AdapterName } from "../src/data/data.module.mts";
import { OrdersModule } from "../src/orders/orders.module.mts";
import { PipelineModule } from "../src/pipeline/pipeline.module.mts";
import { StoreModule } from "../src/store/store.module.mts";
import { TOKEN, memoryStore, rowsLogger, tempDir } from "./helpers.mts";
import type { Row } from "./helpers.mts";

// Fixtures, not credentials (Section 5.5.11).
export const acme = { authorization: "Bearer tok-ana" } as const; // t-acme, staff
export const globex = { authorization: "Bearer tok-gus" } as const; // t-globex, staff

export interface Tenanted {
  readonly base: string;
  readonly rows: Row[];
  readonly store: OrderStore;
  readonly moduleRef: TestingModule;
}

// A borrowed memory store that also keeps the log the export reads, as a real one does.
function logged(): { store: OrderStore; lines: () => Readable } {
  const base = memoryStore();
  const log: string[] = [];
  const store: OrderStore = Object.create(base, {
    put: {
      value: async (o: Parameters<OrderStore["put"]>[0]) => {
        await base.put(o);
        log.push(`${JSON.stringify(o)}\n`);
      },
    },
  }) as OrderStore;
  return { store, lines: () => Readable.from(log) };
}

export async function startTenanted(
  t: TestContext,
  env: Record<string, string> = {},
  adapter: AdapterName = "file",
): Promise<Tenanted> {
  const { logger, rows } = rowsLogger();
  const { store, lines } = logged();
  const dir = await tempDir(t);
  const moduleRef = await Test.createTestingModule({
    imports: [
      CoreModule.forRoot({ env: { API_TOKEN: TOKEN, DATA_DIR: dir, ...env }, logger }),
      StoreModule.forRoot({ store, exportLines: lines }),
      DataModule.register({ adapter }),
      OrdersModule,
      PipelineModule,
    ],
  }).compile();
  const app = moduleRef.createNestApplication({ logger: false, bodyParser: true });
  t.after(() => app.close());
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  return { base: `http://127.0.0.1:${port}`, rows, store, moduleRef };
}

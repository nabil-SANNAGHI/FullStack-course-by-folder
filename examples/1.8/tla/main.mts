// file: examples/1.8/tla/main.mts
import { taxRateBps } from "./config.mts";
import { audit } from "./audit-log.mts";

audit(`started with tax rate ${taxRateBps} bps`); // runs after both modules

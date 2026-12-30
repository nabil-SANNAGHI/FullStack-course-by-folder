// file: acme-orders/api-nest/src/health/health.module.mts
import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller.mts";

@Module({ controllers: [HealthController] })
export class HealthModule {}

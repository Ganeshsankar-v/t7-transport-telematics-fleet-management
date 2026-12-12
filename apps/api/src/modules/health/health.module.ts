import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

/** DatabaseModule is @Global, so CORE_DATA_SOURCE is injectable here. */
@Module({
  controllers: [HealthController],
})
export class HealthModule {}

import { Module } from '@nestjs/common';
import { WorkflowEngineService } from './workflow-engine.service.js';
import { BullModule } from '@nestjs/bullmq';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'workflow-queue',
    }),
  ],
  providers: [WorkflowEngineService],
  exports: [WorkflowEngineService],
})
export class WorkflowEngineModule {}

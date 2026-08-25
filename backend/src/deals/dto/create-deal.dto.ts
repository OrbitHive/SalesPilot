import { IsString, IsOptional, IsObject, IsNumber, IsDateString, IsEnum } from 'class-validator';
import { DealStatus } from '../../generated/prisma/index.js';

export class CreateDealDto {
  @IsString()
  @IsOptional()
  companyId?: string;

  @IsString()
  @IsOptional()
  primaryContactId?: string;

  @IsString()
  pipelineId: string;

  @IsString()
  pipelineStageId: string;

  @IsString()
  @IsOptional()
  ownerMemberId?: string;

  @IsString()
  name: string;

  @IsNumber()
  @IsOptional()
  amount?: number;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsDateString()
  @IsOptional()
  expectedCloseDate?: string;

  @IsEnum(DealStatus)
  @IsOptional()
  status?: DealStatus;

  @IsObject()
  @IsOptional()
  attributes?: Record<string, any>;
}
